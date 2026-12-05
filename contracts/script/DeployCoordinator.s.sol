// SPDX-License-Identifier: MIT
pragma solidity 0.8.29;

import {Script, console2} from "forge-std/Script.sol";
import {EtherPassCoordinator} from "../src/EtherPassCoordinator.sol";
import {EtherPassNetworks} from "../src/libraries/EtherPassNetworks.sol";

/// @notice Deploy EtherPassCoordinator on Reactive Lasna, or simulate on Anvil.
/// @dev Does not subscribe and does not broadcast unless Forge is invoked with `--broadcast`.
contract DeployCoordinator is Script {
    error UnexpectedChain(uint256 chainId);
    error ExistingCoordinatorMismatch(address existing);

    function run() external returns (EtherPassCoordinator coordinator) {
        uint256 chainId = block.chainid;
        if (chainId != EtherPassNetworks.REACTIVE_LASNA_CHAIN_ID && chainId != EtherPassNetworks.LOCAL_ANVIL_CHAIN_ID) {
            revert UnexpectedChain(chainId);
        }

        address registry = vm.envAddress("ETHERPASS_REGISTRY_ADDRESS");
        address operator = vm.envOr("ETHERPASS_OPERATOR_ADDRESS", msg.sender);
        if (registry == address(0) || operator == address(0)) revert("invalid coordinator config");

        address existing = vm.envOr("ETHERPASS_COORDINATOR_ADDRESS", address(0));
        if (existing != address(0) && existing.code.length > 0) {
            coordinator = EtherPassCoordinator(payable(existing));
            if (coordinator.originRegistry() != registry || coordinator.operator() != operator) {
                revert ExistingCoordinatorMismatch(existing);
            }
            console2.log("reusing EtherPassCoordinator", existing);
            return coordinator;
        }

        vm.startBroadcast();
        coordinator = new EtherPassCoordinator(registry, operator);
        vm.stopBroadcast();

        console2.log("EtherPassCoordinator", address(coordinator));
        console2.log("originRegistry", registry);
        console2.log("operator", operator);
        console2.log("topic0", coordinator.membershipUpdatedTopic());
    }
}
