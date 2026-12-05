# EtherPass security model

This is an internal engineering note. It is not an independent audit.

The contracts are suitable for demonstrating ordinary digital memberships and a game permission on testnets. They are not presented as ready for high-value financial authorization, irreversible administration, or production-critical access control.

## Responsibilities

| Contract | Decides | Does not decide |
|---|---|---|
| `MembershipRegistry` (Base Sepolia) | Who paid, the price, the expiration, revocation, the version | Destination access |
| Future coordinator (Reactive Lasna) | Which origin log may be forwarded | Membership truth, premium execution |
| `AccessController` (Ethereum Sepolia) | Whether a stored snapshot currently grants one permission | Whether the origin payment really happened, except by trusting the coordinator |
| `EtherArcade` | Whether `msg.sender` may mint premium crystals | Who is a member |

A successful origin purchase does not imply destination access. Until an authenticated snapshot is stored, `hasAccess` is false.

## Actors

### Member

Can purchase or repurchase for `msg.sender` only, renew a non-revoked membership, resync their own membership, generate standard crystals, and generate premium crystals when the destination entitlement is valid.

Cannot set prices, revoke other people, withdraw issuer proceeds, grant destination access, choose a different access controller, or move another member's crystals.

### Issuer

Can change price and sale state for their pass, revoke memberships of that pass, withdraw only their accounted proceeds, and resync a membership of that pass.

Cannot revoke another issuer's pass, reset versions, or write destination storage. The registrar is not an issuer and cannot revoke.

### Registrar

Can create a new pass id. Cannot change Founders identity or revoke.

### Reactive coordinator

`EtherPassCoordinator` on Reactive Lasna may:

- Set the destination AccessController once.
- Change the callback gas limit inside 100,000 to 5,000,000.
- Activate, suspend, and resume the Founders subscription.
- Pay reported system-contract debt from its own balance. Anyone may call `coverReactiveDebt`. It can only pay the system contract.

It cannot fabricate a membership, choose an arbitrary callback payload, redirect the destination after configuration, replace the origin registry, or write AccessController storage. `react` accepts calls only from the system contract (`onlySystem`). A callback request is not destination confirmation.

`subscriptionIntended` is operator intent stored on the coordinator. It is not proof that Reactive Omni's subscription service is active. Confirm that on the network after a real activation.

Origin log deduplication uses chain id, registry, block hash, transaction hash, and log index. It does not use membership version. A resync with the same version and a new log can request another callback. An older version is not forwarded. A same-version body that differs from the body already requested is not forwarded and does not replace the recorded snapshot. The destination remains the authority for what was applied. The coordinator does not know whether a request was delivered.

### Callback proxy

The official proxy is the only `msg.sender` allowed to call `applyMembershipUpdate`. The documented Ethereum Sepolia proxy is `0xAa14d9Cd0f788Ca23d11805986C1d8bd035D23b4`. Local mocks use a different address and are not deployable configuration.

### Ether Arcade

Reads `AccessController`. It cannot grant the permission it consumes.

## Authorization mechanics

- No `tx.origin`.
- No `delegatecall`.
- No public function grants premium access.
- No debug bypass in the deployable contracts.
- Withdrawals and payments use checks-effects-interactions plus OpenZeppelin `ReentrancyGuard`.
- Callback authentication is the pair `onlyServiceProvider` and `onlyCallbackSender` from reactive-lib-omni `3ade0dcf`. Satisfying only one of them reverts.
- Custom errors are used for expected failures.

## Payments

Purchases require the exact price in wei. Overpayment is rejected rather than refunded. Proceeds are pull-based and per issuer. A reverting recipient cannot desynchronize the proceeds ledger because the whole withdrawal reverts. Plain ETH sent to the registry is rejected. Membership ETH never becomes callback funding.

## Versioning

Origin versions start at 1 and increase on every state change except resync. Destination storage moves only to a strictly greater version. An equal identical snapshot is a no-op. An equal conflicting snapshot is ignored. An older snapshot is ignored, including a stale purchase that arrives after a newer revocation.

## Expiration

Both chains use Unix seconds. Access is invalid when `block.timestamp >= expiresAt`, with no cron job. The two chains do not expire in the same block. A membership can be valid on Base and already expired on Ethereum, or the reverse, while a callback is in flight.

## Revocation

Origin revocation is immediate on Base Sepolia and is not atomic with Ethereum Sepolia. The destination keeps its last valid snapshot until a newer authenticated revocation arrives or the local expiration passes. That window is inherent to the cross-chain design. Do not describe revocation as instant on the destination.

A revocation is not a permanent ban. A later paid purchase creates a higher version. Renewal cannot undo a revocation.

## Recovery

`resyncMembership` emits the current snapshot again so a missed callback can be retried. It cannot invent state. The destination treats an identical version as a no-op, so a retry cannot extend access. The coordinator deduplicates by origin log identity, not by membership version, so that retry is a new log and can be requested again. A failed `requestCallback` reverts the coordinator transaction, so the log is not marked processed.

## Funding

| Balance | Chain | Pays for |
|---|---|---|
| Membership proceeds | Base Sepolia | Issuer withdrawal only |
| Reactive contract balance | Reactive Lasna | System debt for reactive execution and callback requests |
| AccessController balance | Ethereum Sepolia | Callback proxy debt |

The pinned reactive-lib-omni `IPayable` exposes `debt(address)` and `receive()`. It does not expose `depositTo`. The deployed Lasna system contract and the Sepolia callback proxies do. Prefer `depositTo` for reserves: 2 lREACT from a 3 lREACT signer wallet, and 0.05 Sepolia ETH from a 0.10 ETH signer wallet. Do not deposit the entire wallet. `coverReactiveDebt()` and `coverDebt()` remain the path for value already held by the EtherPass contract. Base Sepolia membership proceeds are not execution funds.

Unpaid destination debt stops callback delivery. It does not change the last stored entitlement. Expiration still applies locally.

## Known failure cases

- Callback sender configured to the wrong address. Immutable. Redeploy the controller. Do not start from a dummy address.
- Purchases emitted before the subscription exists. Use resync after the subscription is active.
- Out-of-order delivery. Newer version wins. Older versions cannot revive a revocation.
- Conflicting duplicate of the same version. The first stored snapshot stays.
- Snapshot delivered after its own expiration. Version is recorded. Access stays closed.
- Issuer key compromise. The issuer can revoke memberships and withdraw proceeds. There is no timelock.
- Registrar key compromise. The registrar can create additional passes. Those passes are not accepted by this AccessController deployment.
- Chain clock skew. Expiration is local to each chain.
- Forced ether on the registry. Not withdrawable. It can make the raw balance higher than accounted proceeds. The invariant is `balance >= proceeds`, not equality under forced transfers.

## Explicit non-goals

No mainnet deployment, no upgrade proxy, no ERC-20, no NFT marketplace, no automatic recurring charges, no protocol fee, no claim that local mocks are live Reactive Omni execution.

Automated tests and this note are not a professional audit.
