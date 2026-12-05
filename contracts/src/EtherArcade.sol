// SPDX-License-Identifier: MIT
pragma solidity 0.8.29;

import {IAccessController} from "./interfaces/IAccessController.sol";
import {IEtherArcade} from "./interfaces/IEtherArcade.sol";
import {EtherPassIds} from "./libraries/EtherPassIds.sol";

/// @title EtherArcade
/// @notice On-chain resource generation gated by AccessController. Deploy on Ethereum Sepolia.
/// @dev The caller cannot supply a different controller, pass, or permission at execution time.
contract EtherArcade is IEtherArcade {
    /// @inheritdoc IEtherArcade
    address public immutable accessController;

    /// @inheritdoc IEtherArcade
    uint256 public immutable foundersPassId;

    /// @inheritdoc IEtherArcade
    bytes32 public constant PREMIUM_GENERATION = EtherPassIds.PREMIUM_GENERATION;

    /// @inheritdoc IEtherArcade
    uint256 public constant STANDARD_AMOUNT = EtherPassIds.STANDARD_CRYSTALS;

    /// @inheritdoc IEtherArcade
    uint256 public constant PREMIUM_AMOUNT = EtherPassIds.PREMIUM_CRYSTALS;

    mapping(address member => uint256 balance) private _balances;

    /// @param accessController_ Deployed AccessController. Immutable.
    /// @param foundersPassId_ Pass id the premium action asks the controller about.
    constructor(address accessController_, uint256 foundersPassId_) {
        if (accessController_ == address(0)) revert ZeroAddress();
        if (foundersPassId_ == 0) revert InvalidConfig();
        accessController = accessController_;
        foundersPassId = foundersPassId_;
    }

    /// @inheritdoc IEtherArcade
    function generateStandard() external {
        _balances[msg.sender] += STANDARD_AMOUNT;
        emit ResourcesGenerated(msg.sender, STANDARD_AMOUNT, false);
    }

    /// @inheritdoc IEtherArcade
    function generatePremium() external {
        if (!IAccessController(accessController).hasAccess(msg.sender, foundersPassId, PREMIUM_GENERATION)) {
            revert PremiumAccessRequired(msg.sender);
        }
        _balances[msg.sender] += PREMIUM_AMOUNT;
        emit ResourcesGenerated(msg.sender, PREMIUM_AMOUNT, true);
    }

    /// @inheritdoc IEtherArcade
    function getResourceBalance(address member) external view returns (uint256) {
        return _balances[member];
    }
}
