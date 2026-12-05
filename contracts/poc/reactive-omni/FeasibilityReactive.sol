// SPDX-License-Identifier: MIT
pragma solidity 0.8.29;

import {IReactive} from "@reactive/src/interfaces/IReactive.sol";
import {ISystemContract} from "@reactive/src/interfaces/ISystemContract.sol";
import {AbstractReactive} from "@reactive/src/base/AbstractReactive.sol";

/// @title Disposable Reactive Omni subscriber.
/// @notice Local feasibility only. Phase 3 replaces this with EtherPassCoordinator.
///         This contract does not deduplicate, does not map multiple passes, and is not production infrastructure.
contract FeasibilityReactive is AbstractReactive {
    uint256 public immutable originChainId;
    address public immutable originContract;
    uint256 public immutable topic0;

    address public owner;
    uint256 public destinationChainId;
    address public destination;
    uint64 public callbackGasLimit;
    bool public destinationConfigured;

    error UnexpectedLog();
    error DestinationNotConfigured();
    error Unauthorized(address caller);
    error ZeroAddress();

    event DestinationConfigured(uint256 chainId, address destination, uint64 gasLimit);

    /// @dev Subscribes during construction. The system contract must already be reachable at 0x8888…8888.
    constructor(uint256 originChainId_, address originContract_, uint256 topic0_) {
        if (originChainId_ == 0 || originContract_ == address(0) || topic0_ == 0) revert UnexpectedLog();
        originChainId = originChainId_;
        originContract = originContract_;
        topic0 = topic0_;
        owner = msg.sender;

        SYSTEM.subscribe(originChainId_, originContract_, topic0_, REACTIVE_IGNORE, REACTIVE_IGNORE, REACTIVE_IGNORE);
    }

    /// @notice Narrow configuration used before meaningful origin events should be emitted.
    function configureDestination(uint256 chainId_, address destination_, uint64 gasLimit_) external {
        if (msg.sender != owner) revert Unauthorized(msg.sender);
        if (chainId_ == 0 || destination_ == address(0) || gasLimit_ == 0) revert ZeroAddress();
        destinationChainId = chainId_;
        destination = destination_;
        callbackGasLimit = gasLimit_;
        destinationConfigured = true;
        emit DestinationConfigured(chainId_, destination_, gasLimit_);
    }

    /// @inheritdoc IReactive
    function react(LogRecord calldata log_) external override onlySystem {
        if (log_.chainId != originChainId || log_.contractAddress != originContract || log_.topic0 != topic0) {
            revert UnexpectedLog();
        }
        // MembershipUpdated has two indexed fields, so the log opcode is LOG3.
        if (log_.opCode != 3) revert UnexpectedLog();
        if (!destinationConfigured || destination == address(0)) revert DestinationNotConfigured();

        (uint256 expiresAt, bool active, uint256 version) = abi.decode(log_.data, (uint256, bool, uint256));
        address member = address(uint160(log_.topic1));
        expiresAt;
        active;

        // First argument is a placeholder. The destination callback proxy overwrites it with this contract.
        bytes memory payload = abi.encodeWithSignature(
            "applySignal(address,address,uint256)", address(0), member, version
        );

        SYSTEM.requestCallbackV_1_0(
            ISystemContract.CallbackConfiguration_V_1_0({
                chainId: destinationChainId, recipient: destination, gasLimit: callbackGasLimit, payload: payload
            })
        );
    }
}
