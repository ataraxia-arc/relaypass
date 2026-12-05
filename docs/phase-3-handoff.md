# Phase 3 handoff

The coordinator described below is now implemented in `contracts/src/EtherPassCoordinator.sol`. Local tests and the deployment scripts are recorded in `docs/phase-3-validation.md` and `docs/testnet-deployment.md`. Nothing in this file was a Lasna or Sepolia deployment. The manifest is still `not-deployed`.

Build `EtherPassCoordinator` on Reactive Lasna. Do not extend `FeasibilityReactive` into the production coordinator. That contract is a local feasibility check: it subscribes, decodes one event, and requests one callback. It does not deduplicate, does not understand resync, and was not executed on Lasna.

Library: reactive-lib-omni commit `3ade0dcf1d27e67e5783ef807e73a1b9e0c0cce8`.

System contract, also the Lasna callback proxy: `0x8888888888888888888888888888888888888888`.

Lasna RPC: `https://lasna-rpc.rnk.dev/`. Chain id `5318007`.

Do not use legacy `vmOnly`, legacy `service.subscribe`, the legacy `Callback` event, or an unverified proxy.

## Origin

| Item | Value |
|---|---|
| Chain id | `84532` (Base Sepolia) |
| Contract | `MembershipRegistry` address from the real deployment, not from a dry run |
| Event | `MembershipUpdated(address,uint256,uint256,bool,uint256)` |
| topic0 | `0xd8e0bf88cc5afdd5d2cbc088377fa4f250330b0bdcbc7573eeeb9d51c23ee6b4` |
| topic1 | `member` (indexed address, uint160 in the low bits) |
| topic2 | `passId` (indexed uint256) |
| topic3 | unused. Subscribe with `REACTIVE_IGNORE`. On the `LogRecord`, expect `0` |
| data | `abi.decode(log.data, (uint256 expiresAt, bool active, uint256 version))` |
| Log opcode | `3` |

`REACTIVE_IGNORE` in this library is `0xa65f96fc951c35ead38878e0f0b7a3c744a6f5ccc1476b313353ce31712313ad`.

Subscribe only to the deployed registry:

```solidity
SYSTEM.subscribe(
    84532,
    registry,
    uint256(topic0),
    REACTIVE_IGNORE,
    REACTIVE_IGNORE,
    REACTIVE_IGNORE
);
```

`react` must revert unless `log.chainId == 84532`, `log.contractAddress == registry`, `log.topic0 == topic0`, and `log.opCode == 3`. Do not trust a log supplied by an EOA. `react` is `onlySystem`.

## Permission mapping

For the MVP, pass id `1` maps to:

`0x3d3b7f9055d354b6a815f0c82e0ddfa3e875e2a8bac53073d720ec4ac5598e45`

which is `keccak256("ETHER_ARCADE_PREMIUM_GENERATION")`.

Reject any other pass id inside the coordinator before requesting a callback. The destination would revert `UnsupportedPass`, and that revert still costs callback funds.

## Destination

| Item | Value |
|---|---|
| Chain id | `11155111` |
| Recipient | deployed `AccessController` |
| Callback proxy | `0xAa14d9Cd0f788Ca23d11805986C1d8bd035D23b4` |
| Authorized sender | the coordinator address, set as `AccessController`'s immutable callback sender |

`AccessController` does not read Base. It trusts this sender. Deploy the coordinator first so its address is known, then deploy `AccessController` with that address. Do not deploy the controller against a placeholder and expect to edit it later.

## Callback payload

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

SYSTEM.requestCallbackV_1_0(
    ISystemContract.CallbackConfiguration_V_1_0({
        chainId: 11155111,
        recipient: accessController,
        gasLimit: measuredLimit,
        payload: payload
    })
);
```

Selector `0xff5981a7`. The proxy replaces the first address with the coordinator address. `onlyCallbackSender` compares that injected value to the immutable sender. Encoding the coordinator address yourself is not what authenticates the call. The placeholder must occupy the first slot so the proxy overwrite lands on it.

## Gas

`applyMembershipUpdate` median gas in local tests was 30941 and the max observed was 93334. That does not include proxy overhead. Pick `gasLimit` only after a Sepolia measurement of a successful and a no-op callback. The feasibility receiver used `500000` locally. That number is not a claim about the official proxy.

## Version, duplicates, stale logs, retries

Forward the origin version unchanged.

Destination behavior already implemented:

- higher version replaces the snapshot
- identical version and identical body is a no-op (`UpdateIgnored` reason 2)
- identical version and different body is ignored (reason 3)
- lower version is ignored (reason 1)

Coordinator deduplication must use the origin log identity: chain id, transaction hash, and log index. It must not drop a log only because that membership version was seen before.

`resyncMembership` emits a new `MembershipUpdated` with the same version and the same body. A log-identity dedupe delivers it. The destination no-op makes the retry safe. A version-only dedupe would swallow the retry and defeat recovery.

If `react` runs before the destination address is configured, do not revert forever in a way that loses the log without a resync path. Preferred Phase 3 shape: a separate `subscribe()` that the owner calls only after `configureDestination`. Purchases should not be marketed as live until that subscription exists. Anything emitted earlier is recovered with `resyncMembership`.

## Funding

Wallet targets and contract reserves are not the same number. See `docs/phase-3b-preflight.md`.

1. Put 3 lREACT in the signer wallet. Deposit 2 lREACT to the coordinator reserve through the system contract. Leave the rest for deploy, configure, activate, and later Lasna transactions.
2. Put 0.10 ETH in the signer wallet on Ethereum Sepolia. Deposit 0.05 ETH to the AccessController reserve through the callback proxy. Leave the rest for deployment and arcade checks.
3. Base Sepolia membership proceeds stay in the registry. They do not pay for either reserve. The Base wallet target is 0.05 ETH, of which 0.03 ETH is the documented faucet conversion to about 3 lREACT.

Insufficient destination funds: the callback fails, the last entitlement remains, and expiration still applies locally. The origin membership is unchanged. The member or issuer can resync after the controller is funded.

## Deployment order

1. Deploy `MembershipRegistry` on Base Sepolia. Do not sell yet, or be ready to resync.
2. Deploy the coordinator on Lasna with the registry address and topic0. Do not subscribe until step 5 if subscription is a separate call. If the constructor subscribes, configure the destination before any membership event.
3. Deploy `AccessController` on Ethereum Sepolia with the official proxy and the coordinator address.
4. Deploy `EtherArcade` with that controller and pass id `1`.
5. Deposit the reserves while the signer still has gas: 2 lREACT and 0.05 Sepolia ETH. Then configure the controller as the coordinator's recipient and activate the subscription. Do not activate with an empty signer wallet.
6. Read back every immutable: chain ids, registry, proxy, callback sender, pass id, permission id.
7. Purchase one Founders pass on Base Sepolia.
8. Confirm a Lasna reactive transaction, a callback, and an Ethereum Sepolia transaction that stores the entitlement.
9. Call `generatePremium` and expect success. Before step 8 it must revert.

Record only those real transaction hashes in `deployments/manifest.json`. Leave the fields null until then.

## Verification

- Base Sepolia explorer: registry address, `MembershipUpdated` topic0, purchase receipt.
- Lasna: coordinator code, subscription criteria, callback request.
- Ethereum Sepolia: `AccessController._CALLBACK_SENDER`, `_SERVICE_PROVIDER`, `getEntitlement`, then `EtherArcade.getResourceBalance`.
- Replay the same snapshot and confirm the version and expiration do not change.
- Send an older version after revocation and confirm access stays off.

## What Phase 2 already proved locally

A Foundry test etches a mock system at `0x8888…8888`, subscribes, builds a `LogRecord` from a real `MembershipUpdated` log, calls `react` as the system, and delivers the payload through a mock proxy that overwrites the sender address. `FeasibilityReceiver.lastVersion` updates. `react` from any other caller reverts.

That is a local feasibility check. It is not a live integration. No Lasna transaction exists.

## End-to-end transactions still required

None of these have been sent:

1. Base Sepolia `purchasePass`.
2. Lasna reactive execution of that log.
3. Ethereum Sepolia callback to `applyMembershipUpdate`.
4. Ethereum Sepolia `generatePremium`.
5. A renewal, a revocation, and a resync, each with its own destination delivery.

Do not invent hashes for them.
