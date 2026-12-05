# Reactive integration

EtherPassCoordinator is the production reactive contract. `contracts/poc/reactive-omni/FeasibilityReactive.sol` is unchanged and is not the coordinator.

Library: reactive-lib-omni `3ade0dcf1d27e67e5783ef807e73a1b9e0c0cce8`.

The coordinator inherits `AbstractReactive`. `react` is `onlySystem`. There is no legacy `Callback` event and no `vmOnly`.

## Trusted origin

| Item | Value |
|---|---|
| Chain | Base Sepolia `84532` |
| Contract | MembershipRegistry address passed to the constructor. Immutable |
| Event | `MembershipUpdated(address,uint256,uint256,bool,uint256)` |
| topic0 | `0xd8e0bf88cc5afdd5d2cbc088377fa4f250330b0bdcbc7573eeeb9d51c23ee6b4` |
| topic1 | indexed member. Subscription uses `REACTIVE_IGNORE` so every member matches |
| topic2 | Founders pass id `1` |
| topic3 | `REACTIVE_IGNORE` |
| data | `abi.encode(expiresAt, active, version)`, 96 bytes |
| opCode | `3` |
| Permission | `keccak256("ETHER_ARCADE_PREMIUM_GENERATION")` = `0x3d3b7f9055d354b6a815f0c82e0ddfa3e875e2a8bac53073d720ec4ac5598e45` |

`REACTIVE_IGNORE` is `0xa65f96fc951c35ead38878e0f0b7a3c744a6f5ccc1476b313353ce31712313ad`. It is not zero.

Subscribe and unsubscribe use the same `subscriptionCriteria()` values. The constructor does not subscribe. The operator calls `activateSubscription` only after `configureDestination`.

## Decoding

`react` ignores, without reverting, a log that fails the origin checks. Reverting would still spend reactive funds. Checks, in order:

1. Already processed log identity.
2. Destination configured and subscription intended. If not, the log is not marked processed.
3. Chain, registry, topic0, opCode 3, 96-byte data, non-zero member in the low 160 bits, pass id 1, boolean word 0 or 1, version not zero.

Indexed member and pass id come from topic1 and topic2. Expiration, active, and version come from the data. The coordinator does not recompute expiration and does not use the Lasna timestamp.

## Callback

Destination chain `11155111`. Recipient is the one-time AccessController.

```solidity
abi.encodeWithSelector(
    IAccessController.applyMembershipUpdate.selector, // 0xff5981a7
    address(0),
    member,
    1,
    PREMIUM_GENERATION,
    expiresAt,
    active,
    version
)
```

The first address is a placeholder. The official callback proxy overwrites it with the coordinator address. `AccessController` then requires both `onlyServiceProvider` and `onlyCallbackSender`.

`SYSTEM.requestCallbackV_1_0` is the only request path. `MembershipCallbackRequested` is emitted only after that call returns. There is no event named `MembershipSynchronized`.

Initial `callbackGasLimit` is 1,000,000. Bounds are 100,000 to 5,000,000. The operator may change gas later. The recipient cannot be changed. 1,000,000 is not a measurement of the official Sepolia proxy.

## Log identity and version

```solidity
keccak256(abi.encode(chainId, contractAddress, blockHash, txHash, logIndex))
```

The same log does not request a second callback. A new resync log with the same version and the same body does. A lower version is skipped. A same-version body that differs from the body already requested is skipped and does not replace `requestedSnapshot`.

`highestRequestedVersion` means the highest version included in a submitted request. It is not the version stored on Ethereum Sepolia.

If `requestCallbackV_1_0` reverts, the whole `react` transaction reverts, so the log is not left marked processed.

Log identity is not chain-reorganization protection. The MVP trusts Reactive Omni delivery and finality.

## Administration

The operator may configure the destination once, set gas, activate, suspend, and resume. The operator cannot submit an arbitrary payload. `coverReactiveDebt` is public and can only pay the system contract the amount reported by `debt`.

`subscriptionIntended` is local. A live subscription has to be confirmed with Reactive network tooling after activation.
