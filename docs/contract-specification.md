# EtherPass contract specification

Phase 2 source of truth for the compiled contracts. Local callback tests are not a Reactive Lasna deployment.

Compiler: Solidity `0.8.29`, `evm_version = cancun`, optimizer 200 runs.

Dependencies:

| Dependency | Pin |
|---|---|
| forge-std | v1.11.0 (`8e40513d678f392f398620b3ef2b418648b33e89`) |
| OpenZeppelin Contracts | v5.4.0 (`c64a1edb67b6e3f4a15cca8909c9482ad33a02b0`) |
| reactive-lib-omni | `3ade0dcf1d27e67e5783ef807e73a1b9e0c0cce8` |

## Shared identifiers

| Name | Value |
|---|---|
| Founders pass id | `1` (`etherpass-founders` in the demo) |
| Premium permission | `keccak256("ETHER_ARCADE_PREMIUM_GENERATION")` = `0x3d3b7f9055d354b6a815f0c82e0ddfa3e875e2a8bac53073d720ec4ac5598e45` |
| Standard crystals | 10 |
| Premium crystals | 50 |
| Default price | `0.001 ether` (`1000000000000000` wei) |
| Default duration | 30 days (`2592000` seconds) |
| Resync cooldown | 1 hour |

Night Circuit is demonstration-only. It is not created by `MembershipRegistry`.

## Canonical event

```solidity
event MembershipUpdated(
    address indexed member,
    uint256 indexed passId,
    uint256 expiresAt,
    bool active,
    uint256 version
);
```

| Field | Location |
|---|---|
| topic0 | `0xd8e0bf88cc5afdd5d2cbc088377fa4f250330b0bdcbc7573eeeb9d51c23ee6b4` |
| topic1 | `member` |
| topic2 | `passId` |
| data | `abi.encode(uint256 expiresAt, bool active, uint256 version)` |

`opCode` on a Reactive `LogRecord` is `3` (LOG3). There is no topic3.

The event is a full snapshot. It is not an instruction to add 30 days.

Emitted by purchase, renewal, revocation, and resync. Resync does not change `version`.

Pass id `1` maps to the premium permission above. That mapping is fixed in the Founders constructor arguments and in `EtherPassIds`. The event does not repeat the permission id.

## Destination callback

```solidity
function applyMembershipUpdate(
    address reactiveSender,
    address member,
    uint256 passId,
    bytes32 permissionId,
    uint256 expiresAt,
    bool active,
    uint256 version
) external;
```

Selector: `0xff5981a7`.

The callback proxy overwrites the first address argument with the reactive contract that requested the callback. The coordinator must still ABI-encode a placeholder address (use `address(0)`) in that slot:

```solidity
bytes memory payload = abi.encodeWithSignature(
    "applyMembershipUpdate(address,address,uint256,bytes32,uint256,bool,uint256)",
    address(0),
    member,
    passId,
    permissionId,
    expiresAt,
    active,
    version
);
```

`onlyServiceProvider` checks `msg.sender` is the configured proxy. `onlyCallbackSender(reactiveSender)` checks the injected address equals the immutable `_CALLBACK_SENDER`. Both are required. `tx.origin` is not used.

## MembershipRegistry

Network: Base Sepolia (chain id `84532`).

Purpose: authoritative product and membership ownership. Native ETH in wei. No destination rights are granted here.

### Constructor

`constructor(address issuer_, address registrar_, uint256 foundersPriceWei_, uint256 foundersDuration_)`

Creates pass `1` for `issuer_` with `PREMIUM_GENERATION`, sales enabled. `registrar_` may create later passes and cannot revoke.

### Immutable versus mutable

| Field | Rule |
|---|---|
| pass id, issuer, duration, permission id | Immutable after `createPass` / construction |
| priceWei, saleEnabled | Issuer may update |
| membership version | Increases by 1 on purchase, renewal, revocation, repurchase. Never decreases. Resync does not change it |

Disabling sales blocks purchase and post-revocation repurchase. It does not block renewal of a non-revoked membership.

### Membership validity

Valid only when `version > 0 && active && block.timestamp < expiresAt`.

`active == false` means explicit revocation, not expiration. Expiration leaves the record in place. At the exact `expiresAt` timestamp, validity is false.

### purchasePass

Member is `msg.sender`. `msg.value` must equal the current price. No refund of a different amount. No gifting.

| Current record | Result |
|---|---|
| none (`version == 0`) | Create version 1. `expiresAt = now + duration` |
| active and unexpired | Revert `DuplicateActiveMembership` |
| active and expired | Revert `RenewalRequired` |
| revoked | New paid purchase. Version increments. New expiration from now |

### renewPass

Caller must already hold a non-revoked membership.

`start = expiresAt > block.timestamp ? expiresAt : block.timestamp`

`new expiresAt = start + duration`

An active renewal never shortens the membership. An expired renewal starts from now, so the new expiration is still later than the stored one.

### revokePass

Only that pass's issuer. Missing membership reverts. A second revocation reverts `AlreadyRevoked`. Expiration is kept. Version increments. `active` becomes false. The record is not deleted. The registrar cannot revoke. There is no owner bypass.

### resyncMembership

Member or that pass's issuer. Re-emits `MembershipUpdated` for the stored snapshot and emits `MembershipResynced`. Does not charge, extend, or restore. First call is allowed. Later calls wait `RESYNC_COOLDOWN` (1 hour).

### Treasury

Proceeds are credited to the pass issuer. `withdraw(amount)` debits that issuer's balance before the native transfer. A failed transfer reverts, so accounting is unchanged. Direct `receive()` reverts `DirectPaymentRejected`. Forced ether that bypasses `receive` is not counted as proceeds and cannot be withdrawn.

### Errors

`ZeroAddress`, `InvalidConfig`, `PassNotFound`, `PassExists`, `SaleDisabled`, `IncorrectPayment`, `DuplicateActiveMembership`, `RenewalRequired`, `MembershipNotFound`, `MembershipRevoked`, `AlreadyRevoked`, `Unauthorized`, `InsufficientProceeds`, `ResyncCooldown`, `DirectPaymentRejected`, `TransferFailed`, `ZeroAmount`.

## AccessController

Network: Ethereum Sepolia (chain id `11155111`).

Purpose: local entitlement store. It does not sell passes and does not read Base Sepolia.

### Constructor

`constructor(address callbackProxy_, address reactiveSender_, uint256 originChainId_, address originRegistry_, uint256 passId_, bytes32 permissionId_)`

`callbackProxy_` and `reactiveSender_` are stored by `AbstractCallback` and are immutable. On Ethereum Sepolia the proxy must be `0xAa14d9Cd0f788Ca23d11805986C1d8bd035D23b4`. A wrong reactive sender requires a new deployment.

`originChainId_` and `originRegistry_` document the trusted origin. They are not re-checked inside the callback payload. The trust boundary is the immutable reactive sender, which Phase 3 must point at the coordinator that only accepts the configured registry.

This deployment accepts one pass id and one permission id. Anything else reverts `UnsupportedPass` or `UnsupportedPermission`.

### Version rules

| Incoming version | Behavior |
|---|---|
| `0` | Revert `InvalidVersion` |
| Greater than stored | Store the snapshot and emit `EntitlementUpdated` |
| Equal and identical | No storage write. Emit `UpdateIgnored` reason `2` |
| Equal and different | No storage write. Emit `UpdateIgnored` reason `3` |
| Lower | No storage write. Emit `UpdateIgnored` reason `1` |

An expired snapshot is still stored when its version is newer, so an older message cannot replace it. `hasAccess` stays false because of the timestamp. Unauthorized callers still revert. They are not turned into no-ops.

### hasAccess

True only when the stored entitlement exists, `active` is true, `block.timestamp < expiresAt`, and the requested pass and permission are the supported pair. Unsupported ids return false on read so callers can branch without a revert.

### Callback funding

Inherited from reactive-lib-omni `AbstractPayer`:

| Function | Behavior |
|---|---|
| `receive()` | Accepts destination ETH (Ethereum Sepolia testnet ETH). This is not membership revenue |
| `pay(uint256)` | Only the callback proxy. Sends the requested amount |
| `coverDebt()` | Reads `proxy.debt(this)` and pays it from the contract balance |
| `callbackDebt()` | View of that debt |
| `callbackReserve()` | This contract's ETH balance |

If the reserve cannot cover debt, payment reverts `InsufficientFunds` and the callback cannot be settled. Membership proceeds on Base Sepolia do not fund this contract.

## EtherArcade

Network: Ethereum Sepolia.

Purpose: prove entitlement enforcement. Crystals are not a token, have no price, and are not redeemable.

Constructor stores an immutable `AccessController` and Founders pass id. There is no function to replace the controller.

| Function | Effect |
|---|---|
| `generateStandard` | `+10` for `msg.sender`. No membership check |
| `generatePremium` | Calls `hasAccess(msg.sender, foundersPassId, PREMIUM_GENERATION)`. Reverts `PremiumAccessRequired` otherwise. `+50` |
| `getResourceBalance` | Stored balance |

Revocation and expiration do not erase crystals. Renewal does not reset them. A failed premium call does not emit `ResourcesGenerated`.

Event:

```solidity
event ResourcesGenerated(address indexed member, uint256 amount, bool premium);
```

topic0: `0xbd48f6ce57f2ae82e9fc92bdf2c09d2742feee1b7f9eb27e87ccd8f670d264bc`.

## Gas (Foundry, median of the Phase 2 test run)

These are contract-call costs, not callback-proxy costs.

| Call | Median gas |
|---|---:|
| `purchasePass` | 151370 |
| `renewPass` | 58109 |
| `revokePass` | 47768 |
| `applyMembershipUpdate` | 30941 (max observed 93334) |
| `hasAccess` | 5000 (max 7110) |
| `generateStandard` | 36664 |
| `generatePremium` | 30327 |

Do not treat any of these as a safe `gasLimit` for `requestCallbackV_1_0`. The official proxy adds overhead that has not been measured on Ethereum Sepolia.

## Disposable Omni proof of concept

`contracts/poc/reactive-omni/` is not the coordinator.

| Contract | Role |
|---|---|
| `OriginEmitter` | Emits `MembershipUpdated` so the topic matches production |
| `FeasibilityReactive` | `AbstractReactive`. Subscribes in the constructor. `react` is `onlySystem`. Requests `requestCallbackV_1_0` |
| `FeasibilityReceiver` | `AbstractCallback`. `applySignal(address,address,uint256)` stores `lastVersion` |

`FeasibilityReactive` reverts if the destination has not been configured. It does not deduplicate. Phase 3 must not ship this contract as `EtherPassCoordinator`.
