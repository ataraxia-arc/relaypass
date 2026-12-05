// SPDX-License-Identifier: MIT
pragma solidity 0.8.29;

import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {IMembershipRegistry} from "./interfaces/IMembershipRegistry.sol";
import {EtherPassIds} from "./libraries/EtherPassIds.sol";

/// @title MembershipRegistry
/// @notice Authoritative EtherPass membership products and ownership. Deploy on Base Sepolia.
/// @dev Payments accrue to the pass issuer and are withdrawn by pull. Destination access is not granted here.
contract MembershipRegistry is IMembershipRegistry, ReentrancyGuard {
    /// @inheritdoc IMembershipRegistry
    address public immutable registrar;

    /// @inheritdoc IMembershipRegistry
    uint256 public constant RESYNC_COOLDOWN = EtherPassIds.RESYNC_COOLDOWN;

    mapping(uint256 passId => PassConfig config) private _passes;
    mapping(address member => mapping(uint256 passId => Membership membership)) private _memberships;
    mapping(address issuer => uint256 proceeds) private _proceeds;
    mapping(address member => mapping(uint256 passId => uint256 lastAt)) private _lastResyncAt;

    /// @param issuer_ Issuer and treasury for the Founders pass.
    /// @param registrar_ Address allowed to create additional passes. Cannot revoke memberships.
    /// @param foundersPriceWei_ Exact native price for Founders. Use 0.001 ether unless a faucet requires less.
    /// @param foundersDuration_ Founders duration in seconds. The product default is 30 days.
    constructor(address issuer_, address registrar_, uint256 foundersPriceWei_, uint256 foundersDuration_) {
        if (issuer_ == address(0) || registrar_ == address(0)) revert ZeroAddress();
        if (foundersPriceWei_ == 0 || foundersDuration_ == 0) revert InvalidConfig();
        registrar = registrar_;
        _create(
            EtherPassIds.FOUNDERS_PASS_ID,
            issuer_,
            foundersPriceWei_,
            foundersDuration_,
            EtherPassIds.PREMIUM_GENERATION,
            true
        );
    }

    /// @dev Plain transfers are rejected so they cannot be mistaken for a purchase.
    ///      Forced ether (for example via selfdestruct history) can still increase the balance.
    ///      Withdrawals only spend explicitly accounted proceeds, so forced ether stays stuck.
    receive() external payable {
        revert DirectPaymentRejected();
    }

    /// @inheritdoc IMembershipRegistry
    function purchasePass(uint256 passId) external payable nonReentrant {
        PassConfig memory pass = _requirePurchasable(passId);
        Membership storage membership = _memberships[msg.sender][passId];
        if (membership.version != 0) {
            if (!membership.active) {
                // Explicitly revoked. A new paid purchase mints the next version.
            } else if (block.timestamp < membership.expiresAt) {
                revert DuplicateActiveMembership(msg.sender, passId);
            } else {
                revert RenewalRequired(msg.sender, passId);
            }
        }

        _collect(pass.issuer, pass.priceWei);
        uint256 version = membership.version + 1;
        membership.purchasedAt = block.timestamp;
        membership.expiresAt = block.timestamp + pass.duration;
        membership.version = version;
        membership.active = true;
        emit MembershipUpdated(msg.sender, passId, membership.expiresAt, true, version);
    }

    /// @inheritdoc IMembershipRegistry
    function renewPass(uint256 passId) external payable nonReentrant {
        PassConfig memory pass = _passes[passId];
        if (!pass.exists) revert PassNotFound(passId);
        Membership storage membership = _memberships[msg.sender][passId];
        if (membership.version == 0) revert MembershipNotFound(msg.sender, passId);
        if (!membership.active) revert MembershipRevoked(msg.sender, passId);

        _collect(pass.issuer, pass.priceWei);
        uint256 start = membership.expiresAt > block.timestamp ? membership.expiresAt : block.timestamp;
        membership.expiresAt = start + pass.duration;
        membership.version += 1;
        emit MembershipUpdated(msg.sender, passId, membership.expiresAt, true, membership.version);
    }

    /// @inheritdoc IMembershipRegistry
    function revokePass(address member, uint256 passId) external {
        PassConfig memory pass = _passes[passId];
        if (!pass.exists) revert PassNotFound(passId);
        if (msg.sender != pass.issuer) revert Unauthorized(msg.sender);
        Membership storage membership = _memberships[member][passId];
        if (membership.version == 0) revert MembershipNotFound(member, passId);
        if (!membership.active) revert AlreadyRevoked(member, passId);

        membership.active = false;
        membership.version += 1;
        emit MembershipUpdated(member, passId, membership.expiresAt, false, membership.version);
    }

    /// @inheritdoc IMembershipRegistry
    function resyncMembership(address member, uint256 passId) external {
        PassConfig memory pass = _passes[passId];
        if (!pass.exists) revert PassNotFound(passId);
        if (msg.sender != member && msg.sender != pass.issuer) revert Unauthorized(msg.sender);
        Membership memory membership = _memberships[member][passId];
        if (membership.version == 0) revert MembershipNotFound(member, passId);

        uint256 last = _lastResyncAt[member][passId];
        if (last != 0 && block.timestamp < last + RESYNC_COOLDOWN) {
            revert ResyncCooldown(last + RESYNC_COOLDOWN);
        }
        _lastResyncAt[member][passId] = block.timestamp;

        emit MembershipUpdated(member, passId, membership.expiresAt, membership.active, membership.version);
        emit MembershipResynced(member, passId, membership.version, msg.sender);
    }

    /// @inheritdoc IMembershipRegistry
    function getPass(uint256 passId) external view returns (PassConfig memory) {
        return _passes[passId];
    }

    /// @inheritdoc IMembershipRegistry
    function getMembership(address member, uint256 passId) external view returns (Membership memory) {
        return _memberships[member][passId];
    }

    /// @inheritdoc IMembershipRegistry
    function isMembershipActive(address member, uint256 passId) external view returns (bool) {
        Membership memory membership = _memberships[member][passId];
        return membership.version > 0 && membership.active && block.timestamp < membership.expiresAt;
    }

    /// @inheritdoc IMembershipRegistry
    function proceedsOf(address issuer) external view returns (uint256) {
        return _proceeds[issuer];
    }

    /// @inheritdoc IMembershipRegistry
    function withdraw(uint256 amount) external nonReentrant {
        if (amount == 0) revert ZeroAmount();
        uint256 available = _proceeds[msg.sender];
        if (amount > available) revert InsufficientProceeds(available, amount);
        _proceeds[msg.sender] = available - amount;
        (bool ok,) = msg.sender.call{value: amount}("");
        if (!ok) revert TransferFailed();
        emit ProceedsWithdrawn(msg.sender, amount);
    }

    /// @inheritdoc IMembershipRegistry
    function createPass(
        uint256 passId,
        address issuer,
        uint256 priceWei,
        uint256 duration,
        bytes32 permissionId,
        bool saleEnabled
    )
        external
    {
        if (msg.sender != registrar) revert Unauthorized(msg.sender);
        _create(passId, issuer, priceWei, duration, permissionId, saleEnabled);
    }

    /// @inheritdoc IMembershipRegistry
    function setPrice(uint256 passId, uint256 priceWei) external {
        PassConfig storage pass = _passes[passId];
        if (!pass.exists) revert PassNotFound(passId);
        if (msg.sender != pass.issuer) revert Unauthorized(msg.sender);
        if (priceWei == 0) revert InvalidConfig();
        pass.priceWei = priceWei;
        emit PriceUpdated(passId, priceWei);
    }

    /// @inheritdoc IMembershipRegistry
    function setSaleEnabled(uint256 passId, bool enabled) external {
        PassConfig storage pass = _passes[passId];
        if (!pass.exists) revert PassNotFound(passId);
        if (msg.sender != pass.issuer) revert Unauthorized(msg.sender);
        pass.saleEnabled = enabled;
        emit SaleUpdated(passId, enabled);
    }

    function _requirePurchasable(uint256 passId) private view returns (PassConfig memory pass) {
        pass = _passes[passId];
        if (!pass.exists) revert PassNotFound(passId);
        if (!pass.saleEnabled) revert SaleDisabled(passId);
    }

    function _collect(address issuer, uint256 price) private {
        if (msg.value != price) revert IncorrectPayment(price, msg.value);
        _proceeds[issuer] += msg.value;
    }

    function _create(
        uint256 passId,
        address issuer,
        uint256 priceWei,
        uint256 duration,
        bytes32 permissionId,
        bool saleEnabled
    )
        private
    {
        if (passId == 0 || priceWei == 0 || duration == 0 || permissionId == bytes32(0)) revert InvalidConfig();
        if (issuer == address(0)) revert ZeroAddress();
        if (_passes[passId].exists) revert PassExists(passId);
        _passes[passId] = PassConfig({
            issuer: issuer,
            priceWei: priceWei,
            duration: duration,
            permissionId: permissionId,
            exists: true,
            saleEnabled: saleEnabled
        });
        emit PassConfigured(passId, issuer, priceWei, duration, permissionId, saleEnabled);
    }
}
