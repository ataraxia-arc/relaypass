# Phase 3B reduced-budget readiness

The opening of this note is the pre-broadcast read on 5 December 2026. No faucet or deployment had been broadcast at that point. The chain-verified result is in “Verified deployment, 5 December 2026”. `LIVE_WRITES_AUTHORIZED` is still false.

Signer checked, public address only:

`0x7ccD0278e50E2aB1DD54021AE370f26ECDB210Ef`

The funding gate was `ETHERPASS_ISSUER_ADDRESS` set to that address, then `node scripts/etherpass-signer-readiness.mjs`. It exited 1. `readyForBroadcast` is false. `broadcast` is `not-authorized`.

## Balances read from the RPCs

| Network | RPC | Chain id | Balance |
|---|---|---:|---:|
| Base Sepolia | `https://sepolia.base.org` | 84532 | 0.006 ETH |
| Ethereum Sepolia | `https://ethereum-sepolia-rpc.publicnode.com` | 11155111 | 0.05 ETH |
| Reactive Lasna | `https://lasna-rpc.rnk.dev/` | 5318007 | 0 lREACT |

The nonce is 0 on all three networks. A wallet display of 0.0058 Base ETH is the same wallet, not a second balance. The node returned exactly 0.006 ETH.

Spot `eth_gasPrice`: Base 0.006 gwei, Ethereum Sepolia 160 wei, Lasna 112 gwei. Ethereum Sepolia base fee at block 12,272,664 was 166 wei. These are not the planning prices. Planning prices remain 1 gwei on Base, 5 gwei on Ethereum Sepolia, and 150 gwei on Lasna.

## Faucet check

Official Lasna faucet page: [Reactive Mainnet and Lasna](https://dev.reactive.network/reactive-mainnet).

| Check | Result |
|---|---|
| Ethereum Sepolia faucet | `0x9b9BB25f1A81078C544C829c5EB7822d747Cf434` |
| Code size | 776 bytes |
| `request(address)` | selector `0x27c78c42`, payable |
| Zero-value call | reverts `Just no` |
| `request(address)` with 0.02 ETH from this signer | `eth_call` returned success. It did not move funds |
| Estimated gas | 25,769 |
| `max_payout()` | 50 ether-units |
| Documented rate | 1 test ETH in, 100 lREACT out |
| Documented cap | do not send more than 5 ETH in one transaction. Amounts above that are documented as lost |
| Other functions | `withdraw(uint256)` and `setMaxPayout(uint256)` are present. Do not call them |

0.02 ETH is under both the documented 5 ETH cap and the on-chain payout cap. The documented output is 2 lREACT. That credit is not in this read. The Sepolia call only accepts the payment. Lasna fulfillment is separate and was not observed.

Gas for this call at the current 166 wei base fee is about 0.0000000043 ETH. At the 5 gwei planning price it is about 0.000128845 ETH. Either figure leaves about 0.0299 ETH on Ethereum Sepolia after a 0.02 ETH payment.

The Base faucet at `0x2afaFD298b23b62760711756088F75B7409f5967` is not the path for this wallet. The written 0.03 ETH payment is larger than the 0.006 ETH Base balance.

## Why the written deployment is not funded

The gate still requires a 0.05 Base ETH acquisition, 0.015 Base ETH left after a Base faucet payment, 0.10 Ethereum Sepolia ETH, 3 lREACT, a 2 lREACT coordinator reserve, a 0.05 ETH controller reserve, and the retention floors. Callback gas stays 1,000,000.

Projected remainders from the gate, before any faucet payment:

| Wallet | After the written reserves and signer-gas estimate |
|---|---:|
| Base Sepolia | 0.006 ETH, already below the 0.015 floor |
| Ethereum Sepolia | -0.005220355 ETH |
| Reactive Lasna | -2.3668058 lREACT |

A completed 0.02 ETH faucet does not repair that. About 2 lREACT cannot pay a 2 lREACT reserve and still deploy, configure, and activate. About 0.0299 Sepolia ETH cannot pay a 0.05 ETH controller reserve. The gate would still exit 1.

## What the balances can pay

These are arithmetic checks against the gas figures in [phase-3b-preflight.md](phase-3b-preflight.md). They are not a broadcast authorization and they do not change the gate.

Base, 0.006 ETH, no faucet payment from this chain:

- Measured registry deploy plus one purchase, renewal, revocation, and resync is about 0.0037 ETH at 1 gwei, including 0.002 ETH of membership value.
- About 0.0023 ETH would remain at that planning price.
- That is enough for that measured sequence only while Base gas stays near the 1 gwei plan. It is not the 0.015 ETH safety floor.

Ethereum Sepolia, about 0.0299 ETH after the 0.02 ETH faucet and its gas:

- Controller deploy, arcade deploy, and one standard plus one premium call are about 0.0052 ETH at 5 gwei.
- About 0.0247 ETH would remain. That cannot fund the 0.05 ETH reserve.
- A 0.015 ETH reserve would leave about 0.0097 ETH with the signer. That is below the 0.03 ETH retention floor.
- At the Sepolia proxy coefficient of 1.1 and 150,000 extra gas, one callback charged for the full 1,000,000 gas limit is about 0.0063 ETH at 5 gwei. A 0.015 ETH reserve is roughly two such charges, not the original 0.05 ETH cushion. Spot gas is far cheaper today. The spot price is not the budget.

Lasna, if the faucet later shows 2 lREACT and not before:

- Deploy, configure, and the 900,000 activation cap are about 0.367 lREACT at 150 gwei.
- Keeping the 0.5 lREACT signer floor leaves about 1.13 lREACT as the largest reserve that still fits. That is not the required 2 lREACT reserve.
- Depositing all 2 lREACT leaves the signer unable to activate.

## Decision

The 0.02 ETH Sepolia faucet call is a valid next funding step. It is not deployment readiness.

Do not deploy MembershipRegistry, EtherPassCoordinator, AccessController, or EtherArcade on this balance. Do not call `depositTo` yet. Do not send the 0.006 Base ETH to the Base faucet.

No broadcast was authorized by this report.

## Re-read after the faucet credit

Read on 5 December 2026 from the public RPCs for `0x7ccD0278e50E2aB1DD54021AE370f26ECDB210Ef`. This environment did not send the faucet. The Lasna balance is the proof the credit arrived.

| Network | Balance |
|---|---:|
| Base Sepolia | 0.006 ETH (`6000000000000000` wei) |
| Ethereum Sepolia | 0.029961853200363288 ETH (`29961853200363288` wei) |
| Reactive Lasna | 2.1 lREACT (`2100000000000000000` wei) |

`node scripts/etherpass-reduced-readiness.mjs` exited 0. `deploymentReady` is true. `faucetSupported` is false. Another 0.02 ETH conversion is not supported. Spot gas was Base 6,000,000 wei, Ethereum Sepolia 318,139 wei, and Lasna 112 gwei. The budget still uses the planning floors when they are higher: 1 gwei, 5 gwei, and 150 gwei. One full callback remains 0.006325 ETH. One capped reactive execution remains 0.15 lREACT.

`node scripts/etherpass-signer-readiness.mjs` still exits 1. The conservative gate is unchanged: Base is below 0.015 and 0.05, Ethereum Sepolia is below 0.10, and 2.1 lREACT is below 3. `readyForBroadcast` is false. `broadcast` is `not-authorized`.

This paragraph is the pre-broadcast state and is superseded by the verified section below. No transaction had been broadcast yet. `deployments/manifest.json` was still not deployed. `LIVE_WRITES_AUTHORIZED` was false. The signer’s first offered action was Review Registry Deployment.

The reduced profile passed before broadcast. The chain-verified result is in the section below. `LIVE_WRITES_AUTHORIZED` is still false. Public checkout stays off.

## Verified deployment, 5 December 2026

No further transaction was broadcast from this environment. The contracts, filter, purchase, callback, and premium generation were read back. Renewal, revocation, post-revocation denial, and resource preservation after revocation were not executed.

The signer at `/ops/phase-3b` now derives one lifecycle sentence from those reads. A completed lifecycle says “Autonomous cross-chain membership lifecycle verified.” and does not also say destination activation is still pending. Missing browser storage is filled from the verified manifest hashes so the page does not offer a second registry, deposit, purchase, or premium. Those hashes are still checked against receipts. The page is not linked from the public navigation.

P3-16 PASS. P3-17 PASS. P3-18 PASS. P3-19 PARTIAL. P3-20 PASS. P3-21 PASS. P3-22 PASS. P3-23 PASS. P3-24 NOT TESTED. P3-25 NOT TESTED. P3-26 NOT TESTED. P3-27 NOT TESTED. P3-28 PASS.

PHASE 3B CRITICAL LIVE MECHANISM VERIFIED. Phase 3B is not complete.

## Reduced profile, read again after the signer console

This section is the earlier read, before the Lasna credit. The re-read above replaces the balances.

The conservative gate in `scripts/etherpass-signer-readiness.mjs` is unchanged. With this signer it still exits 1. `readyForBroadcast` is false. `broadcast` is `not-authorized`. Base is 0.006 ETH, Ethereum Sepolia is 0.05 ETH, and Lasna is 0 lREACT.

A separate profile, `assessReducedFunding`, prices one purchase-to-premium lifecycle only. It does not turn on checkout and it does not mark deployment ready from a projection.

Live reads used by that profile:

| Item | Observed |
|---|---|
| Base gas price | 6,000,000 wei. Planning floor 1 gwei is used because it is higher |
| Ethereum Sepolia gas price | 635 wei. Planning floor 5 gwei is used |
| Lasna gas price | 112 gwei. Planning floor 150 gwei is used |
| Sepolia callback proxy | coefficient 1100, extra gas 150,000 |
| Lasna system contract | coefficient 1000, extra gas 100,000 |
| One full callback at the budget price | 0.006325 ETH. The 0.015 ETH reserve covers it |
| One capped reactive execution | 0.15 lREACT. The 1 lREACT reserve covers it |
| Faucet projection | supported. Deployment is not ready |
| Reduced command exit | 1 |

`node scripts/etherpass-reduced-readiness.mjs` printed `faucetSupported: true` and `deploymentReady: false`. A 2 lREACT credit is still only a projection. No faucet transaction was sent from this environment.

At 20 gwei on Ethereum Sepolia the same 0.015 ETH reserve does not cover one full callback. The profile rejects that case. Renewal, revocation, resync, and a second premium are not in this budget.

The signer screen is outside the public application, at `/ops/phase-3b`. It is not in the public navigation. It can prepare the 0.02 ETH `request(address)` conversion for MetaMask, then the deploy and `depositTo` steps, but only after a review. It does not send a transaction by itself. Activation, purchase, and premium stay locked: `subscriptionIntended` is not proof of a Reactive subscription, and `hasAccess` has not been read. The public manifest is still `not-deployed`. `LIVE_WRITES_AUTHORIZED` is still false.

## Public testnet criteria

P3-16 through P3-28 remain BLOCKED. The repository records them as one public group and does not give them separate titles. None were executed. No address, hash, subscription, callback, or premium result is invented here.

| ID | Status |
|---|---|
| P3-16 | BLOCKED |
| P3-17 | BLOCKED |
| P3-18 | BLOCKED |
| P3-19 | BLOCKED |
| P3-20 | BLOCKED |
| P3-21 | BLOCKED |
| P3-22 | BLOCKED |
| P3-23 | BLOCKED |
| P3-24 | BLOCKED |
| P3-25 | BLOCKED |
| P3-26 | BLOCKED |
| P3-27 | BLOCKED |
| P3-28 | BLOCKED |

