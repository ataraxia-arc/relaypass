// SPDX-License-Identifier: MIT
pragma solidity 0.8.29;

import {Test} from "forge-std/Test.sol";
import {Vm} from "forge-std/Vm.sol";
import {IReactive} from "@reactive/src/interfaces/IReactive.sol";
import {AbstractPayer} from "@reactive/src/base/AbstractPayer.sol";
import {EtherPassCoordinator} from "../../src/EtherPassCoordinator.sol";
import {AccessController} from "../../src/AccessController.sol";
import {EtherArcade} from "../../src/EtherArcade.sol";
import {MembershipRegistry} from "../../src/MembershipRegistry.sol";
import {IAccessController} from "../../src/interfaces/IAccessController.sol";
import {EtherPassIds} from "../../src/libraries/EtherPassIds.sol";
import {EtherPassNetworks} from "../../src/libraries/EtherPassNetworks.sol";
import {MockSystem} from "../mocks/MockSystem.sol";
import {MockCallbackProxy} from "../mocks/MockCallbackProxy.sol";

contract CoordinatorHarness is Test {
    bytes32 internal constant CALLBACK_REQUESTED = keccak256("CallbackRequested(uint256,address,uint64,bytes)");
    uint256 internal constant TOPIC = uint256(keccak256("MembershipUpdated(address,uint256,uint256,bool,uint256)"));

    MockSystem internal system;
    EtherPassCoordinator internal coordinator;
    MembershipRegistry internal registry;
    AccessController internal controller;
    EtherArcade internal arcade;
    MockCallbackProxy internal proxy;

    address internal operator;
    address internal issuer;
    address internal member;
    address internal other;

    uint256 internal constant PRICE = EtherPassIds.FOUNDERS_PRICE_WEI;

    function _etch() internal {
        MockSystem implementation = new MockSystem();
        vm.etch(EtherPassNetworks.SYSTEM, address(implementation).code);
        system = MockSystem(payable(EtherPassNetworks.SYSTEM));
    }

    function _deployCoordinator(address registryAddress) internal {
        operator = makeAddr("operator");
        coordinator = new EtherPassCoordinator(registryAddress, operator);
    }

    function _deployFull() internal {
        _etch();
        issuer = makeAddr("issuer");
        member = makeAddr("member");
        other = makeAddr("other");
        vm.deal(member, 100 ether);
        vm.deal(other, 100 ether);
        registry = new MembershipRegistry(issuer, makeAddr("registrar"), PRICE, EtherPassIds.FOUNDERS_DURATION);
        _deployCoordinator(address(registry));
        proxy = new MockCallbackProxy();
        controller = new AccessController(
            address(proxy),
            address(coordinator),
            EtherPassNetworks.BASE_SEPOLIA_CHAIN_ID,
            address(registry),
            EtherPassIds.FOUNDERS_PASS_ID,
            EtherPassIds.PREMIUM_GENERATION
        );
        arcade = new EtherArcade(address(controller), EtherPassIds.FOUNDERS_PASS_ID);
        vm.prank(operator);
        coordinator.configureDestination(address(controller), 1_000_000);
        vm.prank(operator);
        coordinator.activateSubscription();
    }

    function _record(
        address registryAddress,
        address who,
        uint256 expiresAt,
        bool active,
        uint256 version,
        uint256 txHash,
        uint256 logIndex
    )
        internal
        pure
        returns (IReactive.LogRecord memory)
    {
        return IReactive.LogRecord({
            chainId: EtherPassNetworks.BASE_SEPOLIA_CHAIN_ID,
            contractAddress: registryAddress,
            topic0: TOPIC,
            topic1: uint256(uint160(who)),
            topic2: EtherPassIds.FOUNDERS_PASS_ID,
            topic3: 0,
            data: abi.encode(expiresAt, active, version),
            blockNumber: 10,
            opCode: 3,
            blockHash: uint256(keccak256("block")),
            txHash: txHash,
            logIndex: logIndex
        });
    }

    function _react(IReactive.LogRecord memory log) internal returns (Vm.Log[] memory logs) {
        vm.recordLogs();
        vm.prank(EtherPassNetworks.SYSTEM);
        coordinator.react(log);
        logs = vm.getRecordedLogs();
    }

    function _callbackPayload(Vm.Log[] memory logs) internal pure returns (bool found, bytes memory payload) {
        for (uint256 i; i < logs.length; ++i) {
            if (logs[i].topics.length > 0 && logs[i].topics[0] == CALLBACK_REQUESTED) {
                (,,, payload) = abi.decode(logs[i].data, (uint256, address, uint64, bytes));
                return (true, payload);
            }
        }
    }

    function _decodePayload(bytes memory payload)
        internal
        pure
        returns (
            address sender,
            address who,
            uint256 passId,
            bytes32 permission,
            uint256 expiresAt,
            bool active,
            uint256 version
        )
    {
        bytes memory args = new bytes(payload.length - 4);
        for (uint256 i; i < args.length; ++i) {
            args[i] = payload[i + 4];
        }
        return abi.decode(args, (address, address, uint256, bytes32, uint256, bool, uint256));
    }

    function _requirePayload(Vm.Log[] memory logs) internal pure returns (bytes memory payload) {
        bool found;
        (found, payload) = _callbackPayload(logs);
        require(found, "missing callback");
    }

    function _deliverAs(bytes memory payload) internal {
        address reactiveSender = address(coordinator);
        assembly {
            mstore(add(payload, 36), reactiveSender)
        }
        vm.prank(address(proxy));
        (bool ok, bytes memory err) = address(controller).call(payload);
        if (!ok) {
            assembly {
                revert(add(err, 32), mload(err))
            }
        }
    }

    function _buyAndCapture(address who)
        internal
        returns (IReactive.LogRecord memory log, uint256 expiresAt, uint256 version)
    {
        vm.recordLogs();
        vm.prank(who);
        registry.purchasePass{value: PRICE}(EtherPassIds.FOUNDERS_PASS_ID);
        Vm.Log[] memory logs = vm.getRecordedLogs();
        Vm.Log memory found = _findMembership(logs);
        (expiresAt,, version) = abi.decode(found.data, (uint256, bool, uint256));
        log = _fromVm(found, uint256(keccak256(abi.encode("purchase", who, version))), 0);
    }

    function _fromVm(
        Vm.Log memory found,
        uint256 txHash,
        uint256 logIndex
    )
        internal
        view
        returns (IReactive.LogRecord memory)
    {
        return IReactive.LogRecord({
            chainId: EtherPassNetworks.BASE_SEPOLIA_CHAIN_ID,
            contractAddress: address(registry),
            topic0: uint256(found.topics[0]),
            topic1: uint256(found.topics[1]),
            topic2: uint256(found.topics[2]),
            topic3: 0,
            data: found.data,
            blockNumber: block.number,
            opCode: 3,
            blockHash: uint256(keccak256(abi.encode(block.number, found.data))),
            txHash: txHash,
            logIndex: logIndex
        });
    }

    function _findMembership(Vm.Log[] memory logs) internal pure returns (Vm.Log memory found) {
        bytes32 topic = bytes32(TOPIC);
        for (uint256 i; i < logs.length; ++i) {
            if (logs[i].topics.length > 0 && logs[i].topics[0] == topic) return logs[i];
        }
        revert("missing membership log");
    }

    function _syncPurchase(address who) internal returns (uint256 expiresAt, uint256 version) {
        IReactive.LogRecord memory log;
        (log, expiresAt, version) = _buyAndCapture(who);
        bytes memory payload = _requirePayload(_react(log));
        _deliverAs(payload);
    }

    function _expectUnauthorized(address caller) internal {
        IReactive.LogRecord memory log = _record(address(registry), member, 1, true, 1, 1, 0);
        vm.expectRevert(abi.encodeWithSelector(AbstractPayer.NotAuthorized.selector, caller, EtherPassNetworks.SYSTEM));
        vm.prank(caller);
        coordinator.react(log);
    }
}
