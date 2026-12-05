// SPDX-License-Identifier: MIT
pragma solidity 0.8.29;

import {IPayable} from "@reactive/src/interfaces/IPayable.sol";
import {AbstractCallback} from "@reactive/src/base/AbstractCallback.sol";
import {IAccessController} from "./interfaces/IAccessController.sol";
import {EtherPassIds} from "./libraries/EtherPassIds.sol";

/// @title AccessController
/// @notice Destination entitlement contract. Deploy on Ethereum Sepolia.
/// @dev Trusts only the configured callback proxy and one reactive sender.
///      It does not read Base Sepolia. Before a snapshot arrives, access stays closed.
///      `callbackSender` is immutable in AbstractCallback. A wrong sender requires redeployment.
contract AccessController is IAccessController, AbstractCallback {
    /// @inheritdoc IAccessController
    uint256 public immutable originChainId;

    /// @inheritdoc IAccessController
    address public immutable originRegistry;

    /// @inheritdoc IAccessController
    uint256 public immutable supportedPassId;

    /// @inheritdoc IAccessController
    bytes32 public immutable supportedPermissionId;

    mapping(address member => mapping(uint256 passId => mapping(bytes32 permissionId => Entitlement entitlement)))
        private _entitlements;

    /// @param callbackProxy_ Official destination callback proxy. Local tests may pass an isolated mock.
    /// @param reactiveSender_ Authorized coordinator. Immutable.
    /// @param originChainId_ Documented trusted origin. Enforced by coordinator configuration, not by reading origin state.
    /// @param originRegistry_ Authoritative MembershipRegistry this controller mirrors.
    /// @param passId_ The only pass id this deployment will accept.
    /// @param permissionId_ The only permission id this deployment will accept.
    constructor(
        address callbackProxy_,
        address reactiveSender_,
        uint256 originChainId_,
        address originRegistry_,
        uint256 passId_,
        bytes32 permissionId_
    )
        AbstractCallback(IPayable(payable(callbackProxy_)), reactiveSender_)
    {
        if (callbackProxy_ == address(0) || reactiveSender_ == address(0) || originRegistry_ == address(0)) {
            revert ZeroAddress();
        }
        if (originChainId_ == 0 || passId_ == 0 || permissionId_ == bytes32(0)) revert InvalidConfig();
        originChainId = originChainId_;
        originRegistry = originRegistry_;
        supportedPassId = passId_;
        supportedPermissionId = permissionId_;
    }

    /// @inheritdoc IAccessController
    function applyMembershipUpdate(
        address reactiveSender,
        address member,
        uint256 passId,
        bytes32 permissionId,
        uint256 expiresAt,
        bool active,
        uint256 version
    )
        external
        onlyServiceProvider
        onlyCallbackSender(reactiveSender)
    {
        if (member == address(0)) revert ZeroAddress();
        if (passId != supportedPassId) revert UnsupportedPass(passId);
        if (permissionId != supportedPermissionId) revert UnsupportedPermission(permissionId);
        if (version == 0) revert InvalidVersion();

        Entitlement storage current = _entitlements[member][passId][permissionId];
        if (current.version > version) {
            emit UpdateIgnored(member, passId, permissionId, version, EtherPassIds.IGNORE_STALE);
            return;
        }
        if (current.version == version) {
            if (current.expiresAt == expiresAt && current.active == active) {
                emit UpdateIgnored(member, passId, permissionId, version, EtherPassIds.IGNORE_DUPLICATE);
            } else {
                emit UpdateIgnored(member, passId, permissionId, version, EtherPassIds.IGNORE_CONFLICT);
            }
            return;
        }

        current.expiresAt = expiresAt;
        current.active = active;
        current.version = version;
        emit EntitlementUpdated(member, passId, permissionId, expiresAt, active, version);
    }

    /// @inheritdoc IAccessController
    function hasAccess(address member, uint256 passId, bytes32 permissionId) external view returns (bool) {
        if (passId != supportedPassId || permissionId != supportedPermissionId) return false;
        Entitlement storage entitlement = _entitlements[member][passId][permissionId];
        return entitlement.version > 0 && entitlement.active && block.timestamp < entitlement.expiresAt;
    }

    /// @inheritdoc IAccessController
    function getEntitlement(
        address member,
        uint256 passId,
        bytes32 permissionId
    )
        external
        view
        returns (Entitlement memory)
    {
        return _entitlements[member][passId][permissionId];
    }

    /// @inheritdoc IAccessController
    function coverDebt() external {
        _coverDebt();
    }

    /// @inheritdoc IAccessController
    function callbackDebt() external view returns (uint256) {
        return _SERVICE_PROVIDER.debt(address(this));
    }

    /// @inheritdoc IAccessController
    function callbackReserve() external view returns (uint256) {
        return address(this).balance;
    }
}
