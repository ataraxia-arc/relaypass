// SPDX-License-Identifier: MIT
pragma solidity 0.8.29;

import {MembershipRegistry} from "../../src/MembershipRegistry.sol";

contract ReentrantIssuer {
    MembershipRegistry public registry;
    bool public entered;

    function setRegistry(MembershipRegistry registry_) external {
        registry = registry_;
    }

    receive() external payable {
        if (!entered) {
            entered = true;
            registry.withdraw(1);
        }
    }

    function withdraw(uint256 amount) external {
        registry.withdraw(amount);
    }
}
