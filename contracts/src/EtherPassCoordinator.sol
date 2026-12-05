// SPDX-License-Identifier: MIT
pragma solidity 0.8.29;

import {IReactive} from "@reactive/src/interfaces/IReactive.sol";
import {ISystemContract} from "@reactive/src/interfaces/ISystemContract.sol";
import {AbstractReactive} from "@reactive/src/base/AbstractReactive.sol";
import {IAccessController} from "./interfaces/IAccessController.sol";
import {EtherPassIds} from "./libraries/EtherPassIds.sol";
import {EtherPassNetworks} from "./libraries/EtherPassNetworks.sol";

/// @title EtherPassCoordinator
/// @notice Reactive Lasna coordinator. Observes Founders `MembershipUpdated` logs from one Base Sepolia registry
///         and requests an authenticated callback to one Ethereum Sepolia AccessController.
/// @dev This contract does not grant access. A callback request is not destination confirmation.
///      `subscriptionIntended` is local operator intent. It is not proof the network subscription is active.
///      Log identity is not chain-reorg protection. The MVP trusts Reactive Omni delivery and finality.
contract EtherPassCoordinator is AbstractReactive {
    /// @notice Documented minimum callback gas. Direct destination gas is lower. This is not a live proxy measurement.
    uint64 public constant MIN_CALLBACK_GAS = 100_000;

    /// @notice Upper bound so an operator cannot request an unbounded callback.
    uint64 public constant MAX_CALLBACK_GAS = 5_000_000;

    /// @notice Initial operational value. Not claimed as measured against the official Sepolia proxy.
    uint64 public constant DEFAULT_CALLBACK_GAS = 1_000_000;

    uint256 public constant ORIGIN_CHAIN_ID = EtherPassNetworks.BASE_SEPOLIA_CHAIN_ID;
    uint256 public constant DESTINATION_CHAIN_ID = EtherPassNetworks.ETHEREUM_SEPOLIA_CHAIN_ID;
    uint256 public constant FOUNDERS_PASS_ID = EtherPassIds.FOUNDERS_PASS_ID;
    bytes32 public constant PREMIUM_GENERATION = EtherPassIds.PREMIUM_GENERATION;

    /// @dev keccak256("MembershipUpdated(address,uint256,uint256,bool,uint256)")
    uint256 public constant MEMBERSHIP_UPDATED_TOPIC =
        0xd8e0bf88cc5afdd5d2cbc088377fa4f250330b0bdcbc7573eeeb9d51c23ee6b4;

    uint8 public constant SKIP_CHAIN = 1;
    uint8 public constant SKIP_REGISTRY = 2;
    uint8 public constant SKIP_TOPIC = 3;
    uint8 public constant SKIP_OPCODE = 4;
    uint8 public constant SKIP_DATA_LENGTH = 5;
    uint8 public constant SKIP_MEMBER = 6;
    uint8 public constant SKIP_PASS = 7;
    uint8 public constant SKIP_BOOLEAN = 8;
    uint8 public constant SKIP_VERSION = 9;
    uint8 public constant SKIP_NOT_OPERATIONAL = 10;
    uint8 public constant SKIP_DUPLICATE = 11;
    uint8 public constant SKIP_STALE_VERSION = 12;
    uint8 public constant SKIP_CONFLICT = 13;

    /// @notice Authoritative Base Sepolia MembershipRegistry. Immutable.
    address public immutable originRegistry;

    /// @notice May set the destination once, change callback gas, and start or stop the subscription.
    ///         Cannot fabricate membership snapshots or redirect the destination after configuration.
    address public immutable operator;

    address public destinationController;
    uint64 public callbackGasLimit;
    bool public destinationConfigured;

    /// @notice Local intent flag. Confirm the live subscription with network tooling before treating it as active.
    bool public subscriptionIntended;

    uint256 public activationCount;

    /// @notice Origin log identity already handled. Not set when the coordinator was not operational.
    mapping(bytes32 logId => bool seen) public processedLog;

    /// @notice Highest version included in a successfully submitted callback request. Not destination-applied state.
    mapping(address member => uint256 version) public highestRequestedVersion;

    /// @notice Body hash of that requested version. A same-version resync must match it.
    mapping(address member => bytes32 bodyHash) public requestedSnapshot;

    error ZeroAddress();
    error Unauthorized(address caller);
    error InvalidGasLimit(uint64 gasLimit);
    error DestinationAlreadyConfigured();
    error DestinationNotConfigured();
    error SubscriptionAlreadyActive();
    error SubscriptionInactive();

    event DestinationConfigured(address indexed controller, uint64 gasLimit);
    event CallbackGasLimitUpdated(uint64 gasLimit);
    event SubscriptionActivated(address indexed originRegistry, uint256 indexed topic0);
    event SubscriptionSuspended(address indexed originRegistry);
    event SubscriptionResumed(address indexed originRegistry);

    /// @notice Emitted only after the system contract accepts the callback request.
    event MembershipCallbackRequested(
        bytes32 indexed originLogId,
        address indexed member,
        uint256 indexed passId,
        uint256 version,
        bool active,
        uint256 expiresAt
    );

    /// @notice An authenticated log was not turned into a callback.
    event LogSkipped(bytes32 indexed originLogId, uint8 reason);

    /// @param originRegistry_ Base Sepolia MembershipRegistry. Cannot be replaced.
    /// @param operator_ Subscription and gas operator. Cannot write destination entitlements.
    constructor(address originRegistry_, address operator_) {
        if (originRegistry_ == address(0) || operator_ == address(0)) revert ZeroAddress();
        originRegistry = originRegistry_;
        operator = operator_;
    }

    /// @notice One-time destination assignment. Does not subscribe.
    /// @dev The coordinator cannot see Ethereum Sepolia bytecode. Deployment scripts must verify the recipient.
    function configureDestination(address controller_, uint64 gasLimit_) external {
        _onlyOperator();
        if (destinationConfigured) revert DestinationAlreadyConfigured();
        if (controller_ == address(0)) revert ZeroAddress();
        _validateGas(gasLimit_);
        destinationController = controller_;
        callbackGasLimit = gasLimit_;
        destinationConfigured = true;
        emit DestinationConfigured(controller_, gasLimit_);
    }

    /// @notice Gas may change after the destination is fixed. The recipient cannot.
    function setCallbackGasLimit(uint64 gasLimit_) external {
        _onlyOperator();
        _validateGas(gasLimit_);
        callbackGasLimit = gasLimit_;
        emit CallbackGasLimitUpdated(gasLimit_);
    }

    /// @notice First subscription. Requires a configured destination. Later restarts use `resumeSubscription`.
    function activateSubscription() external {
        _onlyOperator();
        if (!destinationConfigured) revert DestinationNotConfigured();
        if (subscriptionIntended) revert SubscriptionAlreadyActive();
        if (activationCount != 0) revert SubscriptionAlreadyActive();
        _subscribe();
        subscriptionIntended = true;
        activationCount = 1;
        emit SubscriptionActivated(originRegistry, MEMBERSHIP_UPDATED_TOPIC);
    }

    function suspendSubscription() external {
        _onlyOperator();
        if (!subscriptionIntended) revert SubscriptionInactive();
        _unsubscribe();
        subscriptionIntended = false;
        emit SubscriptionSuspended(originRegistry);
    }

    function resumeSubscription() external {
        _onlyOperator();
        if (!destinationConfigured) revert DestinationNotConfigured();
        if (subscriptionIntended) revert SubscriptionAlreadyActive();
        if (activationCount == 0) revert SubscriptionInactive();
        _subscribe();
        subscriptionIntended = true;
        activationCount += 1;
        emit SubscriptionResumed(originRegistry);
    }

    /// @notice Pay reported system-contract debt from this contract's Lasna balance.
    /// @dev Anyone may call it. It can only pay `_SERVICE_PROVIDER`. It does not choose a recipient.
    ///      The pinned Omni `IPayable` exposes `debt` and `receive`, not `depositTo`.
    function coverReactiveDebt() external {
        _coverDebt();
    }

    function reactiveDebt() external view returns (uint256) {
        return SYSTEM.debt(address(this));
    }

    function reactiveReserve() external view returns (uint256) {
        return address(this).balance;
    }

    /// @notice Official Omni wildcard. Exposed so deployment tooling can print the exact filter value.
    function subscriptionWildcard() external pure returns (uint256) {
        return REACTIVE_IGNORE;
    }

    function membershipUpdatedTopic() external pure returns (uint256) {
        return MEMBERSHIP_UPDATED_TOPIC;
    }

    function originChainId() external pure returns (uint256) {
        return ORIGIN_CHAIN_ID;
    }

    function destinationChainId() external pure returns (uint256) {
        return DESTINATION_CHAIN_ID;
    }

    function premiumGeneration() external pure returns (bytes32) {
        return PREMIUM_GENERATION;
    }

    function isOperational() public view returns (bool) {
        return destinationConfigured && subscriptionIntended && destinationController != address(0);
    }

    /// @notice The exact criteria passed to both `subscribe` and `unsubscribe`.
    function subscriptionCriteria()
        external
        view
        returns (uint256 chainId, address registry, uint256 topic0, uint256 topic1, uint256 topic2, uint256 topic3)
    {
        return _criteria();
    }

    /// @inheritdoc IReactive
    function react(LogRecord calldata log_) external override onlySystem {
        bytes32 logId = originLogId(log_);
        if (processedLog[logId]) {
            emit LogSkipped(logId, SKIP_DUPLICATE);
            return;
        }
        if (!isOperational()) {
            emit LogSkipped(logId, SKIP_NOT_OPERATIONAL);
            return;
        }

        (uint8 reason, address member, uint256 expiresAt, bool active, uint256 version) = _decode(log_);
        if (reason != 0) {
            processedLog[logId] = true;
            emit LogSkipped(logId, reason);
            return;
        }

        uint256 known = highestRequestedVersion[member];
        bytes32 body = keccak256(abi.encode(expiresAt, active, version));
        if (version < known) {
            processedLog[logId] = true;
            emit LogSkipped(logId, SKIP_STALE_VERSION);
            return;
        }
        if (version == known && requestedSnapshot[member] != body) {
            processedLog[logId] = true;
            emit LogSkipped(logId, SKIP_CONFLICT);
            return;
        }

        processedLog[logId] = true;
        if (version > known) {
            highestRequestedVersion[member] = version;
            requestedSnapshot[member] = body;
        }

        SYSTEM.requestCallbackV_1_0(
            ISystemContract.CallbackConfiguration_V_1_0({
                chainId: DESTINATION_CHAIN_ID,
                recipient: destinationController,
                gasLimit: callbackGasLimit,
                payload: _payload(member, expiresAt, active, version)
            })
        );

        emit MembershipCallbackRequested(logId, member, FOUNDERS_PASS_ID, version, active, expiresAt);
    }

    /// @notice Stable origin-log identity. Version is intentionally not part of the key.
    /// @dev A resync emits a new log with the same membership version and must not collide with the earlier log.
    function originLogId(LogRecord calldata log_) public pure returns (bytes32) {
        return keccak256(abi.encode(log_.chainId, log_.contractAddress, log_.blockHash, log_.txHash, log_.logIndex));
    }

    function _payload(
        address member,
        uint256 expiresAt,
        bool active,
        uint256 version
    )
        internal
        pure
        returns (bytes memory)
    {
        return abi.encodeWithSelector(
            IAccessController.applyMembershipUpdate.selector,
            address(0),
            member,
            FOUNDERS_PASS_ID,
            PREMIUM_GENERATION,
            expiresAt,
            active,
            version
        );
    }

    function _decode(LogRecord calldata log_)
        internal
        view
        returns (uint8 reason, address member, uint256 expiresAt, bool active, uint256 version)
    {
        if (log_.chainId != ORIGIN_CHAIN_ID) return (SKIP_CHAIN, address(0), 0, false, 0);
        if (log_.contractAddress != originRegistry) return (SKIP_REGISTRY, address(0), 0, false, 0);
        if (log_.topic0 != MEMBERSHIP_UPDATED_TOPIC) return (SKIP_TOPIC, address(0), 0, false, 0);
        if (log_.opCode != 3) return (SKIP_OPCODE, address(0), 0, false, 0);
        if (log_.data.length != 96) return (SKIP_DATA_LENGTH, address(0), 0, false, 0);
        if (uint256(log_.topic1) > type(uint160).max) return (SKIP_MEMBER, address(0), 0, false, 0);
        member = address(uint160(log_.topic1));
        if (member == address(0)) return (SKIP_MEMBER, address(0), 0, false, 0);
        if (log_.topic2 != FOUNDERS_PASS_ID) return (SKIP_PASS, address(0), 0, false, 0);

        uint256 activeWord;
        bytes calldata data = log_.data;
        assembly {
            activeWord := calldataload(add(data.offset, 32))
            version := calldataload(add(data.offset, 64))
            expiresAt := calldataload(data.offset)
        }
        if (activeWord > 1) return (SKIP_BOOLEAN, member, 0, false, 0);
        if (version == 0) return (SKIP_VERSION, member, 0, false, 0);
        active = activeWord == 1;
    }

    function _criteria()
        internal
        view
        returns (uint256 chainId, address registry, uint256 topic0, uint256 topic1, uint256 topic2, uint256 topic3)
    {
        return (
            ORIGIN_CHAIN_ID,
            originRegistry,
            MEMBERSHIP_UPDATED_TOPIC,
            REACTIVE_IGNORE,
            FOUNDERS_PASS_ID,
            REACTIVE_IGNORE
        );
    }

    function _subscribe() internal {
        (uint256 chainId, address registry, uint256 topic0, uint256 topic1, uint256 topic2, uint256 topic3) =
            _criteria();
        SYSTEM.subscribe(chainId, registry, topic0, topic1, topic2, topic3);
    }

    function _unsubscribe() internal {
        (uint256 chainId, address registry, uint256 topic0, uint256 topic1, uint256 topic2, uint256 topic3) =
            _criteria();
        SYSTEM.unsubscribe(chainId, registry, topic0, topic1, topic2, topic3);
    }

    function _onlyOperator() internal view {
        if (msg.sender != operator) revert Unauthorized(msg.sender);
    }

    function _validateGas(uint64 gasLimit_) internal pure {
        if (gasLimit_ < MIN_CALLBACK_GAS || gasLimit_ > MAX_CALLBACK_GAS) revert InvalidGasLimit(gasLimit_);
    }
}
