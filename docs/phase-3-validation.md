# Phase 3 validation

Local implementation is tested. Public testnet deployment and live lifecycle were not executed.

## Commands

| Command | Result |
|---|---|
| `forge fmt --check` | pass |
| `forge build` | pass, solc 0.8.29 |
| `forge test` | 82 passed, 0 failed, 0 skipped |
| `cast keccak` of `MembershipUpdated(address,uint256,uint256,bool,uint256)` | `0xd8e0bf88cc5afdd5d2cbc088377fa4f250330b0bdcbc7573eeeb9d51c23ee6b4` |
| `cast sig` of `applyMembershipUpdate(address,address,uint256,bytes32,uint256,bool,uint256)` | `0xff5981a7` |
| `node scripts/etherpass-preflight.mjs` | three chain ids matched, three official contracts have code, signer absent |
| Anvil chain 31337 script broadcast | registry, coordinator, controller, arcade, and configureDestination succeeded. Activation reverted with no system code. Not recorded in the manifest |
| Anvil chain 1 `DeployCoordinator` | reverted `UnexpectedChain(1)` |
| `node --test src/contracts/abi-shape.test.ts` | 3 passed, 0 failed |
| `npm test` | platform passed, node passed, exit 0 |
| `npm run typecheck` | pass |
| `npm run build` | pass. No frontend route or checkout code was changed |
| Slither | not installed. Not claimed |
| `forge coverage` | not re-run for this phase. Phase 2 line coverage is not reused as a Phase 3 claim |

Fuzz profile: 256 runs. Existing invariant profile: 32 runs, depth 16. The existing EtherPass invariant test still passed. Coordinator properties were checked with unit tests and `CoordinatorFuzzTest`, not with a new invariant handler.

The system contract and callback proxy in Foundry are mocks etched or deployed in the test. Those tests are not Lasna or Sepolia transactions.

## Local acceptance

| ID | Status | Evidence |
|---|---|---|
| P3-01 | PASS | Coordinator compiles against reactive-lib-omni `3ade0dcf` |
| P3-02 | PASS | `test_onlySystemCanReact`, fuzz `testFuzz_onlySystemReacts` |
| P3-03 | PASS | Immutable registry. Wrong chain and registry skip without a callback |
| P3-04 | PASS | Payload test decodes a real topic and `0xff5981a7` |
| P3-05 | PASS | `test_malformedLogsDoNotRevertOrRequest` |
| P3-06 | PASS | Operator-only one-time destination. Gas bounds. Unauthorized caller |
| P3-07 | PASS | Full payload decode, not only a request count |
| P3-08 | PASS | First encoded address is `address(0)`. Harness overwrites it before delivery, matching the proxy |
| P3-09 | PASS | Same log does not request twice. Two logs in one transaction hash stay distinct |
| P3-10 | PASS | Resync log with the same version requests another callback |
| P3-11 | PASS | Reverting `requestCallbackV_1_0` leaves `processedLog` false. A later request succeeds |
| P3-12 | PASS | Out-of-order delivery keeps the revocation. Existing AccessController tests still pass |
| P3-13 | PASS | `test_purchaseReachesPremiumOnlyAfterAuthenticatedCallback` credits 50 |
| P3-14 | PASS | Renewal, revocation, expiration, and withheld-callback resync tests |
| P3-15 | PASS | Scripts chain-guarded. Anvil configure and reuse. Preflight. Activation on Anvil is blocked by missing system code, which is the correct local outcome |

## Public testnet acceptance

The table below was reconciled on 5 December 2026 from Base Sepolia, Ethereum Sepolia, and Reactive Lasna receipts and getters. An earlier same-day read, before those transactions, correctly recorded every row as BLOCKED. Local Foundry tests are not counted as these public operations.

| ID | Requirement | Status |
|---|---|---|
| P3-16 | MembershipRegistry actually deployed on Base Sepolia | PASS |
| P3-17 | EtherPassCoordinator actually deployed on Reactive Lasna | PASS |
| P3-18 | AccessController and EtherArcade actually deployed on Ethereum Sepolia | PASS |
| P3-19 | Required execution and callback funding verified | PARTIAL |
| P3-20 | Actual Reactive subscription independently verified as active | PASS |
| P3-21 | Real origin purchase triggers actual Reactive execution | PASS |
| P3-22 | Actual authenticated destination callback activates access | PASS |
| P3-23 | Ether Arcade premium generation succeeds on-chain | PASS |
| P3-24 | Membership renewal synchronizes autonomously | NOT TESTED |
| P3-25 | Membership revocation synchronizes autonomously | NOT TESTED |
| P3-26 | Premium generation is denied after destination revocation | NOT TESTED |
| P3-27 | Previously generated resources remain intact | NOT TESTED |
| P3-28 | Actual deployment and lifecycle references recorded | PASS |

Score: 8 PASS, 1 PARTIAL, 4 NOT TESTED. This is not 13/13. Phase 3B is not complete.

P3-19 is partial because `depositTo` of 1 lREACT to the system contract and 0.015 ETH to the official Sepolia callback proxy succeeded, both debts read 0, and one callback executed. The remaining system credit is not exposed by a public getter, so leftover reserve is not an exact number.

P3-27 is not tested. The signer’s crystal balance is 50, and that balance was not revoked or spent again. Preservation after revocation was not executed.

Verified records, not source verification:

| Item | Value |
|---|---|
| MembershipRegistry, Base Sepolia 84532 | `0x0295EB5b01EccB010b784429a28d50E4260D61cA` |
| Registry deployment | `0xcfc385dbee79795ac9be5247c8def7396abf5b5891051bd688a45fa4a7322174` block 67565766 |
| EtherPassCoordinator, Lasna 5318007 | same CREATE address, different bytecode |
| Coordinator deployment | `0x883f4d01098e3da82cfa221642a073365eac622cfcf883a99e370084f97770ae` block 9977247 |
| AccessController, Ethereum Sepolia 11155111 | `0x3Ddf48999F26C7Da9caBC37658601ab6e90fB4c8` |
| Controller deployment | `0xfbe7dcab8987ccb87121d87b816dfc0badf2d6ff08f859605ebda89ac0778a0a` block 12273085 |
| EtherArcade | `0x241B6815a3A2d4746a736CB9c4bBF287DCd23144` |
| Arcade deployment | `0xe3de4c971240812a52b807a6dcdf44265b26d7e79e163a28bfdef5317a3d1607` block 12273088 |
| Origin purchase | `0x61b26bf23284c730fae08010e4202902e291d57dafce49c22cb0eee5b461eef6` |
| Reactive execution | `0xa2aee4bba9bd400826dddd81e0f0b009f233b02bdd8570530a3b25af3926b8f9` |
| Destination callback | `0xf3df5309f20e402bd71fed36b7c18427f57ebdfcf2b47c1766ad3fe1c63d8108` |
| Premium generation | `0x5adddb28e2544c001c470e9791f6d2832b9c51fcd6e2874d4435ed19fda1312c` |
| Filter | `0xc222a8e11560b5c29e11cf92959b663a`, Active |
| Crystals | 0 before the only generation log, 50 after, increment 50 |
| `hasAccess` for the signer | true |
| `hasAccess` for `0x0000000000000000000000000000000000000001` | false |
| Founders price / duration | 0.001 ETH / 2,592,000 seconds |
| Callback gas limit | 1,000,000 |
| Source verified | false on all four |

The purchase outer transaction is an EIP-7702 `redeemDelegations`. The member in `MembershipUpdated` is the funded signer, and `proceedsOf` is 0.001 ETH. The callback transaction is from the Reactive relayer to the official proxy `0xAa14d9Cd0f788Ca23d11805986C1d8bd035D23b4`.

Wallet balances read again with these results, nonce in parentheses: Base 0.004992212074753529 ETH (2), Ethereum Sepolia 0.004998422515496528 ETH (5), Lasna 0.9140016 lREACT (4). Contract `address(this).balance` is not the reserve. Both debts are 0.

## Gas

Direct Foundry measurements are test-call gas, not official proxy gas.

| Call | Observed |
|---|---|
| Valid `react` test | 202,094 gas for the whole test, including setup already paid in `setUp` |
| Authenticated `applyMembershipUpdate` test | 139,725 gas for the whole test |
| Prior Phase 2 note | median about 30,941 and max 93,334 for the destination call itself |

Callback gas is configured at 1,000,000 because the documented minimum is 100,000 and proxy overhead was not measured. Do not describe 1,000,000 as verified live usage.

Anvil deployment gas is in `docs/testnet-deployment.md`. It is not a public-network quote.
