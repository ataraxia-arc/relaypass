// SPDX-License-Identifier: MIT
pragma solidity 0.8.29;

/// @title Disposable origin emitter for the Reactive Omni feasibility check.
/// @notice Not a membership registry. It only emits the canonical snapshot topic so a reactive contract can subscribe.
contract OriginEmitter {
    event MembershipUpdated(
        address indexed member, uint256 indexed passId, uint256 expiresAt, bool active, uint256 version
    );

    function emitUpdate(address member, uint256 passId, uint256 expiresAt, bool active, uint256 version) external {
        emit MembershipUpdated(member, passId, expiresAt, active, version);
    }
}
