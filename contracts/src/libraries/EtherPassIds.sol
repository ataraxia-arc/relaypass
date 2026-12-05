// SPDX-License-Identifier: MIT
pragma solidity 0.8.29;

/// @title Canonical EtherPass identifiers shared by origin, destination, and arcade contracts.
/// @notice Frontend demo ids are strings. Live contracts use these values. See docs/frontend-compatibility.md.
library EtherPassIds {
    /// @notice Live id for the demo product key `etherpass-founders`.
    uint256 internal constant FOUNDERS_PASS_ID = 1;

    /// @notice Premium arcade permission. Do not change this string; it is the namespace.
    bytes32 internal constant PREMIUM_GENERATION = keccak256("ETHER_ARCADE_PREMIUM_GENERATION");

    uint256 internal constant STANDARD_CRYSTALS = 10;
    uint256 internal constant PREMIUM_CRYSTALS = 50;
    uint256 internal constant FOUNDERS_DURATION = 30 days;
    uint256 internal constant FOUNDERS_PRICE_WEI = 0.001 ether;

    /// @notice Minimum gap between resync emissions for one membership.
    uint256 internal constant RESYNC_COOLDOWN = 1 hours;

    /// @dev Reasons carried by AccessController.UpdateIgnored.
    uint8 internal constant IGNORE_STALE = 1;
    uint8 internal constant IGNORE_DUPLICATE = 2;
    uint8 internal constant IGNORE_CONFLICT = 3;
}
