# Phase 5 handoff

Phase 4A local integration is complete: chain-specific reads, the transaction pipeline, resync, Studio issuer actions, and a browser journey against Anvil. Public checkout is still off. Phase 4B was not started.

Before any later product work that depends on mainnet or a public demo of live checkout:

- Finish Phase 3B deployment with the funded signer and the 3 lREACT / 0.10 ETH / 0.05 ETH split in [phase-3b-preflight.md](phase-3b-preflight.md).
- Complete the Phase 4B checklist in [phase-4b-activation.md](phase-4b-activation.md).
- Keep the deployment keystore out of the frontend.
- Do not add a relayer. Destination access still comes from the AccessController.

Out of scope until that is true: more destination chains, mainnet, a token, an NFT market, and a hosted indexer.
