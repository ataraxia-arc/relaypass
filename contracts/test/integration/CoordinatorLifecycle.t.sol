// SPDX-License-Identifier: MIT
pragma solidity 0.8.29;

import {IReactive} from "@reactive/src/interfaces/IReactive.sol";
import {Vm} from "forge-std/Vm.sol";
import {IEtherArcade} from "../../src/interfaces/IEtherArcade.sol";
import {EtherPassIds} from "../../src/libraries/EtherPassIds.sol";
import {CoordinatorHarness} from "../utils/CoordinatorHarness.sol";

/// @notice Local lifecycle through the real coordinator. The system contract and callback proxy are mocks.
///         This is not a public testnet execution.
contract CoordinatorLifecycleTest is CoordinatorHarness {
    uint256 internal constant PASS = EtherPassIds.FOUNDERS_PASS_ID;
    bytes32 internal constant PERMISSION = EtherPassIds.PREMIUM_GENERATION;

    function setUp() public {
        _deployFull();
    }

    function test_purchaseReachesPremiumOnlyAfterAuthenticatedCallback() public {
        (IReactive.LogRecord memory log, uint256 expiresAt, uint256 version) = _buyAndCapture(member);
        assertEq(version, 1);
        assertFalse(controller.hasAccess(member, PASS, PERMISSION));
        vm.prank(member);
        vm.expectRevert(abi.encodeWithSelector(IEtherArcade.PremiumAccessRequired.selector, member));
        arcade.generatePremium();

        bytes memory payload = _requirePayload(_react(log));
        assertFalse(controller.hasAccess(member, PASS, PERMISSION));
        _deliverAs(payload);

        assertTrue(controller.hasAccess(member, PASS, PERMISSION));
        assertEq(controller.getEntitlement(member, PASS, PERMISSION).expiresAt, expiresAt);
        assertEq(controller.getEntitlement(member, PASS, PERMISSION).version, 1);
        vm.prank(member);
        arcade.generateStandard();
        vm.prank(member);
        arcade.generatePremium();
        assertEq(arcade.getResourceBalance(member), EtherPassIds.STANDARD_CRYSTALS + EtherPassIds.PREMIUM_CRYSTALS);
    }

    function test_renewalUpdatesDestinationOnlyAfterCallback() public {
        _syncPurchase(member);
        uint256 previous = controller.getEntitlement(member, PASS, PERMISSION).expiresAt;

        vm.recordLogs();
        vm.prank(member);
        registry.renewPass{value: PRICE}(PASS);
        Vm.Log memory found = _findMembership(vm.getRecordedLogs());
        (uint256 originExpiry,, uint256 version) = abi.decode(found.data, (uint256, bool, uint256));
        assertGt(originExpiry, previous);
        assertEq(version, 2);
        assertEq(controller.getEntitlement(member, PASS, PERMISSION).expiresAt, previous);

        IReactive.LogRecord memory log = _fromVm(found, uint256(keccak256("renew")), 0);
        _deliverAs(_requirePayload(_react(log)));
        assertEq(controller.getEntitlement(member, PASS, PERMISSION).expiresAt, originExpiry);
        assertEq(controller.getEntitlement(member, PASS, PERMISSION).version, 2);
        assertTrue(controller.hasAccess(member, PASS, PERMISSION));
    }

    function test_revocationRemovesPremiumAndKeepsResources() public {
        _syncPurchase(member);
        vm.prank(member);
        arcade.generatePremium();
        uint256 crystals = arcade.getResourceBalance(member);
        assertTrue(controller.hasAccess(member, PASS, PERMISSION));

        vm.recordLogs();
        vm.prank(issuer);
        registry.revokePass(member, PASS);
        Vm.Log memory found = _findMembership(vm.getRecordedLogs());
        assertTrue(controller.hasAccess(member, PASS, PERMISSION));

        IReactive.LogRecord memory log = _fromVm(found, uint256(keccak256("revoke")), 0);
        _deliverAs(_requirePayload(_react(log)));
        assertFalse(controller.hasAccess(member, PASS, PERMISSION));
        assertEq(controller.getEntitlement(member, PASS, PERMISSION).version, 2);
        assertFalse(controller.getEntitlement(member, PASS, PERMISSION).active);

        vm.prank(member);
        vm.expectRevert(abi.encodeWithSelector(IEtherArcade.PremiumAccessRequired.selector, member));
        arcade.generatePremium();
        vm.prank(member);
        arcade.generateStandard();
        assertEq(arcade.getResourceBalance(member), crystals + EtherPassIds.STANDARD_CRYSTALS);
    }

    function test_outOfOrderCallbacksKeepTheNewestRevocation() public {
        (IReactive.LogRecord memory purchaseLog,,) = _buyAndCapture(member);
        bytes memory purchasePayload = _requirePayload(_react(purchaseLog));

        vm.recordLogs();
        vm.prank(member);
        registry.renewPass{value: PRICE}(PASS);
        IReactive.LogRecord memory renewLog =
            _fromVm(_findMembership(vm.getRecordedLogs()), uint256(keccak256("renew-d")), 0);
        bytes memory renewPayload = _requirePayload(_react(renewLog));

        vm.recordLogs();
        vm.prank(issuer);
        registry.revokePass(member, PASS);
        IReactive.LogRecord memory revokeLog =
            _fromVm(_findMembership(vm.getRecordedLogs()), uint256(keccak256("revoke-d")), 0);
        bytes memory revokePayload = _requirePayload(_react(revokeLog));

        _deliverAs(revokePayload);
        _deliverAs(purchasePayload);
        _deliverAs(renewPayload);

        assertFalse(controller.hasAccess(member, PASS, PERMISSION));
        assertEq(controller.getEntitlement(member, PASS, PERMISSION).version, 3);
        assertFalse(controller.getEntitlement(member, PASS, PERMISSION).active);
    }

    function test_withheldCallbackRecoversThroughResync() public {
        (IReactive.LogRecord memory log,, uint256 version) = _buyAndCapture(member);
        _requirePayload(_react(log));
        assertFalse(controller.hasAccess(member, PASS, PERMISSION));

        vm.warp(block.timestamp + EtherPassIds.RESYNC_COOLDOWN + 1);
        vm.recordLogs();
        vm.prank(member);
        registry.resyncMembership(member, PASS);
        Vm.Log memory found = _findMembership(vm.getRecordedLogs());
        (uint256 expiresAt, bool active, uint256 resyncVersion) = abi.decode(found.data, (uint256, bool, uint256));
        assertEq(resyncVersion, version);
        assertTrue(active);

        IReactive.LogRecord memory resyncLog = _fromVm(found, uint256(keccak256("resync")), 0);
        assertTrue(coordinator.originLogId(resyncLog) != coordinator.originLogId(log));
        bytes memory payload = _requirePayload(_react(resyncLog));
        _deliverAs(payload);
        assertTrue(controller.hasAccess(member, PASS, PERMISSION));
        assertEq(controller.getEntitlement(member, PASS, PERMISSION).version, version);
        assertEq(controller.getEntitlement(member, PASS, PERMISSION).expiresAt, expiresAt);

        uint256 crystals = arcade.getResourceBalance(member);
        _deliverAs(payload);
        assertEq(controller.getEntitlement(member, PASS, PERMISSION).expiresAt, expiresAt);
        assertEq(controller.getEntitlement(member, PASS, PERMISSION).version, version);
        assertEq(arcade.getResourceBalance(member), crystals);
    }

    function test_expirationDoesNotNeedAnotherCallback() public {
        (uint256 expiresAt,) = _syncPurchase(member);
        vm.warp(expiresAt);
        assertFalse(controller.hasAccess(member, PASS, PERMISSION));
        vm.prank(member);
        vm.expectRevert(abi.encodeWithSelector(IEtherArcade.PremiumAccessRequired.selector, member));
        arcade.generatePremium();
        vm.prank(member);
        arcade.generateStandard();
        assertEq(arcade.getResourceBalance(member), EtherPassIds.STANDARD_CRYSTALS);
    }
}
