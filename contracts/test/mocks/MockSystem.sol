// SPDX-License-Identifier: MIT
pragma solidity 0.8.29;

import {ISystemContract} from "@reactive/src/interfaces/ISystemContract.sol";

/// @title System-contract stand-in etched to 0x8888…8888 in local tests only.
contract MockSystem is ISystemContract {
    event Subscribed(
        address indexed caller,
        uint256 chainId,
        address contractAddress,
        uint256 topic0,
        uint256 topic1,
        uint256 topic2,
        uint256 topic3
    );
    event CallbackRequested(uint256 chainId, address recipient, uint64 gasLimit, bytes payload);

    mapping(address account => uint256 amount) public debtOf;

    function debt(address account) external view returns (uint256) {
        return debtOf[account];
    }

    function setDebt(address account, uint256 amount) external {
        debtOf[account] = amount;
    }

    receive() external payable {}

    function subscribe(
        uint256 chainId_,
        address contract_,
        uint256 topic0_,
        uint256 topic1_,
        uint256 topic2_,
        uint256 topic3_
    )
        external
    {
        emit Subscribed(msg.sender, chainId_, contract_, topic0_, topic1_, topic2_, topic3_);
    }

    function unsubscribe(
        uint256 chainId_,
        address contract_,
        uint256 topic0_,
        uint256 topic1_,
        uint256 topic2_,
        uint256 topic3_
    )
        external {}

    function requestCallback(CallbackVersion, bytes memory) external {}

    bool public revertNextCallback;

    error CallbackRequestFailed();

    function setRevertNextCallback(bool value) external {
        revertNextCallback = value;
    }

    function requestCallbackV_1_0(CallbackConfiguration_V_1_0 memory config_) external {
        if (revertNextCallback) {
            revertNextCallback = false;
            revert CallbackRequestFailed();
        }
        emit CallbackRequested(config_.chainId, config_.recipient, config_.gasLimit, config_.payload);
    }
}
