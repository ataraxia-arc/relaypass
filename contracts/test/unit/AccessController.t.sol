// SPDX-License-Identifier: MIT
pragma solidity 0.8.29;

import {EtherPassFixture} from "../utils/EtherPassFixture.sol";
import {AccessController} from "../../src/AccessController.sol";
import {IAccessController} from "../../src/interfaces/IAccessController.sol";
import {EtherPassIds} from "../../src/libraries/EtherPassIds.sol";
import {EtherPassNetworks} from "../../src/libraries/EtherPassNetworks.sol";

contract AccessControllerTest is EtherPassFixture {
    event EntitlementUpdated(
        address indexed member,
        uint256 indexed passId,
        bytes32 indexed permissionId,
        uint256 expiresAt,
        bool active,
        uint256 version
    );

    function test_configuration() public view {
        assertEq(address(controller._SERVICE_PROVIDER()), address(proxy));
        assertEq(controller._CALLBACK_SENDER(), reactive);
        assertEq(controller.originChainId(), EtherPassNetworks.BASE_SEPOLIA_CHAIN_ID);
        assertEq(controller.originRegistry(), address(registry));
        assertEq(controller.supportedPassId(), PASS);
        assertEq(controller.supportedPermissionId(), PERMISSION);
    }

    function test_constructorRejectsInvalidConfig() public {
        vm.expectRevert(IAccessController.ZeroAddress.selector);
        new AccessController(address(0), reactive, 1, address(registry), PASS, PERMISSION);
        vm.expectRevert(IAccessController.ZeroAddress.selector);
        new AccessController(address(proxy), address(0), 1, address(registry), PASS, PERMISSION);
        vm.expectRevert(IAccessController.ZeroAddress.selector);
        new AccessController(address(proxy), reactive, 1, address(0), PASS, PERMISSION);
        vm.expectRevert(IAccessController.InvalidConfig.selector);
        new AccessController(address(proxy), reactive, 0, address(registry), PASS, PERMISSION);
        vm.expectRevert(IAccessController.InvalidConfig.selector);
        new AccessController(address(proxy), reactive, 1, address(registry), 0, PERMISSION);
        vm.expectRevert(IAccessController.InvalidConfig.selector);
        new AccessController(address(proxy), reactive, 1, address(registry), PASS, bytes32(0));
    }

    function test_noAccessBeforeActivation() public view {
        assertFalse(controller.hasAccess(member, PASS, PERMISSION));
        assertEq(controller.getEntitlement(member, PASS, PERMISSION).version, 0);
    }

    function test_authenticatedActivation() public {
        uint256 expiry = block.timestamp + DURATION;
        vm.expectEmit(true, true, true, true, address(controller));
        emit EntitlementUpdated(member, PASS, PERMISSION, expiry, true, 1);
        _deliver(member, expiry, true, 1);
        IAccessController.Entitlement memory entitlement = controller.getEntitlement(member, PASS, PERMISSION);
        assertEq(entitlement.expiresAt, expiry);
        assertEq(entitlement.version, 1);
        assertTrue(entitlement.active);
        assertTrue(controller.hasAccess(member, PASS, PERMISSION));
        assertEq(controller.supportedPermissionId(), keccak256("ETHER_ARCADE_PREMIUM_GENERATION"));
    }

    function test_rejectsUnauthorizedDirectCallback() public {
        vm.expectRevert();
        vm.prank(member);
        controller.applyMembershipUpdate(reactive, member, PASS, PERMISSION, block.timestamp + 1, true, 1);
        assertFalse(controller.hasAccess(member, PASS, PERMISSION));
    }

    function test_rejectsUnauthorizedReactiveSenderEvenFromProxy() public {
        vm.expectRevert();
        vm.prank(address(proxy));
        controller.applyMembershipUpdate(other, member, PASS, PERMISSION, block.timestamp + 1, true, 1);
        assertEq(controller.getEntitlement(member, PASS, PERMISSION).version, 0);
    }

    function test_rejectsWhenOnlySenderArgumentMatchesButCallerIsNotProxy() public {
        vm.expectRevert();
        vm.prank(reactive);
        controller.applyMembershipUpdate(reactive, member, PASS, PERMISSION, block.timestamp + 1, true, 1);
        assertEq(controller.getEntitlement(member, PASS, PERMISSION).version, 0);
    }

    function test_rejectsUnsupportedPassPermissionAndVersion() public {
        vm.expectRevert(abi.encodeWithSelector(IAccessController.UnsupportedPass.selector, 2));
        vm.prank(address(proxy));
        controller.applyMembershipUpdate(reactive, member, 2, PERMISSION, 10, true, 1);

        bytes32 otherPermission = keccak256("OTHER");
        vm.expectRevert(abi.encodeWithSelector(IAccessController.UnsupportedPermission.selector, otherPermission));
        vm.prank(address(proxy));
        controller.applyMembershipUpdate(reactive, member, PASS, otherPermission, 10, true, 1);

        vm.expectRevert(IAccessController.InvalidVersion.selector);
        vm.prank(address(proxy));
        controller.applyMembershipUpdate(reactive, member, PASS, PERMISSION, 10, true, 0);

        vm.expectRevert(IAccessController.ZeroAddress.selector);
        vm.prank(address(proxy));
        controller.applyMembershipUpdate(reactive, address(0), PASS, PERMISSION, 10, true, 1);

        assertFalse(controller.hasAccess(member, 2, PERMISSION));
        assertFalse(controller.hasAccess(member, PASS, otherPermission));
    }

    function test_renewalRevocationDuplicateAndConflict() public {
        uint256 expiry = block.timestamp + DURATION;
        _deliver(member, expiry, true, 1);
        uint256 renewed = expiry + DURATION;
        _deliver(member, renewed, true, 2);
        assertEq(controller.getEntitlement(member, PASS, PERMISSION).expiresAt, renewed);
        assertTrue(controller.hasAccess(member, PASS, PERMISSION));

        _deliver(member, renewed, true, 2);
        assertEq(controller.getEntitlement(member, PASS, PERMISSION).version, 2);
        assertEq(controller.getEntitlement(member, PASS, PERMISSION).expiresAt, renewed);

        _deliver(member, renewed + 10, false, 2);
        IAccessController.Entitlement memory unchanged = controller.getEntitlement(member, PASS, PERMISSION);
        assertEq(unchanged.expiresAt, renewed);
        assertTrue(unchanged.active);
        assertEq(unchanged.version, 2);

        _deliver(member, renewed, false, 3);
        assertFalse(controller.hasAccess(member, PASS, PERMISSION));
        assertEq(controller.getEntitlement(member, PASS, PERMISSION).version, 3);
        assertFalse(controller.getEntitlement(member, PASS, PERMISSION).active);
    }

    function test_staleUpdatesCannotRestoreAccess() public {
        uint256 expiry = block.timestamp + DURATION;
        _deliver(member, expiry, false, 3);
        _deliver(member, expiry, true, 1);
        _deliver(member, expiry + DURATION, true, 2);
        IAccessController.Entitlement memory entitlement = controller.getEntitlement(member, PASS, PERMISSION);
        assertEq(entitlement.version, 3);
        assertFalse(entitlement.active);
        assertFalse(controller.hasAccess(member, PASS, PERMISSION));

        _deliver(member, expiry + DURATION * 2, true, 4);
        assertTrue(controller.hasAccess(member, PASS, PERMISSION));
        assertEq(controller.getEntitlement(member, PASS, PERMISSION).version, 4);
    }

    function test_delayedActivationAfterExpirationDoesNotUnlock() public {
        uint256 expiry = block.timestamp + 1 days;
        vm.warp(expiry);
        _deliver(member, expiry, true, 1);
        assertEq(controller.getEntitlement(member, PASS, PERMISSION).version, 1);
        assertFalse(controller.hasAccess(member, PASS, PERMISSION));

        vm.expectRevert(IAccessController.InvalidVersion.selector);
        vm.prank(address(proxy));
        controller.applyMembershipUpdate(reactive, member, PASS, PERMISSION, expiry + 1, true, 0);
        assertEq(controller.getEntitlement(member, PASS, PERMISSION).version, 1);
    }

    function test_exactExpirationBoundary() public {
        uint256 expiry = block.timestamp + 2 days;
        _deliver(member, expiry, true, 1);
        vm.warp(expiry - 1);
        assertTrue(controller.hasAccess(member, PASS, PERMISSION));
        vm.warp(expiry);
        assertFalse(controller.hasAccess(member, PASS, PERMISSION));
    }

    function test_memberIsolation() public {
        uint256 expiry = block.timestamp + DURATION;
        _deliver(member, expiry, true, 1);
        assertFalse(controller.hasAccess(other, PASS, PERMISSION));
        assertEq(controller.getEntitlement(other, PASS, PERMISSION).version, 0);
    }

    function test_callbackFunding() public {
        vm.deal(address(controller), 1 ether);
        assertEq(controller.callbackReserve(), 1 ether);
        assertEq(controller.callbackDebt(), 0);
        proxy.setDebt(address(controller), 0.25 ether);
        assertEq(controller.callbackDebt(), 0.25 ether);

        uint256 proxyBefore = address(proxy).balance;
        controller.coverDebt();
        assertEq(address(proxy).balance, proxyBefore + 0.25 ether);
        assertEq(controller.callbackReserve(), 0.75 ether);

        proxy.setDebt(address(controller), 5 ether);
        vm.expectRevert();
        controller.coverDebt();
        assertEq(address(controller).balance, 0.75 ether);

        vm.prank(member);
        vm.expectRevert();
        controller.pay(1);
    }

    function test_ignoreReasonConstants() public pure {
        assertEq(EtherPassIds.IGNORE_STALE, 1);
        assertEq(EtherPassIds.IGNORE_DUPLICATE, 2);
        assertEq(EtherPassIds.IGNORE_CONFLICT, 3);
    }
}
