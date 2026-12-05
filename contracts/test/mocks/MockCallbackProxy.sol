// SPDX-License-Identifier: MIT
pragma solidity 0.8.29;

import {IPayable} from "@reactive/src/interfaces/IPayable.sol";

/// @title Isolated callback-proxy stand-in. Never use this address in a public testnet deployment.
contract MockCallbackProxy is IPayable {
    mapping(address account => uint256 amount) private _debt;

    event Paid(address indexed from, uint256 amount);

    function debt(address account) external view returns (uint256) {
        return _debt[account];
    }

    function setDebt(address account, uint256 amount) external {
        _debt[account] = amount;
    }

    receive() external payable {
        emit Paid(msg.sender, msg.value);
    }
}
