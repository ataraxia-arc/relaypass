# EtherPass architecture

Phase 1 is a TanStack Start frontend. Routing follows the app shell required by this workspace, not a second React Router app. Demonstration state and live wallet state are separate.

## Domain

`src/domain/engine.ts` is the membership lifecycle. It is pure and covered by `src/domain/engine.test.ts`.

- A product defines price (wei as `bigint`), duration, origin, and permissions.
- `purchase` writes an origin membership immediately and schedules a destination update. Access stays closed until that update is applied.
- `renew` extends an active pass from its current expiration, or an expired pass from now. The destination expiration changes only when synchronization applies.
- `revoke` is issuer-only. Destination access remains until the revocation version is applied.
- Older sync operations are marked obsolete when the membership version has moved on. Replaying them cannot restore access.
- Expiration is derived from timestamps. A missing expiration event still closes access.
- Premium crystal generation calls `hasPermission`. The button is not the check.
- Studio publish writes a catalog product in the demonstration. It does not deploy a contract.

Prices reject non-positive values and more than six decimal places. Wei math does not use floating point.

## Adapters

`EtherPassService` in `src/services/etherpass.interface.ts` is the shared shape. The demonstration store implements it with persisted browser state (`etherpass-demo-v1`). `src/services/blockchain.ts` holds the only contract addresses, all `null`. Live purchase, renew, revoke, access, and premium generation return `NOT_CONFIGURED`. They do not fall back to the demonstration.

## Modes

- Demonstration identities are labeled and cannot sign. Default is the demo member. The demo issuer is a separate address.
- Live mode uses wagmi with the injected connector on Base Sepolia (84532), Ethereum Sepolia (11155111), and Reactive Lasna (5318007, `https://lasna-rpc.rnk.dev/`).
- Live mode hides the demonstration catalog and does not treat demo balances as on-chain.
- The landing simulation uses an in-memory copy of the engine and does not write the persisted store.

Pending sync operations store an absolute `dueAt`, so a refresh continues them.

## Phase 2 handoff

Do not treat the frontend as evidence that contracts exist.

Required contracts:

1. Origin membership on Base Sepolia: purchase, renew, issuer revoke, read membership by member and pass id.
2. Reactive coordinator on Lasna: observe origin membership updates and deliver destination callbacks. System and callback details must come from current Reactive Omni docs at implementation time, not from this frontend.
3. Destination entitlement on Ethereum Sepolia: `hasAccess(member, passId, permissionId)` plus the arcade resource function that enforces it inside the contract.

Expected origin operations: purchase, renew, revoke. Expected event shape, still proposed:

```solidity
event MembershipUpdated(
    address indexed member,
    uint256 indexed passId,
    uint256 expiresAt,
    bool active,
    uint256 version
);
```

Wallet-signed operations are those three writes, and later the arcade premium call on the destination. Reads are membership, entitlement, and `hasAccess`. No seed phrases. No invented hashes.

Replace simulated operation ids with transaction receipts only after a configured address and a verified ABI exist. Destination access must be a contract read (or a verified log plus read), never a conclusion from the origin receipt. If a Reactive stage cannot be verified, the UI should stay pending or unknown.

## Phase 2

This section describes the Phase 2 code. The public testnet addresses are now in `deployments/manifest.json`. Live mode still refuses writes.

- Origin: `contracts/src/MembershipRegistry.sol` on Base Sepolia. Pass id `1` is EtherPass Founders. Price defaults to `0.001` ether for 30 days. The demo string `etherpass-founders` maps to that id. Timestamps in the contracts are seconds; the demo engine uses milliseconds.
- Destination: `contracts/src/AccessController.sol` accepts one authenticated snapshot at a time from the official callback proxy and one immutable reactive sender. Older and duplicate snapshots cannot extend or restore access.
- Application: `contracts/src/EtherArcade.sol` credits 10 crystals to anyone and 50 only when `hasAccess` is true.
- ABIs: `src/contracts/abis/`. Adapter notes: `docs/frontend-compatibility.md`.
- The coordinator is not implemented. `docs/phase-3-handoff.md` is the integration contract.

Configuration still belongs in `src/services/blockchain.ts`. A partial or simulated address must not enable writes.
