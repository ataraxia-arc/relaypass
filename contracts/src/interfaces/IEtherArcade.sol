// SPDX-License-Identifier: MIT
pragma solidity 0.8.29;

/// @title Destination application that spends an EtherPass entitlement.
/// @notice Energy crystals are internal demo resources. They are not a token and have no redemption value.
interface IEtherArcade {
    event ResourcesGenerated(address indexed member, uint256 amount, bool premium);

    error ZeroAddress();
    error InvalidConfig();
    error PremiumAccessRequired(address member);

    function accessController() external view returns (address);
    function foundersPassId() external view returns (uint256);
    function PREMIUM_GENERATION() external view returns (bytes32);
    function STANDARD_AMOUNT() external view returns (uint256);
    function PREMIUM_AMOUNT() external view returns (uint256);

    /// @notice Credit 10 crystals. Does not check membership.
    function generateStandard() external;

    /// @notice Credit 50 crystals only when AccessController.hasAccess returns true for msg.sender.
    function generatePremium() external;

    function getResourceBalance(address member) external view returns (uint256);
}
