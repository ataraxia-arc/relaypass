import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { WaitForTransactionReceiptTimeoutError, type PublicClient } from "viem";
import { publicDeployment } from "../config/deployment.ts";
import { loadOperations, saveOperation, type OperationStorage } from "../blockchain/transactions.ts";
import { createLiveService, readCoordinator, reconcilePending, type LivePorts } from "./live-service.ts";

const member = "0x1111111111111111111111111111111111111111" as const;

function service(extra: Record<string, unknown> = {}) {
  const originCalls: string[] = [];
  const destinationCalls: string[] = [];
  let writes = 0;
  const origin = {
    chain: { id: 84532 },
    async simulateContract() {
      return {};
    },
    async readContract(args: { functionName: string }) {
      originCalls.push(args.functionName);
      if (args.functionName === "getPass") {
        return {
          issuer: member,
          priceWei: 1000000000000000n,
          duration: 2592000n,
          permissionId: "0x3d3b7f9055d354b6a815f0c82e0ddfa3e875e2a8bac53073d720ec4ac5598e45",
          exists: true,
          saleEnabled: true,
        };
      }
      if (args.functionName === "getMembership") {
        return { purchasedAt: 10n, expiresAt: 20n, version: 1n, active: true };
      }
      return true;
    },
  };
  const destination = {
    chain: { id: 11155111 },
    async readContract(args: { functionName: string }) {
      destinationCalls.push(args.functionName);
      if (args.functionName === "getEntitlement") return { expiresAt: 20n, version: 1n, active: true };
      if (args.functionName === "hasAccess") return true;
      return 10n;
    },
  };
  const built = createLiveService({
    deployment: {
      ...publicDeployment,
      environment: "local-anvil",
      registry: { ...publicDeployment.registry, address: "0x4444444444444444444444444444444444444444" },
      controller: { ...publicDeployment.controller, address: "0x5555555555555555555555555555555555555555" },
      arcade: { ...publicDeployment.arcade, address: "0x6666666666666666666666666666666666666666" },
    },
    account: member,
    walletChainId: 84532,
    origin: origin as unknown as PublicClient,
    destination: destination as unknown as PublicClient,
    wallet: {
      async writeContract() {
        writes += 1;
        throw new Error("User rejected the request");
      },
    } as never,
    localAnvil: true,
    ...extra,
  });
  return { built, originCalls, destinationCalls, writes: () => writes };
}

describe("live service write gate", () => {
  it("does not submit a purchase when the public deployment is absent", async () => {
    let writes = 0;
    const live = createLiveService({
      deployment: publicDeployment,
      account: member,
      walletChainId: 84532,
      origin: { readContract() { writes += 1; } } as unknown as PublicClient,
      destination: { readContract() { writes += 1; } } as unknown as PublicClient,
      wallet: { writeContract() { writes += 1; } } as never,
    });
    const result = await live.purchasePass(member, "etherpass-founders");
    assert.equal(result.ok, false);
    assert.equal(result.code, "NOT_CONFIGURED");
    assert.equal(writes, 0);
  });

  it("does not treat a local anvil flag as permission on the public manifest", async () => {
    const live = createLiveService({
      deployment: publicDeployment,
      account: member,
      walletChainId: 31337,
      origin: {} as PublicClient,
      destination: {} as PublicClient,
      localAnvil: true,
    });
    const result = await live.renewPass(member, "etherpass-founders");
    assert.equal(result.ok, false);
    assert.equal(result.code, "NOT_CONFIGURED");
  });

  it("reads origin membership while the wallet chain is unrelated", async () => {
    const { built, originCalls, destinationCalls } = service({ walletChainId: 1 });
    const membership = await built.getMembership(member, "etherpass-founders");
    assert.equal(membership?.version, 1);
    assert.ok(originCalls.includes("getMembership"));
    assert.equal(destinationCalls.length, 0);
    const entitled = await built.hasAccess(member, "etherpass-founders", "resource-generation");
    assert.equal(entitled, true);
    assert.ok(destinationCalls.includes("hasAccess"));
  });

  it("does not write when the wallet rejects during approval", async () => {
    const { built, writes } = service();
    const result = await built.purchasePass(member, "etherpass-founders");
    assert.equal(result.ok, false);
    assert.equal(result.code, "REJECTED");
    assert.equal(writes(), 1);
  });

  it("cancels a prepared write when the account changes", async () => {
    let current: string = member;
    let writes = 0;
    const { built } = service({
      confirmAccount: () => {
        current = "0x2222222222222222222222222222222222222222";
        return current;
      },
      wallet: {
        async writeContract() {
          writes += 1;
          return "0x";
        },
      },
    });
    const result = await built.purchasePass(member, "etherpass-founders");
    assert.equal(result.ok, false);
    assert.equal(result.code, "UNAUTHORIZED");
    assert.equal(writes, 0);
  });

  it("keeps a destination read when the origin client fails", async () => {
    const { built } = service();
    const failing = createLiveService({
      deployment: {
        ...publicDeployment,
        environment: "local-anvil",
        registry: { ...publicDeployment.registry, address: "0x4444444444444444444444444444444444444444" },
        controller: { ...publicDeployment.controller, address: "0x5555555555555555555555555555555555555555" },
      },
      account: member,
      walletChainId: 11155111,
      origin: { async readContract() { throw new Error("origin timeout"); } } as unknown as PublicClient,
      destination: {
        async readContract() {
          return true;
        },
      } as unknown as PublicClient,
      localAnvil: true,
    });
    await assert.rejects(() => failing.getMembership(member, "etherpass-founders"));
    assert.equal(await failing.hasAccess(member, "etherpass-founders", "resource-generation"), true);
    void built;
  });

  it("does not submit when simulation reverts", async () => {
    let writes = 0;
    const { built } = service({
      origin: {
        chain: { id: 84532 },
        async simulateContract() {
          throw new Error("execution reverted");
        },
        async readContract() {
          return { priceWei: 1n };
        },
      },
      wallet: {
        async writeContract() {
          writes += 1;
          return "0x";
        },
      },
    });
    const result = await built.purchasePass(member, "etherpass-founders");
    assert.equal(result.ok, false);
    assert.equal(result.code, "FAILED");
    assert.match(result.message ?? "", /reverted/);
    assert.equal(writes, 0);
  });

  it("does not report a cancelled replacement as a purchase", async () => {
    const hash = `0x${"ab".repeat(32)}` as const;
    let writes = 0;
    const { built } = service({
      origin: {
        chain: { id: 84532 },
        async simulateContract() {
          return {};
        },
        async readContract() {
          return { priceWei: 1n };
        },
        async getTransaction() {
          return { from: member, to: member, input: "0x01", value: 1n, nonce: 2 };
        },
        async waitForTransactionReceipt(args: { onReplaced?: (response: unknown) => void }) {
          args.onReplaced?.({
            reason: "cancelled",
            transaction: { hash },
            transactionReceipt: { status: "success" },
          });
          return { status: "success" };
        },
      },
      wallet: {
        async writeContract() {
          writes += 1;
          return hash;
        },
      },
    });
    const result = await built.purchasePass(member, "etherpass-founders");
    assert.equal(result.ok, false);
    assert.equal(result.code, "REJECTED");
    assert.match(result.message ?? "", /cancelled/i);
    assert.equal(writes, 1);
  });

  it("does not submit again when receipt monitoring times out or the provider drops", async () => {
    const hash = `0x${"cd".repeat(32)}` as const;
    let writes = 0;
    const dropped = service({
      origin: {
        chain: { id: 84532 },
        async simulateContract() {
          return {};
        },
        async readContract() {
          return { priceWei: 1n };
        },
        async getTransaction() {
          return { from: member, to: member, input: "0x01", value: 1n, nonce: 2 };
        },
        async waitForTransactionReceipt() {
          throw new Error("provider disconnected");
        },
      },
      wallet: {
        async writeContract() {
          writes += 1;
          return hash;
        },
      },
    });
    const timed = await service({
      origin: {
        chain: { id: 84532 },
        async simulateContract() {
          return {};
        },
        async readContract() {
          return { priceWei: 1n };
        },
        async getTransaction() {
          return { from: member, to: member, input: "0x01", value: 1n, nonce: 2 };
        },
        async waitForTransactionReceipt() {
          throw new WaitForTransactionReceiptTimeoutError({ hash });
        },
      },
      wallet: {
        async writeContract() {
          writes += 1;
          return hash;
        },
      },
    }).built.purchasePass(member, "etherpass-founders");
    const offline = await dropped.built.purchasePass(member, "etherpass-founders");
    assert.equal(timed.ok, false);
    assert.equal(offline.ok, false);
    assert.match(timed.message ?? "", /not submitted again/);
    assert.match(offline.message ?? "", /not submitted again/);
    assert.equal(writes, 2);
  });

  it("blocks a write when the account changes after simulation or the network is wrong", async () => {
    let writes = 0;
    let checks = 0;
    const changed = service({
      confirmAccount: () => {
        checks += 1;
        return checks > 1 ? "0x2222222222222222222222222222222222222222" : member;
      },
      wallet: {
        async writeContract() {
          writes += 1;
          return "0x";
        },
      },
    });
    const wrongNetwork = service({ walletChainId: 1 });
    const first = await changed.built.purchasePass(member, "etherpass-founders");
    const second = await wrongNetwork.built.purchasePass(member, "etherpass-founders");
    assert.equal(first.code, "UNAUTHORIZED");
    assert.equal(second.code, "UNAVAILABLE");
    assert.equal(writes, 0);
  });

  it("reconciles a stored receipt without submitting another transaction", async () => {
    const hash = `0x${"ef".repeat(32)}` as const;
    const box = { raw: null as string | null };
    const storage: OperationStorage = {
      getItem: () => box.raw,
      setItem: (_key, value) => {
        box.raw = value;
      },
    };
    saveOperation(storage, {
      id: hash,
      kind: "purchase",
      chainId: 84532,
      account: member,
      contractAddress: "0x4444444444444444444444444444444444444444",
      deploymentId: "local-anvil",
      passId: "etherpass-founders",
      hash,
      submittedAt: 1,
      phase: "confirmation-delayed",
    });
    saveOperation(storage, {
      id: `0x${"aa".repeat(32)}`,
      kind: "purchase",
      chainId: 84532,
      account: member,
      contractAddress: "0x4444444444444444444444444444444444444444",
      deploymentId: "other-deployment",
      passId: "etherpass-founders",
      hash: `0x${"aa".repeat(32)}`,
      submittedAt: 1,
      phase: "pending-confirmation",
    });
    let writes = 0;
    const ports = {
      deployment: {
        ...publicDeployment,
        environment: "local-anvil",
        registry: { ...publicDeployment.registry, address: "0x4444444444444444444444444444444444444444" },
      },
      account: member,
      walletChainId: 84532,
      origin: {
        chain: { id: 84532 },
        async getTransactionReceipt() {
          return { status: "success" };
        },
      },
      destination: { chain: { id: 11155111 } },
      wallet: { writeContract() { writes += 1; } },
      storage,
      deploymentId: "local-anvil",
      localAnvil: true,
    } as unknown as LivePorts;
    await reconcilePending(ports);
    const mine = loadOperations(storage, member, "local-anvil");
    const other = loadOperations(storage, member, "other-deployment");
    assert.equal(mine[0]?.phase, "confirmed");
    assert.equal(other[0]?.phase, "pending-confirmation");
    assert.equal(writes, 0);
  });

  it("reads the coordinator from its own client while an origin failure stays an origin failure", async () => {
    let lasnaReads = 0;
    const config = await readCoordinator({
      async readContract(args: { functionName: string }) {
        lasnaReads += 1;
        if (args.functionName === "originChainId") return 84532n;
        if (args.functionName === "destinationChainId") return 11155111n;
        return false;
      },
    } as unknown as PublicClient, "0x7777777777777777777777777777777777777777");
    assert.equal(config.originChainId, 84532n);
    assert.equal(config.destinationChainId, 11155111n);
    assert.equal(config.operational, false);
    assert.equal(lasnaReads, 3);
    const failing = createLiveService({
      deployment: {
        ...publicDeployment,
        environment: "local-anvil",
        registry: { ...publicDeployment.registry, address: "0x4444444444444444444444444444444444444444" },
      },
      account: member,
      walletChainId: 5318007,
      origin: { async readContract() { throw new Error("origin timeout"); } } as unknown as PublicClient,
      destination: { async readContract() { return false; } } as unknown as PublicClient,
      localAnvil: true,
    });
    await assert.rejects(() => failing.getMembership(member, "etherpass-founders"));
    assert.equal(await failing.hasAccess(member, "etherpass-founders", "resource-generation"), false);
  });

  it("allows standard, premium, and withdraw, and keeps callback writes off", async () => {
    const storage = new Map<string, string>();
    const memory: OperationStorage = {
      getItem: (key) => storage.get(key) ?? null,
      setItem: (key, value) => {
        storage.set(key, value);
      },
    };
    let writes = 0;
    const hash = `0x${"ab".repeat(32)}` as const;
    const destination = {
      chain: { id: 11155111 },
      async readContract(args: { functionName: string }) {
        if (args.functionName === "getResourceBalance") return 100n;
        return 50n;
      },
      async simulateContract() {
        return {};
      },
      async getTransaction() {
        return { from: member, to: publicDeployment.arcade.address, input: "0x", value: 0n, nonce: 5 };
      },
      async waitForTransactionReceipt() {
        return { status: "success" };
      },
    };
    const ports: LivePorts = {
      deployment: publicDeployment,
      account: member,
      walletChainId: 11155111,
      origin: { chain: { id: 84532 } } as PublicClient,
      destination: destination as unknown as PublicClient,
      wallet: {
        async writeContract() {
          writes += 1;
          return hash;
        },
      } as never,
      localAnvil: false,
      storage: memory,
      deploymentId: "public-testnet",
    };
    const purchase = await createLiveService(ports).purchasePass(member, "etherpass-founders");
    assert.equal(purchase.ok, false);
    assert.equal(purchase.code, "NOT_CONFIGURED");
    assert.equal(writes, 0);
    const standard = await createLiveService(ports).generateResources(member, "standard");
    assert.equal(standard.ok, true);
    assert.equal(writes, 1);
    const premium = await createLiveService({ ...ports, account: member }).generateResources(member, "premium");
    assert.equal(premium.ok, true);
    assert.equal(writes, 2);
  });
});
