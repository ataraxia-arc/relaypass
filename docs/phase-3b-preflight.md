# Phase 3B deployment preflight

Read-only. No public transaction was broadcast. No contract source was changed. `deployments/manifest.json` is still `not-deployed`.

Measured in this session unless a row says otherwise.

## Network preflight

`node scripts/etherpass-preflight.mjs` exited 0.

| Check | Result |
|---|---|
| Base Sepolia `https://sepolia.base.org` | chain id 84532 |
| Ethereum Sepolia `https://ethereum-sepolia-rpc.publicnode.com` | chain id 11155111 |
| Reactive Lasna `https://lasna-rpc.rnk.dev/` | chain id 5318007 |
| Lasna system `0x8888888888888888888888888888888888888888` | EIP-1967 proxy, implementation `0xbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb`, 15,147 bytes |
| Ethereum Sepolia callback proxy `0xAa14d9Cd0f788Ca23d11805986C1d8bd035D23b4` | implementation `0xf11dfbd53599332ef3bb14cead24d7776e23dd80` |
| Base Sepolia callback proxy `0x476F44b11F5C942c58f4c8E3d0300E5710743585` | implementation `0x49e4ac6954e39c006b0a31955a26a9655c7ce059` |
| Signer | not configured |
| Broadcast | not authorized |

These match [Origins and destinations](https://dev.reactive.network/origins-and-destinations). On destination chains the documented system contract and callback proxy are the same address.

Spot gas, not a budget:

| Network | `eth_gasPrice` | Base fee |
|---|---:|---:|
| Base Sepolia | 0.006 gwei | 0.005 gwei |
| Ethereum Sepolia | 21 wei | 17 wei on the earlier fee sample |
| Reactive Lasna | 112 gwei | about 100 gwei |

Sepolia at 18 wei is an outlier. Budgets below use planning prices of 1 gwei on Base, 5 gwei on Ethereum Sepolia, and 150 gwei on Lasna. Those planning prices are assumptions.

## Callback gas limit

Keep **1,000,000**. Do not drop it to the protocol minimum.

Live reads:

| Proxy | `_extraGas` | `_maxChargeGas` | `_gasPriceCoeffPer1000` |
|---|---:|---:|---:|
| Lasna system | 100,000 | 50,000 | 1,000 |
| Ethereum Sepolia callback proxy | 150,000 | 50,000 | 1,100 |
| Base Sepolia callback proxy | 80,000 | 50,000 | 1,100 |

[Economy](https://dev.reactive.network/economy) says callback requests under 100,000 gas are ignored, and the proxy withholds `_extraGas` plus `_maxChargeGas` before the recipient runs. On Ethereum Sepolia that overhead is 200,000 gas. A 100,000 limit cannot clear it.

`applyMembershipUpdate` in Foundry, direct call, not through the official proxy: min 23,501, median 39,222, max 93,334. At a 1,000,000 limit the forwarded remainder is on the order of 800,000 gas. That is the official example value in the current reactive-contract docs. It is still not a measured live proxy receipt.

The 900,000 figure in the economy docs is the cap for a reactive transaction on Lasna, not the destination `gasLimit`. Foundry `react` against the mock system peaked at 108,253 gas. Live system overhead inside that cap was not measured.

## depositTo

The pinned `IPayable` in reactive-lib-omni `3ade0dcf` only declares `receive()` and `debt(address)`. That is a missing interface, not missing bytecode.

`depositTo(address)` selector `0xb760faf9` is present in all three live implementations. A zero-value `eth_call` to each proxy returned success and moved nothing. `debt(address)` on the Lasna system also answers. `coverDebt()` is not on the proxies. It is on EtherPass contracts.

Do not upgrade the library for this. Fund from outside:

- Lasna REACT: `depositTo` on `0x8888…8888`, target the coordinator.
- Ethereum Sepolia ETH: `depositTo` on `0xAa14…23b4`, target the AccessController.

[The economy docs](https://dev.reactive.network/economy) say `depositTo` settles debt first and puts the remainder in reserves. A plain transfer increases the contract balance and does not settle debt by itself. `coverReactiveDebt()` and `coverDebt()` remain the path if value was sent to the contract instead of the proxy.

## Gas measured this session

`forge test --gas-report` on the registry, controller, arcade, coordinator, and coordinator lifecycle suites. Deployment rows are creation gas. Call rows are max across those tests. Activation and `react` include the mock system, not the live Lasna system.

| Action | Gas |
|---|---:|
| Deploy MembershipRegistry | 1,304,481 |
| Deploy EtherPassCoordinator | 1,499,247 |
| Deploy AccessController | 676,996 |
| Deploy EtherArcade | 266,541 |
| `configureDestination` | 46,125 |
| `activateSubscription` | 56,922 mock |
| `purchasePass` | 151,370 plus 0.001 ETH |
| `renewPass` | 58,109 plus 0.001 ETH |
| `revokePass` | 47,978 |
| `resyncMembership` | 68,735 |
| `react` | 108,253 mock |
| `applyMembershipUpdate` | 93,334 direct |
| `generateStandard` | 45,214 |
| `generatePremium` | 55,320 |

## Funding

The signer wallet and the contract reserves are different balances. Depositing the whole wallet into a reserve leaves no gas for deployment, configuration, activation, or lifecycle checks.

Acquire these **wallet** balances before the first broadcast:

| Network | Token | Wallet target | What stays with the signer | What is not part of this wallet figure |
|---|---|---:|---|---|
| Base Sepolia | ETH | 0.05 | At least 0.015 after the faucet transfer | The 0.03 ETH faucet payment leaves this wallet |
| Ethereum Sepolia | ETH | 0.10 | At least 0.03 after deployment gas and the reserve deposit | 0.05 ETH AccessController reserve |
| Reactive Lasna | lREACT | 3 | At least 0.5 after deployment gas and the reserve deposit | 2 lREACT coordinator reserve |

Callback gas limit stays **1,000,000**.

Planned split from those wallet targets. Gas figures are measured creation and call gas multiplied by planning prices (1 gwei Base, 5 gwei Sepolia, 150 gwei Lasna). Activation gas is not the mock 56,922. It is budgeted at the 900,000 reactive-transaction cap because the live system cost was not measured. Spot prices were read again in this correction: Base 0.006 gwei, Sepolia 21 wei, Lasna 112 gwei. Do not fund from the 21 wei reading.

| Movement | Amount | Paid from |
|---|---:|---|
| Base faucet `request(address)` | 0.03 ETH | Signer wallet. Documented conversion is about 3 lREACT, not a guarantee |
| Registry deploy plus one purchase, renewal, revocation, and resync | about 0.0037 ETH at 1 gwei, including 0.002 ETH of membership value | Signer wallet, after the faucet |
| Base left in the signer wallet | about 0.016 ETH | Must remain spendable |
| Coordinator deploy, configure, and activation cap | about 0.367 lREACT at 150 gwei | Signer wallet |
| Coordinator reserve via `depositTo` | 2 lREACT | Leaves the signer wallet and is credited to the coordinator at the system contract |
| Lasna left in the signer wallet | about 0.633 lREACT | Must remain spendable for activation if it is sent after the deposit, and for later checks |
| Controller and arcade deploy, plus one standard and one premium call | about 0.0052 ETH at 5 gwei | Signer wallet |
| AccessController reserve via `depositTo` | 0.05 ETH | Leaves the signer wallet and is credited to the controller at the callback proxy |
| Sepolia left in the signer wallet | about 0.045 ETH | Must remain spendable |

`eth_getBalance` of the coordinator or the controller does not show a `depositTo` reserve. Those reserves sit in the system contract and the callback proxy. Membership payments of 0.001 ETH stay in the registry until withdrawn. They are not callback funds.

## Readiness gate

`node scripts/etherpass-preflight.mjs` can exit 0 when only the RPCs and official addresses match. Its JSON sets `deploymentReadiness` to `not-ready` and `readyForBroadcast` to false. That is not permission to broadcast.

`node scripts/etherpass-signer-readiness.mjs` is the broadcast gate. It reads `ETHERPASS_ISSUER_ADDRESS` and the three wallet balances. It does not read a key and it does not send a transaction. Exit 0 means the wallet targets, the reserve deposits, and the estimated signer gas can all be paid and the retention floors still hold. Exit 1 is not ready. A 2 lREACT Lasna balance fails, because that entire amount is the coordinator reserve.

Run it after the wallet is funded and again after the 0.03 ETH faucet transfer. Do not add `--broadcast` until it exits 0. This workspace has not seen that exit.

## Faucets

Checked, not used.

- Base Sepolia ETH: [Get funds](https://docs.base.org/get-started/get-funds). The page lists the Coinbase Developer Platform faucet at up to 0.1 test ETH per 24 hours, plus thirdweb, Alchemy, QuickNode, Chainstack, and ethfaucet.com. Limits change.
- Ethereum Sepolia ETH: [Google Cloud Web3 faucet](https://cloud.google.com/application/web3/faucet/ethereum/sepolia). The page responded. Eligibility rules are theirs.
- Lasna lREACT: [Reactive Mainnet and Lasna](https://dev.reactive.network/reactive-mainnet). Documented rate is 1 test ETH in, 100 lREACT out. Do not send more than 5 ETH in one transaction. Amounts above that are documented as lost. Faucet contracts had code in this session:
  - Ethereum Sepolia `0x9b9BB25f1A81078C544C829c5EB7822d747Cf434` (776 bytes, `request(address)` present)
  - Base Sepolia `0x2afaFD298b23b62760711756088F75B7409f5967` (1,534 bytes, `request(address)` present)

A zero-value call to the Base faucet reverted `Just no`. That only shows the function rejects an empty payment. It is not a claim.

Send 0.03 Base Sepolia ETH through the Base faucet. The documented rate converts that to about 3 lREACT. Do it only when the Base wallet holds 0.05 ETH, so at least 0.015 ETH remains afterward. Do not send the whole Base balance.

## Signer

On your machine, not in this chat. Never paste a seed or private key here. Do not put one in a `VITE_` variable or in git.

```bash
cast wallet import etherpass-testnet --interactive
cast wallet address --account etherpass-testnet
```

`cast wallet import` encrypts a keystore under `~/.foundry/keystores` and asks for a password. The password is prompted again on broadcast. If you do not already have a dedicated testnet key, run `cast wallet new` in your own terminal, store the result in a password manager, and do not copy it into chat. Then import that key.

Use the printed address as issuer, registrar, and operator for this MVP so one funded key can deploy and configure. A different operator is allowed, but `configureDestination` and `activateSubscription` revert unless that operator signs.

## Environment

Public, safe to keep in an untracked `.env` copied from `.env.example`:

| Variable | Required when |
|---|---|
| `BASE_SEPOLIA_RPC_URL` | Base scripts |
| `ETHEREUM_SEPOLIA_RPC_URL` | Sepolia scripts |
| `REACTIVE_LASNA_RPC_URL` | Lasna scripts |
| `ETHERPASS_ISSUER_ADDRESS` | Registry deploy on a public chain |
| `ETHERPASS_REGISTRAR_ADDRESS` | Optional. Defaults to the issuer |
| `ETHERPASS_OPERATOR_ADDRESS` | Set to the signer. If omitted, the broadcaster becomes the operator |
| `ETHEREUM_SEPOLIA_CALLBACK_PROXY` | Optional. Defaults to `0xAa14d9Cd0f788Ca23d11805986C1d8bd035D23b4`. Any other value on Sepolia is rejected |
| `ETHERPASS_CALLBACK_GAS_LIMIT` | Optional. Defaults to 1000000 |
| `ETHERPASS_REGISTRY_ADDRESS` | After step 1. Also the resume key |
| `ETHERPASS_COORDINATOR_ADDRESS` | After step 2. Resume key |
| `ETHERPASS_ACCESS_CONTROLLER_ADDRESS` | After step 3. Resume key |
| `ETHERPASS_ARCADE_ADDRESS` | After step 4. Resume key |
| `REACTIVE_SYSTEM_CONTRACT` | Documentation only. Scripts use the constant `0x8888…8888` |

Leave `LOCAL_CALLBACK_PROXY` unset on public chains. `ETHERPASS_TREASURY_ADDRESS` is unused by the scripts. `FOUNDERS_PRICE_WEI` and `FOUNDERS_DURATION_SECONDS` are optional and should stay at 0.001 ETH and 30 days.

Secret: the keystore password, only in the local prompt. Do not set `PRIVATE_KEY`.

## Command sequence

Run from `contracts/` only after `node scripts/etherpass-signer-readiness.mjs` exits 0. This session did not get that exit. Dry-run each Forge script without `--broadcast`. Add `--broadcast` only when you explicitly authorize that step. The commands below are the sequence to use after that authorization. They were not broadcast here.

```bash
forge script script/DeployRegistry.s.sol \
  --rpc-url "$BASE_SEPOLIA_RPC_URL" \
  --account etherpass-testnet --sender "$ETHERPASS_ISSUER_ADDRESS"

forge script script/DeployCoordinator.s.sol \
  --rpc-url "$REACTIVE_LASNA_RPC_URL" \
  --account etherpass-testnet --sender "$ETHERPASS_OPERATOR_ADDRESS"

forge script script/DeployAccessController.s.sol \
  --rpc-url "$ETHEREUM_SEPOLIA_RPC_URL" \
  --account etherpass-testnet --sender "$ETHERPASS_ISSUER_ADDRESS"

forge script script/DeployArcade.s.sol \
  --rpc-url "$ETHEREUM_SEPOLIA_RPC_URL" \
  --account etherpass-testnet --sender "$ETHERPASS_ISSUER_ADDRESS"

# Reserves only. Do not send the remaining wallet balance.
cast send --rpc-url "$REACTIVE_LASNA_RPC_URL" --account etherpass-testnet \
  0x8888888888888888888888888888888888888888 \
  "depositTo(address)" "$ETHERPASS_COORDINATOR_ADDRESS" --value 2ether

cast send --rpc-url "$ETHEREUM_SEPOLIA_RPC_URL" --account etherpass-testnet \
  0xAa14d9Cd0f788Ca23d11805986C1d8bd035D23b4 \
  "depositTo(address)" "$ETHERPASS_ACCESS_CONTROLLER_ADDRESS" --value 0.05ether

# Signer-paid after the reserve deposits. The Lasna remainder is about 0.63 lREACT at the planning price.
forge script script/ConfigureCoordinator.s.sol \
  --rpc-url "$REACTIVE_LASNA_RPC_URL" \
  --account etherpass-testnet --sender "$ETHERPASS_OPERATOR_ADDRESS"

forge script script/ActivateSubscription.s.sol \
  --rpc-url "$REACTIVE_LASNA_RPC_URL" \
  --account etherpass-testnet --sender "$ETHERPASS_OPERATOR_ADDRESS"
```

Write each new address into the matching variable before the next step. Then confirm with `cast code` on the RPC for that chain. `node scripts/etherpass-inspect.mjs` only prints the manifest. It does not read live state until those addresses are filled in, and it never sends a transaction.

Run the faucet before those Forge scripts, once the Base wallet holds 0.05 ETH:

```bash
cast send --rpc-url "$BASE_SEPOLIA_RPC_URL" --account etherpass-testnet \
  0x2afaFD298b23b62760711756088F75B7409f5967 \
  "request(address)" "$ETHERPASS_ISSUER_ADDRESS" --value 0.03ether
```

## Resume

Each deploy script checks the existing address. If that address has code and the constructor configuration matches, it logs `reusing` and does not deploy again. A code mismatch reverts rather than overwriting.

- Registry: Founders issuer must match `ETHERPASS_ISSUER_ADDRESS`.
- Coordinator: `originRegistry` and `operator` must match.
- AccessController: `_CALLBACK_SENDER` and `originRegistry` must match. The sender is immutable, so a new coordinator means a new controller and a new arcade.
- Arcade: `accessController` must match.
- Configure: if the destination is already that controller, it returns. A different controller reverts.
- Activate: if `subscriptionIntended` is already true, it returns. If the system contract has no code, it reverts. The second activation after a suspend uses `resumeSubscription`.

Do not point these variables at an Anvil address.

## Before you authorize broadcast

1. Create the keystore locally and read the address with `cast wallet address`.
2. Fund that address to 0.05 Base Sepolia ETH and 0.10 Ethereum Sepolia ETH.
3. Send 0.03 Base ETH to the Lasna faucet. Confirm about 3 lREACT on [lasna.reactscan.net](https://lasna.reactscan.net/) and confirm Base still holds at least 0.015 ETH.
4. Export the public variables. Leave `LOCAL_CALLBACK_PROXY` empty.
5. Run `node scripts/etherpass-signer-readiness.mjs`. Stop if it does not exit 0. A passing network preflight is not this step.
6. Dry-run all five Forge scripts without `--broadcast`.
7. After you explicitly authorize it, broadcast in order. Deposit 2 lREACT and 0.05 Sepolia ETH as reserves, not as the whole wallet.
8. Confirm the signer still holds native currency, then configure if that step is still open, activate, and run the lifecycle checks.
9. Treat `subscriptionIntended` as local intent. Confirm the subscription on Reactscan before buying a membership.
10. Do not turn on live checkout until a real purchase has produced a real destination entitlement.

No broadcast is authorized by this document. Public testnet acceptance is still 0/13.
