# RelayPass

Build access across chains.

RelayPass is programmable membership and authorization infrastructure for the Reactive Omni Buildathon, Set It and Forget It track. A membership is recorded on Base Sepolia. Reactive Network observes that event and asks Ethereum Sepolia to store the permission. A destination application enforces the permission in its own contract. Removing the Reactive coordinator would leave the origin event with nowhere to go.

## Problem

Applications on different chains need the same membership permission. A custom server that watches one chain and writes to another is a system the application team has to run, fund, and trust.

## What is deployed

| Contract | Chain | Address |
|---|---|---|
| `MembershipRegistry` | Base Sepolia, 84532 | `0x0295EB5b01EccB010b784429a28d50E4260D61cA` |
| `EtherPassCoordinator` | Reactive Lasna, 5318007 | `0x0295EB5b01EccB010b784429a28d50E4260D61cA` |
| `AccessController` | Ethereum Sepolia, 11155111 | `0x3Ddf48999F26C7Da9caBC37658601ab6e90fB4c8` |
| `EtherArcade` | Ethereum Sepolia, 11155111 | `0x241B6815a3A2d4746a736CB9c4bBF287DCd23144` |

One membership is configured: Founders, pass id 1. One permission is configured: premium generation. Relay Arcade is the reference application. It is not the product. There is no mainnet deployment and no second membership route.

## Verified lifecycle

These receipts were read from public RPCs on 5 December 2026. Each status was success. They are not being submitted again.

| Step | Hash |
|---|---|
| Origin purchase | `0x61b26bf23284c730fae08010e4202902e291d57dafce49c22cb0eee5b461eef6` |
| Reactive execution | `0xa2aee4bba9bd400826dddd81e0f0b009f233b02bdd8570530a3b25af3926b8f9` |
| Destination callback | `0xf3df5309f20e402bd71fed36b7c18427f57ebdfcf2b47c1766ad3fe1c63d8108` |
| Premium generation | `0x5adddb28e2544c001c470e9791f6d2832b9c51fcd6e2874d4435ed19fda1312c` |

The purchase log’s `MembershipUpdated` member is `0x7ccD0278e50E2aB1DD54021AE370f26ECDB210Ef`. The Access tool queries that address live. The page does not store the answer.

The purchase transaction’s outer recipient is an EIP-7702 delegation redeemer. The membership event itself was emitted by the registry.

## Integrate

Destination checks use Ethereum Sepolia and `AccessController.hasAccess(member, 1, permissionId)`. The protected function should pass `msg.sender`, not an unauthenticated address argument. Copy the example from the quickstart. There is no hosted API and no published npm package.

```bash
npm install
npm run dev
npm run build
```

## Limits

Purchase, renewal, revocation, and resync can be reviewed. This site does not submit them. Standard generation, entitled premium generation, and issuer price, sale, and withdrawal actions remain available. Explorer source verification is not claimed. No public repository URL or demo video is recorded here.
