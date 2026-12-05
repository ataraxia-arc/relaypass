# Phase 4A integration

Public live checkout stays off. `LIVE_WRITES_AUTHORIZED` in [src/config/deployment.ts](src/config/deployment.ts) is `false`. The public manifest still has null addresses.

## What the frontend now does

`deployments/manifest.json` is the public deployment source. `assessReadiness` will not report `ready` because an address exists. It also refuses a zero address, a `subscriptionIntended` flag, missing funding, a missing lifecycle record, and missing authorization. `contractsConfigured()` is true only when writes are enabled, which they are not.

`createLiveService` in [src/services/live-service.ts](src/services/live-service.ts) reads and writes through the generated ABIs:

| Action | Network | Method |
|---|---|---|
| Product, membership, validity, purchase, renewal, revocation, resync | Base Sepolia | `getPass`, `getMembership`, `isMembershipActive`, `purchasePass`, `renewPass`, `revokePass`, `resyncMembership` |
| Entitlement and access | Ethereum Sepolia | `getEntitlement`, `hasAccess` |
| Crystals | Ethereum Sepolia | `generateStandard`, `generatePremium`, `getResourceBalance` |

A version of `0` is an empty record. A thrown RPC read stays an error. It is not stored as “no membership.” Payment value is the `bigint` returned by `getPass`.

`deriveAccessStatus` keeps origin and destination separate. A destination `hasAccess` of true remains usable during renewal or revocation transit. A failed callback does not delete that permission. A missing RPC result is `access-unverified`.

Pending live operations can be stored by account and deployment id. A transaction hash is not confirmation. The reducer has distinct rejected, reverted, replaced, and cancelled states.

## Chain reads

`publicClients()` builds three viem clients: Base Sepolia for the registry, Ethereum Sepolia for the controller and arcade, and Reactive Lasna for coordinator observations. A page read does not follow the wallet's selected chain. `readCoordinator` uses only the client it is given. A failed origin read throws `ChainReadError`. It does not become an empty membership and it does not erase a destination entitlement.

## Transactions

`settleReceipt` waits with viem replacement tracking. A repriced receipt can confirm the same intent. A cancelled transaction or a replacement with different calldata is not a successful membership action, even if that replacement receipt succeeds. A timeout, a missing receipt, or a dropped provider stays unresolved and is not submitted again.

Pending operations are stored by account and deployment id. Credentials are not stored. After a reload, `reconcilePending` reads the receipt for that hash and updates the stored phase. It never sends a new transaction.

## Local Studio

When the Vite process is started with `VITE_ETHERPASS_LOCAL_RPC` and `VITE_ETHERPASS_LOCAL_DEPLOYMENT`, Studio can inspect a member, revoke, resync, read proceeds, and withdraw. The issuer is the address in that local deployment, not a demo role. Revocation asks for confirmation and says the destination changes only after the callback. That environment is not a URL flag and it is not written into the public manifest. The public Studio page still says issuer publication is unavailable.

## Local proof

`node scripts/phase4a-remediation.mjs` and `node scripts/phase4a-browser.mjs` both drive Anvil. The browser script uses a mocked injected provider, not a wallet extension. Callback delivery impersonates `MockCallbackProxy`. That is not a Lasna subscription.

Observed locally, then discarded:

- Price read was 0.001 ETH.
- Purchase recorded origin version 1. Premium stayed closed until the mock callback.
- Resync emitted another update without changing version or expiration.
- Premium then standard balances moved 50 then 60 in the browser, and 10 then 60 in the service lifecycle.
- Renewal moved the origin version to 2. Destination expiration changed only after another callback.
- The issuer withdrew 0.002 ETH. A member could not withdraw.
- Issuer revocation closed origin membership while destination access was still active. After the callback, premium failed and a later standard call left the balance at 70.
- A repriced 1-wei self-transfer confirmed through `settleReceipt`. A cancelled `purchasePass` did not create a membership. Replacing `purchasePass` with another `purchasePass` was not possible while the first transaction was pending.

## Not done

- No public contract is deployed.
- No wallet extension was used.
- Reactive observation was not queried from Reactscan.
- Public live checkout remains disabled.

