// SPDX-License-Identifier: MIT
pragma solidity 0.8.29;

import {Script, console2} from "forge-std/Script.sol";
import {EtherArcade} from "../src/EtherArcade.sol";
import {EtherPassIds} from "../src/libraries/EtherPassIds.sol";
import {EtherPassNetworks} from "../src/libraries/EtherPassNetworks.sol";

/// @notice Deploy EtherArcade against an already deployed AccessController.
contract DeployArcade is Script {
    error UnexpectedChain(uint256 chainId);

    function run() external returns (EtherArcade arcade) {
        uint256 chainId = block.chainid;
        if (chainId != EtherPassNetworks.ETHEREUM_SEPOLIA_CHAIN_ID && chainId != EtherPassNetworks.LOCAL_ANVIL_CHAIN_ID)
        {
            revert UnexpectedChain(chainId);
        }
        address controller = vm.envAddress("ETHERPASS_ACCESS_CONTROLLER_ADDRESS");
        if (controller == address(0)) revert("zero access controller");

        address existing = vm.envOr("ETHERPASS_ARCADE_ADDRESS", address(0));
        if (existing != address(0) && existing.code.length > 0) {
            arcade = EtherArcade(existing);
            if (arcade.accessController() != controller) revert("existing arcade mismatch");
            console2.log("reusing EtherArcade", existing);
            return arcade;
        }

        vm.startBroadcast();
        arcade = new EtherArcade(controller, EtherPassIds.FOUNDERS_PASS_ID);
        vm.stopBroadcast();

        console2.log("EtherArcade", address(arcade));
        console2.log("accessController", controller);
    }
}
