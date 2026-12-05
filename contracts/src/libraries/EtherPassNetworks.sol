// SPDX-License-Identifier: MIT
pragma solidity 0.8.29;

/// @title Testnet constants revalidated against Reactive Omni docs during Phase 2.
/// @notice These are configuration constants, not proof that a deployment exists.
/// @dev Revalidated 2026-12-05 against https://dev.reactive.network/origins-and-destinations
///      and reactive-lib-omni commit 3ade0dcf1d27e67e5783ef807e73a1b9e0c0cce8.
library EtherPassNetworks {
    uint256 internal constant BASE_SEPOLIA_CHAIN_ID = 84_532;
    uint256 internal constant ETHEREUM_SEPOLIA_CHAIN_ID = 11_155_111;
    uint256 internal constant REACTIVE_LASNA_CHAIN_ID = 5_318_007;
    uint256 internal constant LOCAL_ANVIL_CHAIN_ID = 31_337;

    /// @notice Reactive Lasna system contract. Also the documented Lasna callback proxy.
    address internal constant SYSTEM = 0x8888888888888888888888888888888888888888;

    /// @notice Ethereum Sepolia callback proxy. Do not substitute an EOA.
    address internal constant ETHEREUM_SEPOLIA_CALLBACK_PROXY = 0xAa14d9Cd0f788Ca23d11805986C1d8bd035D23b4;

    /// @notice Base Sepolia callback proxy. Origin registry does not use it in Phase 2.
    address internal constant BASE_SEPOLIA_CALLBACK_PROXY = 0x476F44b11F5C942c58f4c8E3d0300E5710743585;
}
