# Regression summary

4 December 2026. Phase 1 acceptance only. Phase 2 was not re-run.

## Browser

| Run | Target | Result |
| --- | --- | --- |
| `node scripts/phase1-acceptance.mjs` | Dev server | AT-01–AT-11 PASS. AT-11 canvas check in this file was too early (`canvas=0`). |
| `node scripts/phase1-acceptance.mjs --production` | Production preview | AT-01–AT-06, AT-08–AT-10 PASS. AT-07 FAIL. AT-11 NOT TESTED. |
| `node scripts/phase1-acceptance.mjs --production --only=AT-07` | Production preview, after the 30-second clock control | AT-07 PASS. |
| `node scripts/phase1-acceptance.mjs --only=AT-11` | Dev server, after waiting for the canvas | AT-11 PASS. `canvas=1`, fallback absent, 64 screenshots, no overflow. |

JSON:

- `docs/testing/test-results/phase1-acceptance.json`
- `docs/testing/test-results/phase1-production.json`
- `docs/testing/test-results/phase1-production-rerun.json`
- `docs/testing/test-results/phase1-acceptance-rerun.json`

Failure images from earlier attempts remain next to those files (`AT-02.png`, `AT-03.png`, `AT-07.png`, `AT-08.png`, `AT-09.png`, `AT-10.png`, `AT-11.png`). They are not the final status. The final AT-07 image is the production failure before the clock fix. The successful retest did not need a new shot.

Isolated browser contexts were used. Demonstration data outside those contexts was not cleared.

## Commands

| Check | Outcome |
| --- | --- |
| `npm run typecheck` | Pass |
| `npx eslint . --max-warnings 0` | Pass, with vendor contract trees ignored |
| Domain + ABI tests | 15 pass, 0 fail |
| `node --test 'scripts/**/*.test.mjs'` | 197 tests, 189 pass, 8 fail, 0 skipped |
| `npm run build` | Pass. Lazy Three chunk size warning only. |
| Production smoke vs dev baseline | Pass. No new console errors, no overflow, no baseline divergence. `hasCanvas` false at the one-second sample. |

`@tanstack/react-start` is 1.168.60.

## Product fixes covered by the retests

- Retry when the latest sync failed even if an older destination entitlement is still usable. AT-06.
- Corrupt session JSON no longer sticks on loading. AT-03.
- Empty studio submit reaches the validation list. AT-10.
- Issuer address no longer overflows at 320px. AT-11.
- “Before expiration” is 30 seconds, so a production page load does not consume the window. Production AT-07.

## Not regressions

The 8 `grok-pwa-plugin` failures compare injected `og:title` with template strings. The injector is using the EtherPass site title. They are pre-existing, not introduced by the clock or retry fixes, and they were not silenced.

## Not in this regression

Injected wallet behavior. Live chain writes. Contract tests. Coordinator proof. Mainnet.
