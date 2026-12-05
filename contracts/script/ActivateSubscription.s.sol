// SPDX-License-Identifier: MIT
pragma solidity 0.8.29;

import {Script, console2} from "forge-std/Script.sol";
import {EtherPassCoordinator} from "../src/EtherPassCoordinator.sol";
import {EtherPassNetworks} from "../src/libraries/EtherPassNetworks.sol";

/// @notice Activate or resume the Founders subscription. Run on Reactive Lasna as the operator.
/// @dev `subscriptionIntended` is not network proof. Confirm the subscription with Reactive tooling after broadcast.
///      Does not broadcast unless Forge is invoked with `--broadcast`.
contract ActivateSubscription is Script {
    error UnexpectedChain(uint256 chainId);

    function run() external {
        uint256 chainId = block.chainid;
        if (chainId != EtherPassNetworks.REACTIVE_LASNA_CHAIN_ID && chainId != EtherPassNetworks.LOCAL_ANVIL_CHAIN_ID) {
            revert UnexpectedChain(chainId);
        }

        EtherPassCoordinator coordinator = EtherPassCoordinator(payable(vm.envAddress("ETHERPASS_COORDINATOR_ADDRESS")));
        if (!coordinator.destinationConfigured()) revert("destination is not configured");
        if (EtherPassNetworks.SYSTEM.code.length == 0) revert("system contract has no code on this chain");

        if (coordinator.subscriptionIntended()) {
            console2.log("subscription already intended");
            return;
        }

        vm.startBroadcast();
        if (coordinator.activationCount() == 0) coordinator.activateSubscription();
        else coordinator.resumeSubscription();
        vm.stopBroadcast();

        (uint256 originChain, address registry, uint256 topic0,, uint256 topic2,) = coordinator.subscriptionCriteria();
        console2.log("subscription intended", coordinator.subscriptionIntended());
        console2.log("originChain", originChain);
        console2.log("registry", registry);
        console2.log("topic0", topic0);
        console2.log("topic2 pass", topic2);
    }
}
