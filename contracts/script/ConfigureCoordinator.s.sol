// SPDX-License-Identifier: MIT
pragma solidity 0.8.29;

import {Script, console2} from "forge-std/Script.sol";
import {EtherPassCoordinator} from "../src/EtherPassCoordinator.sol";
import {EtherPassNetworks} from "../src/libraries/EtherPassNetworks.sol";

/// @notice One-time destination assignment. Run on Reactive Lasna as the coordinator operator.
/// @dev Does not broadcast unless Forge is invoked with `--broadcast`.
contract ConfigureCoordinator is Script {
    error UnexpectedChain(uint256 chainId);

    function run() external {
        uint256 chainId = block.chainid;
        if (chainId != EtherPassNetworks.REACTIVE_LASNA_CHAIN_ID && chainId != EtherPassNetworks.LOCAL_ANVIL_CHAIN_ID) {
            revert UnexpectedChain(chainId);
        }

        EtherPassCoordinator coordinator = EtherPassCoordinator(payable(vm.envAddress("ETHERPASS_COORDINATOR_ADDRESS")));
        address controller = vm.envAddress("ETHERPASS_ACCESS_CONTROLLER_ADDRESS");
        uint64 gasLimit = uint64(vm.envOr("ETHERPASS_CALLBACK_GAS_LIMIT", uint256(1_000_000)));
        if (controller == address(0)) revert("zero access controller");

        if (coordinator.destinationConfigured()) {
            if (coordinator.destinationController() != controller) revert("destination mismatch");
            console2.log("destination already configured", controller);
            return;
        }

        vm.startBroadcast();
        coordinator.configureDestination(controller, gasLimit);
        vm.stopBroadcast();
        console2.log("configured destination", controller);
        console2.log("callbackGasLimit", gasLimit);
    }
}
