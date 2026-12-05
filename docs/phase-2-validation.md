# Phase 2 validation

Commands were run in the contract workspace on 2026-12-05. Figures below are those runs, not targets.

## Toolchain

- Forge `1.10.1` (commit `7c15a1dd0ca75f2b4d6d7961ac55aacbe5cf6378`)
- Solc `0.8.29`
- forge-std `v1.11.0`
- OpenZeppelin Contracts `v5.4.0`
- reactive-lib-omni `3ade0dcf1d27e67e5783ef807e73a1b9e0c0cce8`
- Slither: not installed. No static-analysis report.

Network constants were checked against `https://dev.reactive.network/origins-and-destinations` and the installed library:

| Item | Value |
|---|---|
| Base Sepolia chain id | 84532 |
| Base Sepolia callback proxy | `0x476F44b11F5C942c58f4c8E3d0300E5710743585` |
| Ethereum Sepolia chain id | 11155111 |
| Ethereum Sepolia callback proxy | `0xAa14d9Cd0f788Ca23d11805986C1d8bd035D23b4` |
| Reactive Lasna chain id | 5318007 |
| Lasna RPC | `https://lasna-rpc.rnk.dev/` |
| System contract | `0x8888888888888888888888888888888888888888` |

No transaction was broadcast to those networks.

## Commands

```text
forge build
forge test
forge test --gas-report
forge coverage --report summary --fuzz-runs 32 --no-match-test "invariant_"
forge fmt
forge script script/DeployRegistry.s.sol            # Anvil chain 31337, no --broadcast
forge script script/DeployRegistry.s.sol            # chain id 1, reverted UnexpectedChain(1)
forge script script/DeployAccessController.s.sol    # local proxy, no --broadcast
forge script script/DeployArcade.s.sol              # no --broadcast
forge script script/DeployFeasibility.s.sol --sig "deployOrigin()"
```

`forge test` result: 8 suites, 57 tests passed, 0 failed, 0 skipped.

Fuzz: 256 runs each on the membership and access fuzz tests. Invariant: 32 runs, depth 16, 512 calls, 0 reverts. Invariants that passed: version monotonicity, revocation watermark, resource honesty, proceeds backed by balance, unauthorized premium.

The coverage command skipped the invariant suite, so `test/invariant/EtherPassInvariant.t.sol` is 0% in that table. Production line coverage in the same report:

| File | Lines |
|---|---|
| `src/MembershipRegistry.sol` | 100% (101/101), statements 93.98%, branches 77.14% |
| `src/AccessController.sol` | 100% (39/39), branches 100% |
| `src/EtherArcade.sol` | 100% (15/15), branches 100% |
| `poc/reactive-omni/FeasibilityReactive.sol` | 100% lines, branches 16.67% |

Deployment scripts are 0% in `forge coverage` because they are not unit tests. They were simulated with `forge script`.

## Gas medians

| Function | Median | Max in that report |
|---|---:|---:|
| `purchasePass` | 151370 | 151370 |
| `renewPass` | 58109 | 58109 |
| `revokePass` | 47768 | 47978 |
| `applyMembershipUpdate` | 30941 | 93334 |
| `hasAccess` | 5000 | 7110 |
| `generateStandard` | 36664 | 45214 |
| `generatePremium` | 30327 | 55320 |

## Deployment simulations

Local Anvil simulations completed for the registry, access controller, arcade, and POC origin emitter. Chain id 1 reverted `UnexpectedChain(1)`. `--broadcast` was not passed. Dry-run artifacts were deleted so a simulation address would not be left behind. `deployments/manifest.json` remains `not-deployed` with null addresses.

## Not done

- No funded testnet signer.
- No Base Sepolia, Lasna, or Ethereum Sepolia transaction.
- No live Reactive callback.
- Slither was not available.
- Callback gas through the official proxy was not measured.
