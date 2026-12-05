// SPDX-License-Identifier: MIT
pragma solidity 0.8.29;

/// @title Destination entitlement store. It does not sell memberships and does not read the origin chain.
interface IAccessController {
    /// @dev `version == 0` means no snapshot has been applied.
    struct Entitlement {
        uint256 expiresAt;
        uint256 version;
        bool active;
    }

    event EntitlementUpdated(
        address indexed member,
        uint256 indexed passId,
        bytes32 indexed permissionId,
        uint256 expiresAt,
        bool active,
        uint256 version
    );

    /// @notice Authenticated delivery that did not change storage.
    /// @dev reason 1 = stale, 2 = identical duplicate, 3 = conflicting same version.
    event UpdateIgnored(
        address indexed member, uint256 indexed passId, bytes32 indexed permissionId, uint256 version, uint8 reason
    );

    error ZeroAddress();
    error InvalidConfig();
    error UnsupportedPass(uint256 passId);
    error UnsupportedPermission(bytes32 permissionId);
    error InvalidVersion();

    function originChainId() external view returns (uint256);
    function originRegistry() external view returns (address);
    function supportedPassId() external view returns (uint256);
    function supportedPermissionId() external view returns (bytes32);

    /// @notice Apply an authoritative snapshot delivered by the Omni callback proxy.
    /// @dev The first argument is the reactive contract identity injected by the proxy.
    ///      Both `onlyServiceProvider` and `onlyCallbackSender` are required.
    ///      Newer versions replace the snapshot. Equal identical versions are a no-op.
    ///      Equal conflicting versions are ignored. Older versions are ignored.
    ///      An already-expired snapshot is still stored so its version can win, but it does not grant access.
    function applyMembershipUpdate(
        address reactiveSender,
        address member,
        uint256 passId,
        bytes32 permissionId,
        uint256 expiresAt,
        bool active,
        uint256 version
    )
        external;

    /// @notice True only for the supported permission when the stored snapshot is active and unexpired.
    /// @dev Unsupported ids return false. They do not revert, so callers can use this in a require path.
    function hasAccess(address member, uint256 passId, bytes32 permissionId) external view returns (bool);

    function getEntitlement(
        address member,
        uint256 passId,
        bytes32 permissionId
    )
        external
        view
        returns (Entitlement memory);

    /// @notice Settle callback-proxy debt from this contract's native balance using the inherited payer.
    function coverDebt() external;

    function callbackDebt() external view returns (uint256);
    function callbackReserve() external view returns (uint256);
}
