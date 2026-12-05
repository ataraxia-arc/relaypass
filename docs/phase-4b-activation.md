# Phase 4B activation

Phase 4A local integration remains complete. One public purchase-to-premium lifecycle is verified. `LIVE_WRITES_AUTHORIZED` stays false until a separate authorization. Do not treat the deployment approval as that authorization.

Done:

1. `deployments/manifest.json` records the four public addresses, deployment transactions, and the verified lifecycle hashes. No Anvil address is in that file.
2. `subscription.status` is `verified` from `rnk_getFilters`, not from `subscriptionIntended`.
3. `fundingVerified` records the two `depositTo` transactions and zero observed debt. Remaining system credit is not readable, so this is not an exact capacity number.
4. `lifecycleVerified` records one origin purchase, one Reactive execution, one official-proxy callback, and one premium generation of 50 crystals.
5. Public getters match the intended wiring. On 5 December 2026 the four deployed runtime bytecodes matched the Foundry artifacts after zeroing immutable slots and stripping compiler metadata. Creation bytecode and constructor arguments matched the deployment transaction inputs. Explorer source verification is still false.
6. `LIVE_WRITES_AUTHORIZED` stays false. Public explore, details, checkout, My Passes, and Arcade can read. They do not submit a purchase or `generatePremium`. Premium can be simulated from Ether Arcade and remains unactivated. Writes are also split by operation in `src/config/operations.ts`; every public operation is false.

Not done:

7. A normal wallet has not completed purchase, destination observation, and premium generation from the public routes in this session. The dedicated signer already did that through `/ops/phase-3b`.
8. Refresh, renewal, and issuer revocation on the public frontend were not executed. The demonstration membership was not revoked.

Phase 4B is not 15/15. The repository’s original note said 0/15 BLOCKED and did not name fifteen separate IDs. Against the activation checklist above, items 1–4 pass with the funding caveat on item 3, item 5 is partial, and items 6–8 are intentionally not complete. A headless Chromium check at 390px and 320px confirmed the live read-only pages and that demonstration search still returns Night Circuit after switching back. That was not a physical phone, and it did not connect MetaMask.

If any later check fails, leave writes disabled.

## Wallet reconciliation, 5 December 2026

Balances read again: Base `4992212074753529` wei, Ethereum Sepolia `4998422515496528` wei, Lasna `914001600000000000` wei. Signer nonce is 2, 5, and 4. Debts on the system contract and the Sepolia proxy are 0. Contract balances are 0. That is not remaining credit.

The Sepolia drop from `29961853200363288` wei is exactly the AccessController deploy fee, the EtherArcade deploy fee, the 0.015 ETH `depositTo`, its fee, and the premium fee. The Base drop from 0.006 ETH is the registry deploy fee, its L1 data fee, and the 0.001 ETH membership payment. The Lasna drop from 2.1 lREACT is the coordinator deploy, `configureDestination` `0xe7cc1c21a378e81cc9465b3ae6a302c929f2bbdb68cb95910acd43e94c2a925c`, the 1 lREACT deposit, activation, and those fees.

The Base account code is still the EIP-7702 designator `0xef0100` plus `0x63c0c19a282a1b52b07dd5a65b58948a07dae32b`. Sepolia and Lasna have no code. The purchase outer sender was `0xb01caea8c6c47bbf4f4b4c5080ca642043359c2e`, value 0, type `0x4`. The membership beneficiary and the 0.001 ETH proceeds are the dedicated signer. The delegation was not cleared.

Callback capacity stays unknown. Renewal and revocation stay not tested. The demonstration membership was not revoked. Its origin membership is active, `hasAccess` is true, and the crystal balance is 50. A further `generatePremium` simulation succeeded at 40,190 gas and was not sent.

## Demonstration premium, prepared and not yet signed

`LIVE_WRITES_AUTHORIZED` remains false. Public purchase, renewal, revocation, resync, withdrawal, and standard generation remain false. The dedicated member `0x7ccD0278e50E2aB1DD54021AE370f26ECDB210Ef` may sign one `generatePremium` from Ether Arcade. A confirmed or pending record in that browser closes the button. The transaction had not been broadcast when this note was written. A non-entitled address still fails `hasAccess`, and its premium simulation reverts. That denial was not submitted.


