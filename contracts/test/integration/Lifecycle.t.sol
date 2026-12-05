// SPDX-License-Identifier: MIT
pragma solidity 0.8.29;

import {EtherPassFixture} from "../utils/EtherPassFixture.sol";
import {IMembershipRegistry} from "../../src/interfaces/IMembershipRegistry.sol";

/// @notice Local lifecycle. Callback delivery is an authenticated harness, not Reactive Lasna.
contract LifecycleTest is EtherPassFixture {
    function test_scenarioA_purchaseThenActivation() public {
        IMembershipRegistry.Membership memory origin = _buy(member);
        assertTrue(registry.isMembershipActive(member, PASS));
        assertFalse(controller.hasAccess(member, PASS, PERMISSION));
        vm.expectRevert();
        vm.prank(member);
        arcade.generatePremium();

        _deliver(member, origin.expiresAt, true, origin.version);
        assertTrue(controller.hasAccess(member, PASS, PERMISSION));
        vm.prank(member);
        arcade.generatePremium();
        assertEq(arcade.getResourceBalance(member), 50);
    }

    function test_scenarioB_renewalIsNotAtomicAcrossChains() public {
        IMembershipRegistry.Membership memory origin = _buy(member);
        _deliver(member, origin.expiresAt, true, origin.version);
        uint256 destinationBefore = controller.getEntitlement(member, PASS, PERMISSION).expiresAt;

        vm.prank(member);
        registry.renewPass{value: PRICE}(PASS);
        IMembershipRegistry.Membership memory renewed = registry.getMembership(member, PASS);
        assertEq(renewed.expiresAt, origin.expiresAt + DURATION);
        assertEq(renewed.version, 2);
        assertEq(controller.getEntitlement(member, PASS, PERMISSION).expiresAt, destinationBefore);
        assertEq(controller.getEntitlement(member, PASS, PERMISSION).version, 1);

        _deliver(member, renewed.expiresAt, true, renewed.version);
        assertEq(controller.getEntitlement(member, PASS, PERMISSION).expiresAt, renewed.expiresAt);
        assertEq(controller.getEntitlement(member, PASS, PERMISSION).version, 2);
    }

    function test_scenarioC_expirationDoesNotNeedACallback() public {
        IMembershipRegistry.Membership memory origin = _buy(member);
        _deliver(member, origin.expiresAt, true, origin.version);
        vm.warp(origin.expiresAt);
        assertFalse(controller.hasAccess(member, PASS, PERMISSION));
        vm.expectRevert();
        vm.prank(member);
        arcade.generatePremium();
        vm.prank(member);
        arcade.generateStandard();
        assertEq(arcade.getResourceBalance(member), 10);
    }

    function test_scenarioD_revocationLagsUntilSnapshot() public {
        IMembershipRegistry.Membership memory origin = _buy(member);
        _deliver(member, origin.expiresAt, true, origin.version);
        vm.prank(member);
        arcade.generatePremium();

        vm.prank(issuer);
        registry.revokePass(member, PASS);
        assertFalse(registry.isMembershipActive(member, PASS));
        assertTrue(controller.hasAccess(member, PASS, PERMISSION));

        _deliver(member, origin.expiresAt, false, registry.getMembership(member, PASS).version);
        assertFalse(controller.hasAccess(member, PASS, PERMISSION));
        vm.expectRevert();
        vm.prank(member);
        arcade.generatePremium();
        assertEq(arcade.getResourceBalance(member), 50);
    }

    function test_scenarioE_outOfOrderDeliveryKeepsNewestRevocation() public {
        _buy(member);
        vm.prank(member);
        registry.renewPass{value: PRICE}(PASS);
        vm.prank(issuer);
        registry.revokePass(member, PASS);
        IMembershipRegistry.Membership memory revoked = registry.getMembership(member, PASS);
        assertEq(revoked.version, 3);
        assertFalse(revoked.active);

        _deliver(member, revoked.expiresAt, false, 3);
        _deliver(member, revoked.expiresAt, true, 1);
        _deliver(member, revoked.expiresAt + DURATION, true, 2);

        assertEq(controller.getEntitlement(member, PASS, PERMISSION).version, 3);
        assertFalse(controller.getEntitlement(member, PASS, PERMISSION).active);
        assertFalse(controller.hasAccess(member, PASS, PERMISSION));
    }

    function test_scenarioF_resyncReplaysSameSnapshot() public {
        IMembershipRegistry.Membership memory origin = _buy(member);
        assertEq(controller.getEntitlement(member, PASS, PERMISSION).version, 0);

        uint256 versionBefore = origin.version;
        vm.prank(member);
        registry.resyncMembership(member, PASS);
        IMembershipRegistry.Membership memory replayed = registry.getMembership(member, PASS);
        assertEq(replayed.version, versionBefore);
        assertEq(replayed.expiresAt, origin.expiresAt);

        _deliver(member, replayed.expiresAt, replayed.active, replayed.version);
        assertTrue(controller.hasAccess(member, PASS, PERMISSION));
        uint256 expiry = controller.getEntitlement(member, PASS, PERMISSION).expiresAt;

        _deliver(member, replayed.expiresAt, replayed.active, replayed.version);
        assertEq(controller.getEntitlement(member, PASS, PERMISSION).expiresAt, expiry);
        assertEq(controller.getEntitlement(member, PASS, PERMISSION).version, versionBefore);
        vm.prank(member);
        arcade.generatePremium();
        vm.prank(member);
        arcade.generatePremium();
        assertEq(arcade.getResourceBalance(member), 100);
    }
}
