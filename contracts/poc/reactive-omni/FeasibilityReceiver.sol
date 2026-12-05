// SPDX-License-Identifier: MIT
pragma solidity 0.8.29;

import {IPayable} from "@reactive/src/interfaces/IPayable.sol";
import {AbstractCallback} from "@reactive/src/base/AbstractCallback.sol";

/// @title Minimal authenticated callback receiver.
/// @notice Proves the proxy-plus-sender check. It is not AccessController and must not be deployed as one.
contract FeasibilityReceiver is AbstractCallback {
    uint256 public lastVersion;
    address public lastMember;
    uint256 public updates;

    event SignalApplied(address indexed reactiveSender, address indexed member, uint256 version);

    error ZeroAddress();

    constructor(address callbackProxy, address reactiveSender)
        AbstractCallback(IPayable(payable(callbackProxy)), reactiveSender)
    {
        if (callbackProxy == address(0) || reactiveSender == address(0)) revert ZeroAddress();
    }

    /// @param reactiveSender Injected by the callback proxy. The placeholder in the payload is overwritten.
    function applySignal(address reactiveSender, address member, uint256 version)
        external
        onlyServiceProvider
        onlyCallbackSender(reactiveSender)
    {
        lastVersion = version;
        lastMember = member;
        updates += 1;
        emit SignalApplied(reactiveSender, member, version);
    }

    function coverDebt() external {
        _coverDebt();
    }
}
