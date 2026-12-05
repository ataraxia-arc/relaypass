# Phase 4A validation

Recorded after the commands below. No public transaction was broadcast. The public manifest still has null addresses. `LIVE_WRITES_AUTHORIZED` is false.

## Commands

| Command | Result |
|---|---|
| `npm test` | platform 205 passed, node 117 passed |
| `npx tsc --noEmit` | passed |
| `npx eslint . --max-warnings 0` | passed, 0 warnings |
| `npm run test:domain` | 13 passed. These are already inside the node suite |
| `npm run test:abi` | 3 passed. These are already inside the node suite |
| `npm run build` | passed |
| `forge fmt --check`, `forge build`, `forge test` in `contracts/` | 82 passed, 0 failed, 0 skipped |
| `node scripts/phase1-acceptance.mjs` | AT-01 through AT-11 passed on the rerun below |
| `node scripts/wallet-harness.mjs` | passed. Mocked EIP-1193. Not a wallet extension |
| `node scripts/scene-readiness.mjs` | passed. Ready, WebGL fallback, and reduced motion |
| `node scripts/phase4a-local-lifecycle.mjs` | passed. Mock proxy, not Lasna |
| `node scripts/phase4a-remediation.mjs` | passed. Purchase, resync, standard, premium, revoke, withdraw, repriced transfer, cancelled purchase |
| `node scripts/phase4a-browser.mjs` | passed. Application pages against Anvil. Mocked injected provider |
| `node scripts/phase4a-screenshots.mjs` | passed. No horizontal overflow |

`node scripts/at-12.mjs` runs that sequence and prints PASS or FAIL for each step. Its first combined invocation exited 1. AT-11 timed out while waiting for the hero scene, and `127.0.0.1:8080` then refused connections, so the wallet harness, scene check, and screenshot step in that same process failed. The dev server was started again and those four commands were run on their own. Acceptance, the wallet harness, scene readiness, and screenshots then passed. The failure was the server stopping under the combined run, not a changed assertion.

## What was actually sent

Anvil, chain ids 84532 and 11155111, with a mock callback proxy. Not public testnets and not Reactive Lasna.

| Operation | Where | Result |
|---|---|---|
| Purchase | Service remediation and the browser checkout | Origin version 1 at 0.001 ETH |
| Resync | Service remediation and My Passes | Version and expiration unchanged |
| Standard and premium generation | Service remediation and Arcade | Balances 10 then 60 before revocation. Browser premium was 50, then standard 60, then 70 after revocation |
| Renewal | Browser My Passes | Origin version 2. Destination followed only after the mock callback |
| Issuer revoke | Service remediation and Studio | Member revoke was rejected. Destination access remained until the callback |
| Proceeds withdrawal | Service remediation and Studio | 0.002 ETH after purchase and renewal. Member withdrawal was rejected |
| Repriced transaction | Anvil, through `settleReceipt` | A same-nonce 1-wei self-transfer. Not a second `purchasePass` |
| Cancelled purchase | Anvil, through `settleReceipt` | A pending `purchasePass` was replaced by a 0-value self-transfer. No membership was created |

A second pending `purchasePass` cannot be used to prove repricing on Anvil. The node simulates the pending purchase and the replacement call reverts with the duplicate-membership error. The pipeline still treats a cancelled or unrelated replacement as not successful, including when the replacement receipt itself succeeds. A receipt timeout does not submit the transaction again. The browser proved that by pausing Anvil mining, seeing the delayed state, mining the original hash, and reloading into one confirmed purchase.

Provider rejection, a dropped provider during receipt monitoring, an account change before signing, and a wrong network are covered by the service tests. The wallet harness covers connection rejection, account change, an unsupported network, a rejected switch, a successful switch, and disconnect. That harness is not MetaMask.

## Phase 4A

| ID | Result | Why |
|---|---|---|
| P4A-01 | PASS | AT-01 through AT-11 passed after the dev server was available |
| P4A-02 | PASS | Electric Dream palette and the demo journeys were kept |
| P4A-03 | PASS | Manifest parsing and readiness tests |
| P4A-04 | PASS | Public writes stay off. A local-anvil flag does not unlock null addresses |
| P4A-05 | PASS | Local lifecycle and the browser used the generated ABIs |
| P4A-06 | PASS | Origin, destination, and coordinator reads use separate clients. The browser read origin version 1 while the wallet was on Ethereum Sepolia. A failed origin read does not clear destination access. The coordinator read was a harness against its own client, not a public Lasna query |
| P4A-07 | PASS | Real `getMembership` tuples were normalized, including version 0 as empty |
| P4A-08 | PASS | Local EIP-1193 only. Account and network are rechecked before a write. A real extension was not installed |
| P4A-09 | PASS | Purchase, renewal, revocation, resync, withdrawal, and arcade calls go through `createLiveService` |
| P4A-10 | PASS | A reverted simulation does not call the wallet. Wallet rejection returns rejected and does not confirm |
| P4A-11 | PASS | Confirmation, repricing, unrelated replacement, cancellation, timeout, and a missing receipt are distinct. Cancellation is not a purchase. Repricing of `purchasePass` itself was not possible on Anvil, as noted above |
| P4A-12 | PASS | Pending records are scoped by account and deployment. Reload reconciles a mined hash and does not submit another one |
| P4A-13 | PASS | AT-09. Public live copy is unchanged |
| P4A-14 | PASS | Origin purchase did not open `hasAccess` before the local callback |
| P4A-15 | PASS | Derivation tests. The destination stayed active in Studio after origin revocation until the callback |
| P4A-16 | PASS | Local purchase from the service and from Checkout |
| P4A-17 | PASS | Local renewal to version 2, then a separate destination callback |
| P4A-18 | PASS | Resync was sent. Issuer revoke was sent. Unauthorized revoke and withdrawal were rejected. Crystals remained |
| P4A-19 | PASS | Standard and premium balances came from `getResourceBalance` |
| P4A-20 | PASS | Local Studio reads the issuer from the deployment, confirms revocation, resyncs, reads proceeds, and withdraws. Public Studio still says publication is unavailable |
| P4A-21 | PASS | The browser journey used the application routes against Anvil. The callback was `anvil_impersonateAccount` on the mock proxy |
| P4A-22 | PASS | Eight viewports for landing, explore, details, checkout, my passes, applications, arcade, studio, settings, and developers. Developers no longer overflows. Live settings and disconnected checkout are labeled as local or unavailable |
| P4A-23 | PASS | `npm test` |
| P4A-24 | PASS | 82 Foundry tests |
| P4A-25 | PASS | Production build passed. Phase 4B remains the deployment handoff and is not started |

Score: 25/25. Partial items are not counted as pass. None of these 25 are partial.

The local callback is not Reactive Omni. The injected provider is not a wallet extension. Anvil addresses were not written into `deployments/manifest.json`.

## Phase 4B

Not 15/15. The original file recorded 0/15 BLOCKED and did not name fifteen IDs. Current judgment, from the activation checklist:

| Check | Status | Basis |
|---|---|---|
| Manifest addresses and lifecycle hashes | PASS | `deployments/manifest.json` matches the receipts read on 5 December 2026 |
| Subscription proof | PASS | `rnk_getFilters` filter `0xc222a8e1…` Active |
| Funding | PARTIAL | Both deposits confirmed, debts 0, remaining system credit not readable |
| Purchase-to-premium lifecycle | PASS | One causal chain. Renewal and revocation were not part of it |
| Bytecode and source verification | PARTIAL | Getters match. Bytecode was not diffed. `sourceVerified` is false |
| Public reads separated from writes | PASS | `LIVE_WRITES_AUTHORIZED` is false. `contractsConfigured()` is false |
| Public checkout | BLOCKED | Not authorized. The page does not broadcast |
| Wallet connection, network switch, recovery on public routes | NOT TESTED | Phase 4A covered the local provider. This session did not drive MetaMask through the public pages |
| Renewal, revocation, resync from the product | NOT TESTED | Left off so the only working destination membership stays intact |
| Responsive live copy | PARTIAL | Headless Chromium at 390px and 320px. No horizontal overflow on live explore or developers. Not a physical device |

## Verdict

PHASE 4A COMPLETE. PHASE 3B CRITICAL LIVE MECHANISM VERIFIED. PHASE 4B PARTIAL — CRITICAL BLOCKERS REMAIN.

Public checkout stays disabled until a separate authorization and until the untested public wallet journey is actually run.
