# Testnet deployment

The checks below are the pre-broadcast preflight. The current manifest is `deployed` for public testnet. Use `deployments/manifest.json` for addresses. Do not replace them with Anvil addresses. `LIVE_WRITES_AUTHORIZED` is false.

## Networks checked

`node scripts/etherpass-preflight.mjs` was run against public RPCs.

| Check | Result |
|---|---|
| Base Sepolia `https://sepolia.base.org` | chain id 84532 |
| Ethereum Sepolia `https://ethereum-sepolia-rpc.publicnode.com` | chain id 11155111 |
| Reactive Lasna `https://lasna-rpc.rnk.dev/` | chain id 5318007 |
| System contract `0x8888…8888` on Lasna | code present, 239 bytes |
| Ethereum Sepolia callback proxy `0xAa14…23b4` | code present, 218 bytes |
| Base Sepolia callback proxy `0x476F…3585` | code present, 218 bytes |
| Signer | not configured |
| Broadcast | not authorized |

Bytecode presence is not source verification and not a full ABI check of `depositTo`. The pinned library's `IPayable` has `debt` and `receive` only.

## Funding the coordinator and the controller

The pinned reactive-lib-omni `IPayable` does not declare `depositTo`. The deployed Lasna system contract and the Sepolia callback proxies do. See `docs/phase-3b-preflight.md` for the bytecode check and the amounts.

Prefer `depositTo` on the system contract or callback proxy. It is the documented way to settle debt and credit reserves. The coordinator reserve is 2 lREACT from a 3 lREACT wallet. The controller reserve is 0.05 ETH from a 0.10 ETH wallet. `coverReactiveDebt()` and `coverDebt()` only spend value already held by the EtherPass contract.

No public deployment has been broadcast. The funded-signer check has not passed, because no signer is configured.

## Order

`node scripts/etherpass-preflight.mjs` checks RPCs and official addresses only. Exit 0 on that script is not deployment readiness. `node scripts/etherpass-signer-readiness.mjs` must exit 0 before a broadcast. It requires a configured signer and wallet balances of 0.05 Base ETH, 0.10 Ethereum Sepolia ETH, and 3 lREACT. No broadcast is authorized until you say so after that check passes.

1. `DeployRegistry.s.sol` on Base Sepolia. Chain guard: 84532 or Anvil 31337.
2. `DeployCoordinator.s.sol` on Lasna. Chain guard: 5318007 or 31337. Constructor does not subscribe.
3. `DeployAccessController.s.sol` on Ethereum Sepolia. The script refuses any proxy other than `0xAa14d9Cd0f788Ca23d11805986C1d8bd035D23b4` on chain 11155111. The coordinator address is immutable inside the controller.
4. `DeployArcade.s.sol` on Ethereum Sepolia.
5. Deposit reserves, not the whole wallet: 2 lREACT to the coordinator through the Lasna system contract, and 0.05 ETH to the AccessController through the Ethereum Sepolia callback proxy. The signer must still hold native currency after those deposits.
6. `ConfigureCoordinator.s.sol` on Lasna, sent by the operator. One-time destination. Gas limit from `ETHERPASS_CALLBACK_GAS_LIMIT` or 1000000.
7. `ActivateSubscription.s.sol` on Lasna. It reverts if the system contract has no code. On a bare Anvil this revert is expected. Foundry tests etch a mock at `0x8888…8888` and check the filter there.
8. Confirm the subscription with Reactive tooling. `subscriptionIntended` is not that confirmation.
9. Read every address back before any purchase. Lifecycle purchases, renewal, revocation, and resync are signer-paid on Base and must fit in the ETH left after the 0.03 ETH faucet transfer.

If a script is rerun with the existing address set and the code matches the constructor configuration, it reuses the deployment. A mismatch reverts. Replacing the coordinator requires a new AccessController, because the callback sender is immutable, and then a new EtherArcade.

## Local Anvil gas, not a testnet quote

Broadcast to chain id 31337 only, then discarded:

| Step | Gas used |
|---|---:|
| MembershipRegistry deploy | 1,304,061 |
| EtherPassCoordinator deploy | 1,499,247 |
| AccessController deploy | 676,996 |
| EtherArcade deploy | 266,541 |
| configureDestination | 46,125 |

Activation was not completed on Anvil because `0x8888…8888` has no code there. A chain id 1 simulation reverted `UnexpectedChain(1)`.

## After something fails

- Wrong chain: the script reverts before a new deployment. Switch RPC.
- Inactive subscription or early purchase: fund, activate, then `resyncMembership`. Resync does not bump version or extend expiry. Cooldown is 1 hour.
- Callback debt: send ETH to the controller and call `coverDebt()`. Do not expect membership proceeds to pay it.
- Coordinator debt: send REACT to the coordinator and call `coverReactiveDebt()`.
- Authentication failure: do not remove `onlySystem`, `onlyServiceProvider`, or `onlyCallbackSender`. Redeploy the controller if the sender address was wrong.
- No callback visible yet: empty lookup is not proof of failure. Check origin topic, subscription, funding, and gas before retrying.

`node scripts/etherpass-inspect.mjs` prints the manifest. It does not send transactions. With null addresses it does not invent state.

Source verification was not submitted. Slither was not available in this environment and was not claimed.
