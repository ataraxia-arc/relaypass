# EtherPass Phase 1 acceptance report

Date: 4 December 2026, remediation pass.  
Scope: the EtherPass frontend, its automated tests, and a regression check of the existing Phase 2 contracts. Phase 3 was not started. No contract was deployed and no transaction was broadcast.

## Score

12 of 12 acceptance tests passed.  
AT-12 is PASS.  
No unresolved P0 or P1 product defects.

Verdict: **READY FOR PHASE 3 PLANNING.** This document is not a mainnet or Reactive Network deployment record.

## Results

| ID | Acceptance test | Final status | Verification method |
| --- | --- | --- | --- |
| AT-01 | Purchase and pre-sync access | PASS | Playwright on the dev server and again on the production preview. |
| AT-02 | Destination activation | PASS | Same journeys. Sync waited until `applied`. |
| AT-03 | State persistence | PASS | Reload, second context, pending sync across reload, corrupt storage. |
| AT-04 | Renewal synchronization | PASS | Active renewal, expired renewal, in-flight second click rejected. |
| AT-05 | Authorized revocation | PASS | Member has no revoke control. Issuer revoke, linger, then denial. |
| AT-06 | Failed and delayed synchronization | PASS | Fail, delay, retry, failed renewal, failed revocation. |
| AT-07 | Expiration enforcement | PASS | Dev journey and production preview. Premium stops at expiry. |
| AT-08 | Account isolation | PASS | Demo member and demo guest. Pending sync stayed with the member. |
| AT-09 | Demo/live mode isolation | PASS | Live mode with no injected wallet. No invented hash. |
| AT-10 | Navigation and interactions | PASS | Dev and production preview, including a single copy of each builder error. |
| AT-11 | Responsive and visual quality | PASS | Dev server only. 64 screenshots. Scene state `ready`, canvas present, CSS fallback absent. |
| AT-12 | Production build and automated tests | PASS | `npm test`, typecheck, lint, domain, ABI, Foundry, build, and production smoke. |

Dev journeys: [docs/testing/test-results/phase1-acceptance.json](docs/testing/test-results/phase1-acceptance.json).  
Production journeys: [docs/testing/test-results/phase1-production.json](docs/testing/test-results/phase1-production.json). AT-01 through AT-10 passed. AT-11 is NOT TESTED there because the screenshot matrix is dev-only. That command exits 1 only because the script treats `NOT TESTED` as not `PASS`. It is not a product failure.

## Later re-run

On 4 December 2026 the same dev-server acceptance command was run again after the Phase 4A remediation. AT-01 through AT-11 passed. One earlier attempt timed out on the hero scene because the dev server stopped during a combined validation process. That was not an assertion change. The isolated rerun passed, as did the wallet harness and the scene-readiness check.

## Root cause of the eight original platform failures

The injector was behaving as designed. `normalizeHeadContext` defaults `cwd` to the process working directory. The eight tests called it without an isolated root, so they read this app's [src/lib/og/site.json](src/lib/og/site.json) (`title: etherpass`, `card: custom`) and [public/og.jpg](public/og.jpg).

Site title outranks the document title, the host slug, and the `appName` argument. A card file on disk also stamps `card=custom`, so placeholder-card assertions received `/og.jpg` instead of `og.grok.me`.

That is application branding leakage into generic fixtures, not a broken PWA injector and not an outdated assertion. The eight tests still expect `Hello World`, `Wild Race`, `Solo`, `Cats & Dogs`, and the placeholder card. They now pass an empty temporary `cwd`. Branded production behavior is covered separately in [scripts/etherpass-brand.test.mjs](scripts/etherpass-brand.test.mjs): site title wins, and the custom card is used.

The eight tests were:

- platform chrome overwrites share-card metas and always sets og:title
- published grok.me slug is still a title fallback
- emits og:image for a public host and prefers a custom card
- placeholder og:image appends site.color when it is 6-digit hex
- document title entities are not double-escaped on og:title
- injects into documents with no head element
- streaming injector matches `</HEAD>` case-insensitively
- uses the app name in the injected title tag

## Automated commands

| Command | Result |
| --- | --- |
| `npm test` | Exit 0. Platform suite ran, then the node suite. A failure in one no longer hides the other. |
| `npm run test:platform` | 200 tests, 200 passed, 0 failed, 0 skipped. |
| `npm run test:domain` | 13 passed, 0 failed, 0 skipped. |
| `npm run test:abi` | 2 passed, 0 failed, 0 skipped. |
| Node suite inside `npm test` | 74 passed, 0 failed, 0 skipped. Includes domain, ABI, and the existing lib tests. |
| `npm run typecheck` | Exit 0. |
| `npx eslint . --max-warnings 0` | Exit 0. |
| `npm run build` | Exit 0. Client, SSR, and Nitro output. Pre-existing size note: the lazy Ether Pass chunk is large. |
| `@tanstack/react-start` | 1.168.60. No security upgrade required. |
| `forge test` in `contracts/` | 57 passed, 0 failed, 0 skipped. Fuzz runs 256. Invariant runs 32. No contract file was edited. |
| `node scripts/phase1-acceptance.mjs` | Exit 0. AT-01–AT-11 PASS. |
| `node scripts/phase1-acceptance.mjs --production` | AT-01–AT-10 PASS. AT-11 NOT TESTED (dev-only matrix). Exit 1 for that recorded skip only. |
| Dev smoke | HTTP 200, no console or page errors, no overflow, no brand warning. `hasCanvas: true`. Product scene `ready`, canvas present, fallback absent. |
| Production smoke vs that dev verdict | Same scene result. `divergesFromBaseline: false`. No brand or auth warning. |
| `node scripts/scene-readiness.mjs` | Passed on dev and on the production preview. |
| `node scripts/wallet-harness.mjs` | Passed against a mocked EIP-1193 provider. Not a browser extension. |

Independent commands: `npm run test:platform`, `npm run test:domain`, `npm run test:abi`, `npm run test:browser`, `npm run test:scene`, `npm run test:wallet`.

## What changed in this remediation

### Builder validation

Saving an invalid draft used to print the first issue in the list and again as the status line, because `saveDraft` returns `issues[0]` as `message`. The list is the only copy of each field sentence. The status line is now a separate recovery instruction: "Correct the highlighted fields, then save the draft again." Field errors use `role="alert"`, `aria-invalid`, and `aria-describedby`. Save stays a real submit button. AT-10 asserts the name and description sentences each appear once.

### Ether Pass scene

The one-second smoke sample was a race with the lazy chunk, not a missing scene. The hero exposes `data-scene-state` of `pending`, `ready`, or `fallback`, and removes the CSS fallback only when the canvas is mounted. The platform smoke waits up to 8 seconds for `ready` or `fallback` instead of a fixed one-second sleep. Lazy loading is still on.

Where WebGL works, both the dev smoke and the production smoke recorded `ready`, one canvas, and no fallback. A harness that forces `getContext` to return null recorded `fallback`, no canvas, and a usable Launch control. Reduced motion recorded `data-motion="reduced"`, a ready canvas, and `animation-name: none` on `.flow-path`. Holding the scene chunk showed the heading and Launch control while the state was still `pending`. No page errors on those paths.

`hasCanvas` is now true. The brand gate still receives `brandCanvas: false`, because this canvas is the product pass, not a game. No `x:game` type or X feed banner was added.

### Wallet harness

[scripts/wallet-harness.mjs](scripts/wallet-harness.mjs) installs a page-local EIP-1193 provider named as a harness, not MetaMask. Public RPC hosts are answered in the test process. Covered: missing provider, connection rejection, connect, account change, unsupported chain, rejected switch, successful switch to Base Sepolia, disconnect, and a mocked 1 ETH balance. Requested methods were `wallet_requestPermissions`, `eth_accounts`, `eth_chainId`, `wallet_switchEthereumChain`, and `wallet_revokePermissions`. No `eth_sendTransaction`, `personal_sign`, or typed-data signature was requested. No seed phrase or private key was used. Live purchases stayed unavailable.

This is not verification of a real wallet extension.

## Files modified

- [scripts/grok-pwa-plugin.test.mjs](scripts/grok-pwa-plugin.test.mjs) — isolated fixture root for the eight generic cases
- [scripts/etherpass-brand.test.mjs](scripts/etherpass-brand.test.mjs) — branded production assertions
- [scripts/run-test-suites.mjs](scripts/run-test-suites.mjs) — `npm test` runs every node suite and still fails if any suite fails
- [package.json](package.json) — `test`, `test:platform`, `test:domain`, `test:abi`, `test:scene`, `test:wallet`
- [src/pages/studio.tsx](src/pages/studio.tsx) — one copy of each builder error
- [src/components/three/hero-canvas.tsx](src/components/three/hero-canvas.tsx) — observable scene state
- [scripts/browser-smoke.mjs](scripts/browser-smoke.mjs) — bounded scene wait; game-brand flag ignores the product canvas
- [scripts/scene-readiness.mjs](scripts/scene-readiness.mjs)
- [scripts/wallet-harness.mjs](scripts/wallet-harness.mjs)
- [scripts/phase1-acceptance.mjs](scripts/phase1-acceptance.mjs) — scene readiness and single-error assertions
- This report

Not modified: `MembershipRegistry.sol`, `AccessController.sol`, `EtherArcade.sol`, Foundry config, dependency pins, ABIs, permission ids, deployment manifest, and Phase 3 handoff docs.

## Remaining limitations

- No real MetaMask or other injected extension was present. Wallet behavior above is mocked.
- Live contract addresses are still unset. Live writes stay unavailable. No broadcast.
- The production acceptance command exits 1 because AT-11 is intentionally not part of that run. The dev AT-11 run passed.
- Phase 2 was re-tested with `forge test` only. Slither, mainnet, and a live Reactive callback were not run.
- Phase 3 was not implemented.
