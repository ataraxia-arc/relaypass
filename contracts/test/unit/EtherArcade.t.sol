// SPDX-License-Identifier: MIT
pragma solidity 0.8.29;

import {Vm} from "forge-std/Vm.sol";
import {EtherPassFixture} from "../utils/EtherPassFixture.sol";
import {EtherArcade} from "../../src/EtherArcade.sol";
import {IEtherArcade} from "../../src/interfaces/IEtherArcade.sol";

contract EtherArcadeTest is EtherPassFixture {
    event ResourcesGenerated(address indexed member, uint256 amount, bool premium);

    function test_initialBalanceAndStandardGeneration() public {
        assertEq(arcade.getResourceBalance(member), 0);
        assertEq(arcade.STANDARD_AMOUNT(), 10);
        assertEq(arcade.PREMIUM_AMOUNT(), 50);
        assertEq(arcade.accessController(), address(controller));
        assertEq(arcade.foundersPassId(), PASS);

        vm.expectEmit(true, false, false, true, address(arcade));
        emit ResourcesGenerated(member, 10, false);
        vm.prank(member);
        arcade.generateStandard();
        vm.prank(member);
        arcade.generateStandard();
        assertEq(arcade.getResourceBalance(member), 20);

        vm.prank(other);
        arcade.generateStandard();
        assertEq(arcade.getResourceBalance(other), 10);
        assertEq(arcade.getResourceBalance(member), 20);
    }

    function test_premiumRejectedWithoutAccessAndBeforeActivation() public {
        IMembershipRegistryPurchase memory bought = _originOnly();
        bought;
        vm.expectRevert(abi.encodeWithSelector(IEtherArcade.PremiumAccessRequired.selector, member));
        vm.prank(member);
        arcade.generatePremium();
        assertEq(arcade.getResourceBalance(member), 0);
    }

    function test_premiumAfterActivationRenewalExpirationAndRevocation() public {
        IMembershipRegistryPurchase memory bought = _originOnly();
        _deliver(member, bought.expiresAt, true, bought.version);

        vm.expectEmit(true, false, false, true, address(arcade));
        emit ResourcesGenerated(member, 50, true);
        vm.prank(member);
        arcade.generatePremium();
        assertEq(arcade.getResourceBalance(member), 50);

        vm.prank(member);
        registry.renewPass{value: PRICE}(PASS);
        IMembershipRegistryPurchase memory renewed = _read();
        assertTrue(controller.hasAccess(member, PASS, PERMISSION));
        assertEq(controller.getEntitlement(member, PASS, PERMISSION).expiresAt, bought.expiresAt);
        assertLt(bought.expiresAt, renewed.expiresAt);

        _deliver(member, renewed.expiresAt, true, renewed.version);
        vm.prank(member);
        arcade.generatePremium();
        assertEq(arcade.getResourceBalance(member), 100);

        vm.warp(renewed.expiresAt);
        vm.expectRevert(abi.encodeWithSelector(IEtherArcade.PremiumAccessRequired.selector, member));
        vm.prank(member);
        arcade.generatePremium();
        vm.prank(member);
        arcade.generateStandard();
        assertEq(arcade.getResourceBalance(member), 110);

        vm.warp(renewed.expiresAt - 1);
        vm.prank(issuer);
        registry.revokePass(member, PASS);
        assertTrue(controller.hasAccess(member, PASS, PERMISSION));
        _deliver(member, renewed.expiresAt, false, registry.getMembership(member, PASS).version);
        vm.expectRevert(abi.encodeWithSelector(IEtherArcade.PremiumAccessRequired.selector, member));
        vm.prank(member);
        arcade.generatePremium();
        vm.prank(member);
        arcade.generateStandard();
        assertEq(arcade.getResourceBalance(member), 120);
    }

    function test_failedPremiumDoesNotEmitOrCredit() public {
        vm.recordLogs();
        vm.expectRevert(abi.encodeWithSelector(IEtherArcade.PremiumAccessRequired.selector, member));
        vm.prank(member);
        arcade.generatePremium();
        Vm.Log[] memory logs = vm.getRecordedLogs();
        for (uint256 i; i < logs.length; ++i) {
            assertTrue(logs[i].emitter != address(arcade));
        }
        assertEq(arcade.getResourceBalance(member), 0);
    }

    function test_controllerReferenceIsImmutable() public {
        EtherArcade replacement = new EtherArcade(address(controller), PASS);
        assertEq(arcade.accessController(), address(controller));
        assertTrue(address(replacement) != address(arcade));
        vm.expectRevert(IEtherArcade.ZeroAddress.selector);
        new EtherArcade(address(0), PASS);
        vm.expectRevert(IEtherArcade.InvalidConfig.selector);
        new EtherArcade(address(controller), 0);
    }

    function test_standardAvailableWhenRevokedOrMissing() public {
        vm.prank(member);
        arcade.generateStandard();
        _buy(member);
        vm.prank(issuer);
        registry.revokePass(member, PASS);
        vm.prank(member);
        arcade.generateStandard();
        assertEq(arcade.getResourceBalance(member), 20);
    }

    struct IMembershipRegistryPurchase {
        uint256 expiresAt;
        uint256 version;
    }

    function _originOnly() private returns (IMembershipRegistryPurchase memory bought) {
        vm.prank(member);
        registry.purchasePass{value: PRICE}(PASS);
        return _read();
    }

    function _read() private view returns (IMembershipRegistryPurchase memory bought) {
        bought.expiresAt = registry.getMembership(member, PASS).expiresAt;
        bought.version = registry.getMembership(member, PASS).version;
    }
}
