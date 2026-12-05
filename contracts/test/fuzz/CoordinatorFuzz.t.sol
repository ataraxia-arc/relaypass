// SPDX-License-Identifier: MIT
pragma solidity 0.8.29;

import {IReactive} from "@reactive/src/interfaces/IReactive.sol";
import {EtherPassNetworks} from "../../src/libraries/EtherPassNetworks.sol";
import {CoordinatorHarness} from "../utils/CoordinatorHarness.sol";

contract CoordinatorFuzzTest is CoordinatorHarness {
    function setUp() public {
        _deployFull();
    }

    function testFuzz_onlySystemReacts(address caller) public {
        vm.assume(caller != EtherPassNetworks.SYSTEM);
        IReactive.LogRecord memory log = _record(address(registry), member, 100, true, 1, 1, 0);
        vm.expectRevert();
        vm.prank(caller);
        coordinator.react(log);
        assertEq(coordinator.highestRequestedVersion(member), 0);
    }

    function testFuzz_systemDeliveryDoesNotRevertOnGarbage(
        uint256 chainId,
        address emitter,
        uint256 topic0,
        uint256 topic1,
        uint256 topic2,
        uint8 opcode,
        bytes memory data
    )
        public
    {
        vm.assume(data.length <= 128);
        IReactive.LogRecord memory log = IReactive.LogRecord({
            chainId: chainId,
            contractAddress: emitter,
            topic0: topic0,
            topic1: topic1,
            topic2: topic2,
            topic3: 0,
            data: data,
            blockNumber: 1,
            opCode: opcode,
            blockHash: 1,
            txHash: uint256(keccak256(data)),
            logIndex: opcode
        });
        vm.prank(EtherPassNetworks.SYSTEM);
        coordinator.react(log);
    }

    function testFuzz_duplicateIdentityIsStable(uint256 txHash, uint256 logIndex, uint256 blockHash) public view {
        IReactive.LogRecord memory log = _record(address(registry), member, 100, true, 1, txHash, logIndex);
        log.blockHash = blockHash;
        assertEq(coordinator.originLogId(log), coordinator.originLogId(log));
    }
}
