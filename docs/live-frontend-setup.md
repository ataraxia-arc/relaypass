# Live frontend setup

Live mode is selectable. It does not submit purchases.

1. Leave `deployments/manifest.json` addresses null until a verified public deployment exists.
2. Do not set a contract address from Anvil, a zero address, or an example address.
3. `LIVE_WRITES_AUTHORIZED` stays false until Phase 4B authorization.
4. Demo mode keeps using browser storage. Live mode does not read that store for ownership, balances, or issuer rights.
5. A connected wallet is the member account. It is not the issuer unless the registry’s issuer matches it, and the contract still checks that.
6. Purchase and renewal require the wallet on Base Sepolia. Arcade calls require Ethereum Sepolia. The app asks for a switch. It does not sign because a switch succeeded.
7. Members do not need lREACT. That balance is the operator’s coordinator reserve.

Public clients, when used, are Base Sepolia `https://sepolia.base.org`, Ethereum Sepolia `https://ethereum-sepolia-rpc.publicnode.com`, and Lasna `https://lasna-rpc.rnk.dev/`. Reads are chain-specific. They do not follow the wallet’s selected network.

Local service checks:

```bash
node --experimental-strip-types --test src/config/deployment.test.ts src/domain/synchronization.test.ts src/blockchain/transactions.test.ts src/services/live-service.test.ts
node --experimental-strip-types scripts/phase4a-local-lifecycle.mjs
```

The second command starts Anvil on port 8546 and uses Foundry’s default local key. Do not reuse that key on a public network.
