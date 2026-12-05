// SPDX-License-Identifier: MIT
pragma solidity 0.8.29;

import {Script, console2} from "forge-std/Script.sol";
import {MembershipRegistry} from "../src/MembershipRegistry.sol";
import {EtherPassIds} from "../src/libraries/EtherPassIds.sol";
import {EtherPassNetworks} from "../src/libraries/EtherPassNetworks.sol";

/// @notice Deploy MembershipRegistry. Simulation is the default. Pass `--broadcast` only for a funded testnet signer.
/// @dev Accepts Base Sepolia (84532) or local Anvil (31337). Refuses every other chain, including mainnet.
contract DeployRegistry is Script {
    error UnexpectedChain(uint256 chainId);

    function run() external returns (MembershipRegistry registry) {
        uint256 chainId = block.chainid;
        if (chainId != EtherPassNetworks.BASE_SEPOLIA_CHAIN_ID && chainId != EtherPassNetworks.LOCAL_ANVIL_CHAIN_ID) {
            revert UnexpectedChain(chainId);
        }

        address issuer = _issuer();
        address registrar = _registrar(issuer);
        uint256 price = vm.envOr("FOUNDERS_PRICE_WEI", EtherPassIds.FOUNDERS_PRICE_WEI);
        uint256 duration = vm.envOr("FOUNDERS_DURATION_SECONDS", EtherPassIds.FOUNDERS_DURATION);
        if (issuer == address(0) || registrar == address(0) || price == 0 || duration == 0) {
            revert("invalid registry config");
        }

        address existing = vm.envOr("ETHERPASS_REGISTRY_ADDRESS", address(0));
        if (existing != address(0) && existing.code.length > 0) {
            registry = MembershipRegistry(payable(existing));
            if (registry.getPass(EtherPassIds.FOUNDERS_PASS_ID).issuer != issuer) revert("existing registry mismatch");
            console2.log("reusing MembershipRegistry", existing);
            return registry;
        }

        vm.startBroadcast();
        registry = new MembershipRegistry(issuer, registrar, price, duration);
        vm.stopBroadcast();

        console2.log("MembershipRegistry", address(registry));
        console2.log("chainId", chainId);
        console2.log("issuer", issuer);
        console2.log("priceWei", price);
    }

    function _issuer() internal view returns (address) {
        if (block.chainid == EtherPassNetworks.LOCAL_ANVIL_CHAIN_ID) {
            return vm.envOr("ETHERPASS_ISSUER_ADDRESS", address(0xBEEF));
        }
        return vm.envAddress("ETHERPASS_ISSUER_ADDRESS");
    }

    function _registrar(address issuer) internal view returns (address) {
        if (block.chainid == EtherPassNetworks.LOCAL_ANVIL_CHAIN_ID) {
            return vm.envOr("ETHERPASS_REGISTRAR_ADDRESS", issuer);
        }
        return vm.envOr("ETHERPASS_REGISTRAR_ADDRESS", issuer);
    }
}
