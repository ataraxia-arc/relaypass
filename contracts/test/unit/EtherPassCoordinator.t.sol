// SPDX-License-Identifier: MIT
pragma solidity 0.8.29;

import {IReactive} from "@reactive/src/interfaces/IReactive.sol";
import {IAccessController} from "../../src/interfaces/IAccessController.sol";
import {EtherPassCoordinator} from "../../src/EtherPassCoordinator.sol";
import {EtherPassIds} from "../../src/libraries/EtherPassIds.sol";
import {EtherPassNetworks} from "../../src/libraries/EtherPassNetworks.sol";
import {Vm} from "forge-std/Vm.sol";
import {MockSystem} from "../mocks/MockSystem.sol";
import {CoordinatorHarness} from "../utils/CoordinatorHarness.sol";

contract EtherPassCoordinatorTest is CoordinatorHarness {
    function setUp() public {
        _deployFull();
    }

    function test_configurationMatchesCanonicalProduct() public view {
        assertEq(coordinator.originRegistry(), address(registry));
        assertEq(coordinator.operator(), operator);
        assertEq(coordinator.originChainId(), EtherPassNetworks.BASE_SEPOLIA_CHAIN_ID);
        assertEq(coordinator.destinationChainId(), EtherPassNetworks.ETHEREUM_SEPOLIA_CHAIN_ID);
        assertEq(
            coordinator.membershipUpdatedTopic(),
            uint256(keccak256("MembershipUpdated(address,uint256,uint256,bool,uint256)"))
        );
        assertEq(coordinator.premiumGeneration(), keccak256("ETHER_ARCADE_PREMIUM_GENERATION"));
        assertEq(IAccessController.applyMembershipUpdate.selector, bytes4(hex"ff5981a7"));
        assertEq(coordinator.destinationController(), address(controller));
        assertEq(coordinator.callbackGasLimit(), 1_000_000);
        assertTrue(coordinator.subscriptionIntended());
        assertTrue(coordinator.isOperational());

        (uint256 chainId, address origin, uint256 topic0, uint256 topic1, uint256 topic2, uint256 topic3) =
            coordinator.subscriptionCriteria();
        assertEq(chainId, EtherPassNetworks.BASE_SEPOLIA_CHAIN_ID);
        assertEq(origin, address(registry));
        assertEq(topic0, coordinator.membershipUpdatedTopic());
        assertEq(topic1, coordinator.subscriptionWildcard());
        assertEq(topic2, EtherPassIds.FOUNDERS_PASS_ID);
        assertEq(topic3, coordinator.subscriptionWildcard());
        assertTrue(topic1 != 0);
    }

    function test_subscriptionUsesTheCentralFilter() public {
        vm.recordLogs();
        vm.prank(operator);
        coordinator.suspendSubscription();
        vm.prank(operator);
        coordinator.resumeSubscription();
        Vm.Log[] memory logs = vm.getRecordedLogs();
        bytes32 subscribed = keccak256("Subscribed(address,uint256,address,uint256,uint256,uint256,uint256)");
        uint256 seen;
        for (uint256 i; i < logs.length; ++i) {
            if (logs[i].topics[0] != subscribed) continue;
            seen += 1;
            (uint256 chainId, address origin, uint256 topic0, uint256 topic1, uint256 topic2, uint256 topic3) =
                abi.decode(logs[i].data, (uint256, address, uint256, uint256, uint256, uint256));
            assertEq(chainId, EtherPassNetworks.BASE_SEPOLIA_CHAIN_ID);
            assertEq(origin, address(registry));
            assertEq(topic0, coordinator.membershipUpdatedTopic());
            assertEq(topic1, coordinator.subscriptionWildcard());
            assertEq(topic2, 1);
            assertEq(topic3, coordinator.subscriptionWildcard());
        }
        assertEq(seen, 1);
    }

    function test_rejectsZeroConstructorArguments() public {
        _etch();
        vm.expectRevert(EtherPassCoordinator.ZeroAddress.selector);
        new EtherPassCoordinator(address(0), operator);
        vm.expectRevert(EtherPassCoordinator.ZeroAddress.selector);
        new EtherPassCoordinator(address(registry), address(0));
    }

    function test_destinationIsOneTimeAndOperatorOnly() public {
        EtherPassCoordinator fresh = new EtherPassCoordinator(address(registry), operator);
        vm.expectRevert(abi.encodeWithSelector(EtherPassCoordinator.Unauthorized.selector, address(this)));
        fresh.configureDestination(address(controller), 200_000);

        vm.prank(operator);
        fresh.configureDestination(address(controller), 200_000);
        vm.prank(operator);
        vm.expectRevert(EtherPassCoordinator.DestinationAlreadyConfigured.selector);
        fresh.configureDestination(makeAddr("other-controller"), 200_000);

        vm.prank(operator);
        vm.expectRevert(abi.encodeWithSelector(EtherPassCoordinator.InvalidGasLimit.selector, uint64(99_999)));
        fresh.setCallbackGasLimit(99_999);
        vm.prank(operator);
        fresh.setCallbackGasLimit(250_000);
        assertEq(fresh.callbackGasLimit(), 250_000);
        assertEq(fresh.destinationController(), address(controller));

        vm.expectRevert(abi.encodeWithSelector(EtherPassCoordinator.Unauthorized.selector, member));
        vm.prank(member);
        fresh.setCallbackGasLimit(250_000);
    }

    function test_subscriptionLifecycle() public {
        EtherPassCoordinator fresh = new EtherPassCoordinator(address(registry), operator);
        vm.prank(operator);
        vm.expectRevert(EtherPassCoordinator.DestinationNotConfigured.selector);
        fresh.activateSubscription();

        vm.prank(operator);
        fresh.configureDestination(address(controller), 200_000);
        vm.prank(operator);
        vm.expectRevert(EtherPassCoordinator.SubscriptionInactive.selector);
        fresh.resumeSubscription();

        vm.prank(operator);
        fresh.activateSubscription();
        vm.prank(operator);
        vm.expectRevert(EtherPassCoordinator.SubscriptionAlreadyActive.selector);
        fresh.activateSubscription();

        vm.prank(operator);
        fresh.suspendSubscription();
        assertFalse(fresh.subscriptionIntended());
        vm.prank(operator);
        vm.expectRevert(EtherPassCoordinator.SubscriptionInactive.selector);
        fresh.suspendSubscription();
        vm.prank(operator);
        vm.expectRevert(EtherPassCoordinator.SubscriptionAlreadyActive.selector);
        fresh.activateSubscription();
        vm.prank(operator);
        fresh.resumeSubscription();
        assertTrue(fresh.subscriptionIntended());
        assertEq(fresh.activationCount(), 2);
    }

    function test_onlySystemCanReact() public {
        _expectUnauthorized(address(this));
        _expectUnauthorized(operator);
        _expectUnauthorized(member);
    }

    function test_validLogRequestsExactPayload() public {
        uint256 expiresAt = block.timestamp + 30 days;
        IReactive.LogRecord memory log = _record(address(registry), member, expiresAt, true, 4, 11, 2);
        bytes memory payload = _requirePayload(_react(log));
        assertEq(bytes4(payload), IAccessController.applyMembershipUpdate.selector);
        (
            address sender,
            address who,
            uint256 passId,
            bytes32 permission,
            uint256 expiry,
            bool active,
            uint256 version
        ) = _decodePayload(payload);
        assertEq(sender, address(0));
        assertEq(who, member);
        assertEq(passId, 1);
        assertEq(permission, EtherPassIds.PREMIUM_GENERATION);
        assertEq(expiry, expiresAt);
        assertTrue(active);
        assertEq(version, 4);
        assertEq(coordinator.highestRequestedVersion(member), 4);
        assertTrue(coordinator.processedLog(coordinator.originLogId(log)));
    }

    function test_repeatedLogDoesNotRequestTwice() public {
        IReactive.LogRecord memory log = _record(address(registry), member, 50, true, 1, 11, 0);
        _react(log);
        (bool found,) = _callbackPayload(_react(log));
        assertFalse(found);
    }

    function test_sameTransactionLogsStayDistinct() public {
        IReactive.LogRecord memory first = _record(address(registry), member, 50, true, 1, 11, 0);
        IReactive.LogRecord memory second = _record(address(registry), other, 60, true, 1, 11, 1);
        (bool firstFound,) = _callbackPayload(_react(first));
        (bool secondFound,) = _callbackPayload(_react(second));
        assertTrue(firstFound);
        assertTrue(secondFound);
        assertEq(coordinator.highestRequestedVersion(member), 1);
        assertEq(coordinator.highestRequestedVersion(other), 1);
    }

    function test_sameVersionResyncRequestsAnotherCallback() public {
        IReactive.LogRecord memory first = _record(address(registry), member, 50, true, 3, 11, 0);
        IReactive.LogRecord memory resync = _record(address(registry), member, 50, true, 3, 12, 0);
        _react(first);
        (bool resyncFound,) = _callbackPayload(_react(resync));
        assertTrue(resyncFound);
        assertEq(coordinator.highestRequestedVersion(member), 3);
    }

    function test_olderVersionIsIgnoredAndConflictDoesNotReplaceSnapshot() public {
        IReactive.LogRecord memory current = _record(address(registry), member, 80, true, 5, 1, 0);
        _react(current);
        IReactive.LogRecord memory older = _record(address(registry), member, 10, true, 4, 2, 0);
        (bool found,) = _callbackPayload(_react(older));
        assertFalse(found);
        assertEq(coordinator.highestRequestedVersion(member), 5);

        IReactive.LogRecord memory conflict = _record(address(registry), member, 99, false, 5, 3, 0);
        (found,) = _callbackPayload(_react(conflict));
        assertFalse(found);
        assertEq(coordinator.requestedSnapshot(member), keccak256(abi.encode(uint256(80), true, uint256(5))));
    }

    function test_failedRequestRollsBackProcessing() public {
        IReactive.LogRecord memory log = _record(address(registry), member, 50, true, 1, 9, 0);
        system.setRevertNextCallback(true);
        vm.expectRevert(MockSystem.CallbackRequestFailed.selector);
        vm.prank(EtherPassNetworks.SYSTEM);
        coordinator.react(log);
        assertFalse(coordinator.processedLog(coordinator.originLogId(log)));
        assertEq(coordinator.highestRequestedVersion(member), 0);

        system.setRevertNextCallback(false);
        (bool recovered,) = _callbackPayload(_react(log));
        assertTrue(recovered);
        assertEq(coordinator.highestRequestedVersion(member), 1);
    }

    function test_malformedLogsDoNotRevertOrRequest() public {
        IReactive.LogRecord memory log = _record(address(registry), member, 50, true, 1, 1, 0);

        log.chainId = 1;
        _assertSkipped(log, 1);
        log.chainId = EtherPassNetworks.BASE_SEPOLIA_CHAIN_ID;

        log.contractAddress = makeAddr("foreign");
        _assertSkipped(log, 2);
        log.contractAddress = address(registry);

        log.topic0 = 1;
        _assertSkipped(log, 3);
        log.topic0 = coordinator.membershipUpdatedTopic();

        log.opCode = 2;
        _assertSkipped(log, 4);
        log.opCode = 3;

        log.data = abi.encode(uint256(1), true);
        _assertSkipped(log, 5);

        log.data = abi.encode(uint256(1), uint256(2), uint256(1));
        _assertSkipped(log, 8);

        log.topic1 = 0;
        log.data = abi.encode(uint256(1), true, uint256(1));
        _assertSkipped(log, 6);

        log.topic1 = uint256(uint160(member));
        log.topic2 = 9;
        _assertSkipped(log, 7);

        log.topic2 = 1;
        log.data = abi.encode(uint256(1), true, uint256(0));
        _assertSkipped(log, 9);
    }

    function test_notOperationalDoesNotConsumeTheLog() public {
        vm.prank(operator);
        coordinator.suspendSubscription();
        IReactive.LogRecord memory log = _record(address(registry), member, 50, true, 1, 4, 0);
        (bool found,) = _callbackPayload(_react(log));
        assertFalse(found);
        assertFalse(coordinator.processedLog(coordinator.originLogId(log)));
        vm.prank(operator);
        coordinator.resumeSubscription();
        (bool resumed,) = _callbackPayload(_react(log));
        assertTrue(resumed);
    }

    function test_inactiveSnapshotIsStillForwarded() public {
        IReactive.LogRecord memory log = _record(address(registry), member, 1, false, 2, 8, 0);
        bytes memory payload = _requirePayload(_react(log));
        (,,,,, bool active,) = _decodePayload(payload);
        assertFalse(active);
    }

    function test_coverDebtPaysOnlyTheSystemContract() public {
        system.setDebt(address(coordinator), 0.2 ether);
        vm.deal(address(coordinator), 0.5 ether);
        uint256 before = EtherPassNetworks.SYSTEM.balance;
        coordinator.coverReactiveDebt();
        assertEq(EtherPassNetworks.SYSTEM.balance - before, 0.2 ether);
        assertEq(address(coordinator).balance, 0.3 ether);

        vm.deal(address(coordinator), 0);
        system.setDebt(address(coordinator), 1);
        vm.expectRevert();
        coordinator.coverReactiveDebt();
    }

    function _assertSkipped(IReactive.LogRecord memory log, uint8 reason) internal {
        Vm.Log[] memory logs = _react(log);
        (bool found,) = _callbackPayload(logs);
        assertFalse(found);
        assertTrue(coordinator.processedLog(coordinator.originLogId(log)));
        bytes32 skippedTopic = keccak256("LogSkipped(bytes32,uint8)");
        bool matched;
        for (uint256 i; i < logs.length; ++i) {
            if (logs[i].topics.length > 0 && logs[i].topics[0] == skippedTopic) {
                assertEq(abi.decode(logs[i].data, (uint8)), reason);
                matched = true;
            }
        }
        assertTrue(matched);
        log.txHash += 1;
    }
}
