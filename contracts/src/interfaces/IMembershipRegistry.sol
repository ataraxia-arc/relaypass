// SPDX-License-Identifier: MIT
pragma solidity 0.8.29;

/// @title Authoritative origin membership registry.
/// @notice Membership ownership lives here. Destination access is a separate contract.
interface IMembershipRegistry {
    /// @notice Product configuration. `issuer`, `duration`, and `permissionId` are immutable after creation.
    ///         `priceWei` and `saleEnabled` may be updated by the issuer.
    /// @dev `exists == false` is the zero record. A missing pass is not reverted on read.
    struct PassConfig {
        address issuer;
        uint256 priceWei;
        uint256 duration;
        bytes32 permissionId;
        bool exists;
        bool saleEnabled;
    }

    /// @notice One member's record for one pass.
    /// @dev `version == 0` means the membership was never created. Versions start at 1 and only increase.
    ///      `active == false` with `version > 0` means explicit revocation, not expiration.
    ///      Expiration is `active && block.timestamp < expiresAt`.
    struct Membership {
        uint256 purchasedAt;
        uint256 expiresAt;
        uint256 version;
        bool active;
    }

    /// @notice Full authoritative snapshot. Not an incremental instruction.
    /// @dev topic0 = keccak256("MembershipUpdated(address,uint256,uint256,bool,uint256)")
    ///      topic1 = member, topic2 = passId
    ///      data = abi.encode(expiresAt, active, version)
    event MembershipUpdated(
        address indexed member, uint256 indexed passId, uint256 expiresAt, bool active, uint256 version
    );

    /// @notice A recovery emission. The membership version is unchanged.
    event MembershipResynced(address indexed member, uint256 indexed passId, uint256 version, address indexed caller);

    event PassConfigured(
        uint256 indexed passId,
        address indexed issuer,
        uint256 priceWei,
        uint256 duration,
        bytes32 indexed permissionId,
        bool saleEnabled
    );

    event PriceUpdated(uint256 indexed passId, uint256 priceWei);
    event SaleUpdated(uint256 indexed passId, bool enabled);
    event ProceedsWithdrawn(address indexed issuer, uint256 amount);

    error ZeroAddress();
    error InvalidConfig();
    error PassNotFound(uint256 passId);
    error PassExists(uint256 passId);
    error SaleDisabled(uint256 passId);
    error IncorrectPayment(uint256 expected, uint256 actual);
    error DuplicateActiveMembership(address member, uint256 passId);
    error RenewalRequired(address member, uint256 passId);
    error MembershipNotFound(address member, uint256 passId);
    error MembershipRevoked(address member, uint256 passId);
    error AlreadyRevoked(address member, uint256 passId);
    error Unauthorized(address caller);
    error InsufficientProceeds(uint256 available, uint256 requested);
    error ResyncCooldown(uint256 readyAt);
    error DirectPaymentRejected();
    error TransferFailed();
    error ZeroAmount();

    function registrar() external view returns (address);
    function RESYNC_COOLDOWN() external view returns (uint256);

    /// @notice Buy a new membership, or repurchase after explicit revocation.
    /// @dev Rejects an already-active membership and an expired membership (use renewPass).
    ///      Requires msg.value == price. The member is msg.sender. There is no gifting.
    function purchasePass(uint256 passId) external payable;

    /// @notice Extend a non-revoked membership the caller already holds.
    /// @dev Active: new expiry = old expiry + duration.
    ///      Expired: new expiry = block.timestamp + duration.
    ///      Revoked memberships must be repurchased. Disabling sales does not block renewal.
    function renewPass(uint256 passId) external payable;

    /// @notice Issuer-only revocation. Preserves expiration and increases version. Does not delete the record.
    function revokePass(address member, uint256 passId) external;

    /// @notice Re-emit the current snapshot without changing it. Member or issuer. Cooldown applies.
    function resyncMembership(address member, uint256 passId) external;

    function getPass(uint256 passId) external view returns (PassConfig memory);
    function getMembership(address member, uint256 passId) external view returns (Membership memory);

    /// @notice True only when the record exists, is not revoked, and `block.timestamp < expiresAt`.
    function isMembershipActive(address member, uint256 passId) external view returns (bool);

    function proceedsOf(address issuer) external view returns (uint256);

    /// @notice Pull issuer proceeds. Accounting updates before the transfer.
    function withdraw(uint256 amount) external;

    /// @notice Registrar-only. Cannot overwrite an existing pass or change Founders identity.
    function createPass(
        uint256 passId,
        address issuer,
        uint256 priceWei,
        uint256 duration,
        bytes32 permissionId,
        bool saleEnabled
    )
        external;

    function setPrice(uint256 passId, uint256 priceWei) external;
    function setSaleEnabled(uint256 passId, bool enabled) external;
}
