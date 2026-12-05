# Frontend validation

Updated 4 December 2026 after the Phase 1 acceptance run. The narrative report is [phase-1-acceptance-report.md](phase-1-acceptance-report.md). This file records what was executed.

## Browser, demo service

Playwright drove isolated contexts against the dev server and the production preview. No wallet extension was installed. Premium checks click the enabled button and assert the service message. They do not treat a disabled button as proof.

Verified in the browser:

- Origin membership is recorded before destination access exists. Standard generation adds 10 crystals. Premium generation adds nothing until the sync operation is applied, then adds 50.
- Reload, a second context, and a still-pending sync restore the same version, expiry, and balance without a second membership.
- Renewal updates origin immediately and destination only after sync. A repeated click does not create a second renewal. An expired membership renews from the current demo clock.
- Members do not see revoke. After the issuer’s revocation sync applies, premium stops and existing crystals remain. A stale activation does not undo a newer revocation.
- Failed and delayed syncs stay distinct across reload. Retry does not duplicate the membership. A failed renewal or revocation leaves the last valid destination entitlement in force until retry succeeds.
- Premium works before expiry, fails at the exact timestamp, and stays failed after a 31-day jump and a reload. The production failure of the old one-second control is fixed. The control is now 30 seconds before expiration. Exact expiry is unchanged.
- Demo guest does not inherit the member pass, permission, crystals, or a pending sync.
- Live mode hides demo ownership, refuses purchase and premium minting, and invents no transaction hash. Demo state is still there after switching back.
- Landing simulation does not write or erase `etherpass-demo-v1` memberships.
- Corrupt demo and session storage recovers instead of leaving the banner on “loading”.
- Unknown routes render the EtherPass not-found page. One 404 is logged for that request.

## Engine tests, not a substitute for the browser

`src/domain/engine.test.ts` and `src/contracts/abi-shape.test.ts`: 15 passed, 0 failed. They cover price and duration validation, closed destination access, duplicate purchase, account isolation, renewal math, linger-then-deny, obsolete updates, delay/fail/retry (including failed renewal while destination stays confirmed), rejected checkout, premium denial, studio publish, corrupt snapshots, and live `NOT_CONFIGURED`.

A direct unauthorized revoke call is asserted in the engine test. The browser asserts that the member never gets the control.

## Visual

64 acceptance screenshots under `docs/design/screenshots/acceptance/`, eight viewports from 320×640 to 1920×1080, eight pages each. The landing rerun waited for the canvas: `canvas=1`, CSS fallback string absent. Banner contrast 8.55:1. No horizontal overflow. Production smoke shots are `screenshots/app-builder-built.png` and `screenshots/app-builder-built-mobile.png`. That smoke samples the canvas after about one second, so it still reports `hasCanvas: false` even though the later acceptance shot has a canvas. Both smoke viewports returned HTTP 200 with no console errors and no baseline divergence.

## Commands

- `npm run typecheck`: pass.
- `npx eslint . --max-warnings 0`: pass. OpenZeppelin and Foundry output are ignored, not lint-rule-disabled.
- `npm run build`: pass.
- `@tanstack/react-start`: 1.168.60.
- `node --test 'scripts/**/*.test.mjs'`: 197 tests, 189 pass, 8 fail. The failures are platform PWA fixtures expecting template titles while the site title is `etherpass`. `npm test` stops at that suite, so it does not reach the 15 domain tests unless those are run directly.

## Not claimed

- No injected wallet, so connect, reject, switch-network, balance, and wallet account switching were not executed.
- No transaction was broadcast. Live contract addresses are unset.
- No Lighthouse score.
- Phase 2 contracts and the local Reactive proof were not validated by this frontend pass.
- The builder still repeats a validation sentence in the issue list and the status line (P3).
