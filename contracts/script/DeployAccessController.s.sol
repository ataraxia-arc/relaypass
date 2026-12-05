// SPDX-License-Identifier: MIT
pragma solidity 0.8.29;

import {Script, console2} from "forge-std/Script.sol";
import {AccessController} from "../src/AccessController.sol";
import {EtherPassIds} from "../src/libraries/EtherPassIds.sol";
import {EtherPassNetworks} from "../src/libraries/EtherPassNetworks.sol";

/// @notice Deploy AccessController. Do not pass a dummy coordinator on Ethereum Sepolia.
/// @dev Callback sender is immutable. A wrong address means redeploying this contract.
contract DeployAccessController is Script {
    error UnexpectedChain(uint256 chainId);
    error RefusingOfficialProxyOnLocalChain();
    error UnexpectedCallbackProxy(address actual);

    function run() external returns (AccessController controller) {
        uint256 chainId = block.chainid;
        if (chainId != EtherPassNetworks.ETHEREUM_SEPOLIA_CHAIN_ID && chainId != EtherPassNetworks.LOCAL_ANVIL_CHAIN_ID)
        {
            revert UnexpectedChain(chainId);
        }

        address proxy = _proxy();
        address coordinator = vm.envAddress("ETHERPASS_COORDINATOR_ADDRESS");
        address registry = vm.envAddress("ETHERPASS_REGISTRY_ADDRESS");
        if (proxy == address(0) || coordinator == address(0) || registry == address(0)) revert("zero address");

        address existing = vm.envOr("ETHERPASS_ACCESS_CONTROLLER_ADDRESS", address(0));
        if (existing != address(0) && existing.code.length > 0) {
            controller = AccessController(payable(existing));
            if (controller._CALLBACK_SENDER() != coordinator || controller.originRegistry() != registry) {
                revert("existing controller mismatch");
            }
            console2.log("reusing AccessController", existing);
            return controller;
        }

        vm.startBroadcast();
        controller = new AccessController(
            proxy,
            coordinator,
            EtherPassNetworks.BASE_SEPOLIA_CHAIN_ID,
            registry,
            EtherPassIds.FOUNDERS_PASS_ID,
            EtherPassIds.PREMIUM_GENERATION
        );
        vm.stopBroadcast();

        console2.log("AccessController", address(controller));
        console2.log("callbackProxy", proxy);
        console2.log("coordinator", coordinator);
        console2.log("registry", registry);
    }

    function _proxy() internal view returns (address proxy) {
        if (block.chainid == EtherPassNetworks.ETHEREUM_SEPOLIA_CHAIN_ID) {
            proxy = vm.envOr("ETHEREUM_SEPOLIA_CALLBACK_PROXY", EtherPassNetworks.ETHEREUM_SEPOLIA_CALLBACK_PROXY);
            if (proxy != EtherPassNetworks.ETHEREUM_SEPOLIA_CALLBACK_PROXY) revert UnexpectedCallbackProxy(proxy);
            return proxy;
        }
        proxy = vm.envAddress("LOCAL_CALLBACK_PROXY");
        if (proxy == EtherPassNetworks.ETHEREUM_SEPOLIA_CALLBACK_PROXY) revert RefusingOfficialProxyOnLocalChain();
    }
}
