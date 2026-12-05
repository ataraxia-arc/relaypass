// SPDX-License-Identifier: MIT
pragma solidity 0.8.29;

import {Test} from "forge-std/Test.sol";
import {Vm} from "forge-std/Vm.sol";
import {IReactive} from "@reactive/src/interfaces/IReactive.sol";
import {EtherPassNetworks} from "../../src/libraries/EtherPassNetworks.sol";
import {MockSystem} from "../mocks/MockSystem.sol";
import {MockCallbackProxy} from "../mocks/MockCallbackProxy.sol";
import {OriginEmitter} from "../../poc/reactive-omni/OriginEmitter.sol";
import {FeasibilityReactive} from "../../poc/reactive-omni/FeasibilityReactive.sol";
import {FeasibilityReceiver} from "../../poc/reactive-omni/FeasibilityReceiver.sol";

/// @notice Local proof that an origin log can be turned into an authenticated destination write.
///         This does not broadcast to Lasna or Sepolia.
contract ReactiveFeasibilityTest is Test {
    bytes32 internal constant TOPIC = keccak256("MembershipUpdated(address,uint256,uint256,bool,uint256)");

    function test_localOmniPath() public {
        MockSystem implementation = new MockSystem();
        vm.etch(EtherPassNetworks.SYSTEM, address(implementation).code);

        OriginEmitter origin = new OriginEmitter();
        vm.recordLogs();
        FeasibilityReactive reactive =
            new FeasibilityReactive(EtherPassNetworks.BASE_SEPOLIA_CHAIN_ID, address(origin), uint256(TOPIC));
        Vm.Log[] memory subscribeLogs = vm.getRecordedLogs();
        assertEq(subscribeLogs[0].emitter, EtherPassNetworks.SYSTEM);

        MockCallbackProxy proxy = new MockCallbackProxy();
        FeasibilityReceiver receiver = new FeasibilityReceiver(address(proxy), address(reactive));
        reactive.configureDestination(EtherPassNetworks.ETHEREUM_SEPOLIA_CHAIN_ID, address(receiver), 500_000);

        address member = makeAddr("member");
        vm.recordLogs();
        origin.emitUpdate(member, 1, block.timestamp + 30 days, true, 7);
        Vm.Log[] memory originLogs = vm.getRecordedLogs();

        IReactive.LogRecord memory log = IReactive.LogRecord({
            chainId: EtherPassNetworks.BASE_SEPOLIA_CHAIN_ID,
            contractAddress: address(origin),
            topic0: uint256(originLogs[0].topics[0]),
            topic1: uint256(originLogs[0].topics[1]),
            topic2: uint256(originLogs[0].topics[2]),
            topic3: 0,
            data: originLogs[0].data,
            blockNumber: block.number,
            opCode: 3,
            blockHash: 0,
            txHash: uint256(keccak256("local-only")),
            logIndex: 0
        });

        vm.recordLogs();
        vm.prank(EtherPassNetworks.SYSTEM);
        reactive.react(log);
        Vm.Log[] memory callbackLogs = vm.getRecordedLogs();
        assertEq(callbackLogs[0].emitter, EtherPassNetworks.SYSTEM);

        (uint256 chainId, address recipient, uint64 gasLimit, bytes memory payload) =
            abi.decode(callbackLogs[0].data, (uint256, address, uint64, bytes));
        assertEq(chainId, EtherPassNetworks.ETHEREUM_SEPOLIA_CHAIN_ID);
        assertEq(recipient, address(receiver));
        assertEq(gasLimit, 500_000);
        assertEq(bytes4(payload), FeasibilityReceiver.applySignal.selector);

        assembly {
            mstore(add(payload, 36), reactive)
        }
        vm.prank(address(proxy));
        (bool ok,) = address(receiver).call(payload);
        assertTrue(ok);
        assertEq(receiver.lastVersion(), 7);
        assertEq(receiver.lastMember(), member);
        assertEq(receiver.updates(), 1);
    }

    function test_reactRejectsNonSystemAndForeignLogs() public {
        MockSystem implementation = new MockSystem();
        vm.etch(EtherPassNetworks.SYSTEM, address(implementation).code);
        OriginEmitter origin = new OriginEmitter();
        FeasibilityReactive reactive =
            new FeasibilityReactive(EtherPassNetworks.BASE_SEPOLIA_CHAIN_ID, address(origin), uint256(TOPIC));
        reactive.configureDestination(EtherPassNetworks.ETHEREUM_SEPOLIA_CHAIN_ID, makeAddr("dest"), 100_000);

        IReactive.LogRecord memory log = IReactive.LogRecord({
            chainId: EtherPassNetworks.BASE_SEPOLIA_CHAIN_ID,
            contractAddress: address(origin),
            topic0: uint256(TOPIC),
            topic1: uint256(uint160(makeAddr("member"))),
            topic2: 1,
            topic3: 0,
            data: abi.encode(uint256(1), true, uint256(1)),
            blockNumber: 1,
            opCode: 3,
            blockHash: 0,
            txHash: 1,
            logIndex: 0
        });

        vm.expectRevert();
        reactive.react(log);

        log.contractAddress = makeAddr("foreign");
        vm.prank(EtherPassNetworks.SYSTEM);
        vm.expectRevert(FeasibilityReactive.UnexpectedLog.selector);
        reactive.react(log);
    }

    function test_destinationMustBeConfiguredByOwner() public {
        MockSystem implementation = new MockSystem();
        vm.etch(EtherPassNetworks.SYSTEM, address(implementation).code);
        OriginEmitter origin = new OriginEmitter();
        FeasibilityReactive reactive =
            new FeasibilityReactive(EtherPassNetworks.BASE_SEPOLIA_CHAIN_ID, address(origin), uint256(TOPIC));

        vm.expectRevert(abi.encodeWithSelector(FeasibilityReactive.Unauthorized.selector, address(1)));
        vm.prank(address(1));
        reactive.configureDestination(EtherPassNetworks.ETHEREUM_SEPOLIA_CHAIN_ID, makeAddr("dest"), 100_000);

        IReactive.LogRecord memory log = IReactive.LogRecord({
            chainId: EtherPassNetworks.BASE_SEPOLIA_CHAIN_ID,
            contractAddress: address(origin),
            topic0: uint256(TOPIC),
            topic1: uint256(uint160(makeAddr("member"))),
            topic2: 1,
            topic3: 0,
            data: abi.encode(uint256(1), true, uint256(1)),
            blockNumber: 1,
            opCode: 3,
            blockHash: 0,
            txHash: 1,
            logIndex: 0
        });
        vm.prank(EtherPassNetworks.SYSTEM);
        vm.expectRevert(FeasibilityReactive.DestinationNotConfigured.selector);
        reactive.react(log);

        log.opCode = 2;
        reactive.configureDestination(EtherPassNetworks.ETHEREUM_SEPOLIA_CHAIN_ID, makeAddr("dest"), 100_000);
        vm.prank(EtherPassNetworks.SYSTEM);
        vm.expectRevert(FeasibilityReactive.UnexpectedLog.selector);
        reactive.react(log);
    }
}
