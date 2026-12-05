# Phase 4 handoff

Live checkout stays off. The manifest addresses are null. Phase 4 may connect the existing frontend only after a real deployment is written into `deployments/manifest.json`.

## What is ready

- `EtherPassCoordinator` ABI at `src/contracts/abis/EtherPassCoordinator.json`.
- Origin, destination, and arcade ABIs from Phase 2.
- Topic `0xd8e0bf88cc5afdd5d2cbc088377fa4f250330b0bdcbc7573eeeb9d51c23ee6b4`.
- Selector `0xff5981a7`.
- Permission `0x3d3b7f9055d354b6a815f0c82e0ddfa3e875e2a8bac53073d720ec4ac5598e45`.
- Pass id `1` for `etherpass-founders`.
- Read-only preflight and inspect scripts.

## What is not ready

- No deployed addresses.
- No funded signer.
- No observed Reactive execution.
- No source verification.
- No live purchase button.

## State the frontend must keep separate

Do not collapse these into one "synced" flag.

- Wallet transaction submitted.
- Origin transaction pending.
- Origin transaction confirmed.
- Origin membership valid.
- Reactive execution observed, only when a network record exists.
- Callback requested, only when a `MembershipCallbackRequested` or system `CallbackRequest` exists. This is not destination confirmation.
- Destination entitlement pending.
- Destination entitlement confirmed from `getEntitlement`.
- Destination entitlement expired. `hasAccess` is false when `block.timestamp >= expiresAt` even if `active` is true.
- Destination entitlement revoked.
- Synchronization delayed. A version mismatch is not automatically a failure.
- Destination state unavailable.

`AccessController.hasAccess` is premium eligibility. `EtherArcade.getResourceBalance` is the crystal balance. A browser timer must not grant either.

## Writes and the wallet network

| Operation | Chain | Contract |
|---|---|---|
| Read product, price, origin membership | Base Sepolia, read from any RPC | MembershipRegistry |
| Purchase, renew, resync | Base Sepolia wallet | MembershipRegistry |
| Revoke | Base Sepolia wallet, issuer | MembershipRegistry |
| Read coordinator config | Lasna, read | EtherPassCoordinator |
| Read entitlement and `hasAccess` | Ethereum Sepolia, read | AccessController |
| `generateStandard`, `generatePremium` | Ethereum Sepolia wallet | EtherArcade |

Reads do not require the wallet to switch networks. A purchase on Base does not make the arcade call gasless. The member signs the arcade transaction on Ethereum Sepolia after destination access exists.

## Deployment order Phase 4 must not invent

Registry, then coordinator, then AccessController with that coordinator, then EtherArcade, then configure, fund, activate, then confirm the subscription outside `subscriptionIntended`. If the coordinator address changes, redeploy AccessController and EtherArcade.

## Still blocked

Public testnet criteria P3-16 through P3-28. Phase 4 live integration should wait until at least one real purchase has produced a real destination entitlement and a successful `generatePremium`.
