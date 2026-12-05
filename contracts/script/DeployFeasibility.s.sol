// SPDX-License-Identifier: MIT
pragma solidity 0.8.29;

import {Script, console2} from "forge-std/Script.sol";
import {EtherPassNetworks} from "../src/libraries/EtherPassNetworks.sol";
import {OriginEmitter} from "../poc/reactive-omni/OriginEmitter.sol";
import {FeasibilityReactive} from "../poc/reactive-omni/FeasibilityReactive.sol";
import {FeasibilityReceiver} from "../poc/reactive-omni/FeasibilityReceiver.sol";

/// @title Deployment prep for the disposable Omni proof of concept.
/// @notice One script cannot deploy across three chains. Run the matching function against one RPC.
///         Do not add `--broadcast` unless a dedicated testnet signer is funded and you intend to send it.
///         This file does not record a deployment. A simulation address is not a live contract.
contract DeployFeasibility is Script {
    error UnexpectedChain(uint256 chainId);

    function deployOrigin() external returns (OriginEmitter origin) {
        if (
            block.chainid != EtherPassNetworks.BASE_SEPOLIA_CHAIN_ID
                && block.chainid != EtherPassNetworks.LOCAL_ANVIL_CHAIN_ID
        ) {
            revert UnexpectedChain(block.chainid);
        }
        vm.startBroadcast();
        origin = new OriginEmitter();
        vm.stopBroadcast();
        console2.log("OriginEmitter", address(origin));
    }

    function deployReactive() external returns (FeasibilityReactive reactive) {
        if (
            block.chainid != EtherPassNetworks.REACTIVE_LASNA_CHAIN_ID
                && block.chainid != EtherPassNetworks.LOCAL_ANVIL_CHAIN_ID
        ) {
            revert UnexpectedChain(block.chainid);
        }
        address origin = vm.envAddress("ETHERPASS_POC_ORIGIN");
        bytes32 topic = keccak256("MembershipUpdated(address,uint256,uint256,bool,uint256)");
        vm.startBroadcast();
        reactive = new FeasibilityReactive(EtherPassNetworks.BASE_SEPOLIA_CHAIN_ID, origin, uint256(topic));
        vm.stopBroadcast();
        console2.log("FeasibilityReactive", address(reactive));
        console2.log("Subscribe in the constructor. Fund the reactive contract with lREACT before events.");
    }

    function deployReceiver() external returns (FeasibilityReceiver receiver) {
        if (
            block.chainid != EtherPassNetworks.ETHEREUM_SEPOLIA_CHAIN_ID
                && block.chainid != EtherPassNetworks.LOCAL_ANVIL_CHAIN_ID
        ) {
            revert UnexpectedChain(block.chainid);
        }
        address proxy = block.chainid == EtherPassNetworks.ETHEREUM_SEPOLIA_CHAIN_ID
            ? EtherPassNetworks.ETHEREUM_SEPOLIA_CALLBACK_PROXY
            : vm.envAddress("LOCAL_CALLBACK_PROXY");
        address reactive = vm.envAddress("ETHERPASS_POC_REACTIVE");
        vm.startBroadcast();
        receiver = new FeasibilityReceiver(proxy, reactive);
        vm.stopBroadcast();
        console2.log("FeasibilityReceiver", address(receiver));
        console2.log("Fund this contract with destination ETH so the proxy can collect callback debt.");
    }
}
