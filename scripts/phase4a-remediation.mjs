#!/usr/bin/env node
/**
 * Local Phase 4A remediation. Anvil only.
 * Callback delivery impersonates the mock proxy. That is not Reactive Lasna.
 * Transaction replacement and cancellation are real local transactions.
 */
import { spawn } from "node:child_process";
import { homedir } from "node:os";
import { createPublicClient, createWalletClient, custom, http, parseEther, parseGwei } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { baseSepolia, sepolia } from "viem/chains";
import { reactiveLasna } from "../src/config/wagmi.ts";

const FOUNDRY = `${homedir()}/.foundry/bin`;
const PERMISSION = "0x3d3b7f9055d354b6a815f0c82e0ddfa3e875e2a8bac53073d720ec4ac5598e45";
const ISSUER_KEY = "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80";
const MEMBER_KEY = "0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d";
const OTHER_KEY = "0x5de4111afa1a4b94908f83103eb1f1706367c2e68ca870fc3fb9a804cdab365a";
const FRESH_KEY = "0x7c852118294e51e653712a81e05800f419141751be58f605c371e15141b007a6";
const ORIGIN = "http://127.0.0.1:8546";
const DESTINATION = "http://127.0.0.1:8547";
const LASNA = "http://127.0.0.1:8548";

const children = [];

function start(port, chainId) {
  const child = spawn(`${FOUNDRY}/anvil`, ["--port", String(port), "--chain-id", String(chainId), "--silent"], { stdio: "ignore" });
  child.on("error", (error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
  children.push(child);
}

function forgeCreate(rpc, contract, args) {
  return new Promise((resolve, reject) => {
    const command = ["create", contract, "--rpc-url", rpc, "--private-key", ISSUER_KEY, "--broadcast"];
    if (args.length > 0) command.push("--constructor-args", ...args);
    const child = spawn(`${FOUNDRY}/forge`, command, { cwd: "/workspace/contracts" });
    let out = "";
    child.stdout.on("data", (chunk) => {
      out += chunk;
    });
    child.stderr.on("data", (chunk) => {
      out += chunk;
    });
    child.on("exit", (code) => {
      if (code !== 0) {
        reject(new Error(`${contract} failed\n${out}`));
        return;
      }
      const match = out.match(/Deployed to: (0x[0-9a-fA-F]{40})/);
      if (!match) reject(new Error(`No address\n${out}`));
      else resolve(match[1]);
    });
  });
}

async function waitFor(url) {
  for (let i = 0; i < 40; i += 1) {
    try {
      const response = await fetch(url, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "eth_chainId", params: [] }),
      });
      if (response.ok) return;
    } catch {
      // still starting
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error(`RPC did not answer ${url}`);
}

function deployment(registry, controller, arcade, coordinator) {
  return {
    environment: "local-anvil",
    status: "local",
    registry: { name: "MembershipRegistry", chainId: 84532, address: registry },
    coordinator: { name: "EtherPassCoordinator", chainId: 5318007, address: coordinator },
    controller: { name: "AccessController", chainId: 11155111, address: controller },
    arcade: { name: "EtherArcade", chainId: 11155111, address: arcade },
    subscriptionStatus: "local-mock",
    lifecycleVerified: false,
    fundingVerified: false,
    writesAuthorized: false,
  };
}

start(8546, 84532);
start(8547, 11155111);
start(8548, 5318007);

try {
  await Promise.all([waitFor(ORIGIN), waitFor(DESTINATION), waitFor(LASNA)]);
  const issuer = privateKeyToAccount(ISSUER_KEY);
  const member = privateKeyToAccount(MEMBER_KEY);
  const other = privateKeyToAccount(OTHER_KEY);
  const fresh = privateKeyToAccount(FRESH_KEY);
  const registry = await forgeCreate(ORIGIN, "src/MembershipRegistry.sol:MembershipRegistry", [
    issuer.address,
    issuer.address,
    "1000000000000000",
    "2592000",
  ]);
  const proxy = await forgeCreate(DESTINATION, "test/mocks/MockCallbackProxy.sol:MockCallbackProxy", []);
  const controller = await forgeCreate(DESTINATION, "src/AccessController.sol:AccessController", [
    proxy,
    issuer.address,
    "84532",
    registry,
    "1",
    PERMISSION,
  ]);
  const arcade = await forgeCreate(DESTINATION, "src/EtherArcade.sol:EtherArcade", [controller, "1"]);
  const coordinator = await forgeCreate(LASNA, "src/EtherPassCoordinator.sol:EtherPassCoordinator", [registry, issuer.address]);

  const { createLiveService, readProceeds, withdrawProceeds, ChainReadError } = await import("../src/services/live-service.ts");
  const origin = createPublicClient({ chain: baseSepolia, transport: http(ORIGIN) });
  const destination = createPublicClient({ chain: sepolia, transport: http(DESTINATION) });
  const lasna = createPublicClient({ chain: reactiveLasna, transport: http(LASNA) });
  const config = deployment(registry, controller, arcade, coordinator);

  const memberOrigin = createWalletClient({ account: member, chain: baseSepolia, transport: http(ORIGIN) });
  const memberDestination = createWalletClient({ account: member, chain: sepolia, transport: http(DESTINATION) });
  const issuerOrigin = createWalletClient({ account: issuer, chain: baseSepolia, transport: http(ORIGIN) });

  const memberService = createLiveService({
    deployment: config,
    account: member.address,
    walletChainId: 1,
    origin,
    destination,
    wallet: memberOrigin,
    localAnvil: true,
  });
  const product = await memberService.getProduct("etherpass-founders");
  if (product?.priceWei !== parseEther("0.001")) throw new Error("price was not read from Base while the wallet chain id was 1");
  const entitledOnOtherChain = await memberService.hasAccess(member.address, "etherpass-founders", "resource-generation");
  if (entitledOnOtherChain) throw new Error("destination access was granted before a purchase");
  const originRegistry = await lasna.readContract({
    address: coordinator,
    abi: (await import("../src/contracts/abis/EtherPassCoordinator.json", { with: { type: "json" } })).default,
    functionName: "originRegistry",
  });
  if (originRegistry.toLowerCase() !== registry.toLowerCase()) throw new Error("coordinator read did not use the Lasna client");
  const intended = await lasna.readContract({
    address: coordinator,
    abi: (await import("../src/contracts/abis/EtherPassCoordinator.json", { with: { type: "json" } })).default,
    functionName: "subscriptionIntended",
  });
  if (intended !== false) throw new Error("subscriptionIntended was treated as an active subscription");

  const failingOrigin = createPublicClient({
    chain: baseSepolia,
    transport: custom({
      async request() {
        throw new Error("origin timeout");
      },
    }),
  });
  const degraded = createLiveService({
    deployment: config,
    account: member.address,
    walletChainId: 11155111,
    origin: failingOrigin,
    destination,
    localAnvil: true,
  });
  let originFailed = false;
  try {
    await degraded.getMembership(member.address, "etherpass-founders");
  } catch (error) {
    originFailed = error instanceof ChainReadError || error instanceof Error;
  }
  if (!originFailed) throw new Error("a failed origin read was treated as an empty membership");
  if (await degraded.hasAccess(member.address, "etherpass-founders", "resource-generation")) {
    throw new Error("destination access changed because the origin RPC failed");
  }

  const buying = createLiveService({
    deployment: config,
    account: member.address,
    walletChainId: 84532,
    origin,
    destination,
    wallet: memberOrigin,
    localAnvil: true,
    deploymentId: "local-anvil",
    storage: memoryStorage(),
  });
  const purchased = await buying.purchasePass(member.address, "etherpass-founders");
  if (!purchased.ok) throw new Error(purchased.message ?? "purchase failed");
  const membership = await buying.getMembership(member.address, "etherpass-founders");
  if (membership?.version !== 1) throw new Error("origin version was not 1");
  const before = await buying.hasAccess(member.address, "etherpass-founders", "resource-generation");
  if (before) throw new Error("premium opened before the callback");

  await origin.request({ method: "evm_increaseTime", params: [3601] });
  await origin.request({ method: "evm_mine", params: [] });
  const resynced = await buying.resyncMembership(member.address, member.address, "etherpass-founders");
  if (!resynced.ok) throw new Error(resynced.message ?? "resync failed");
  const afterResync = await buying.getMembership(member.address, "etherpass-founders");
  if (afterResync?.version !== 1 || afterResync.expiresAt !== membership.expiresAt) {
    throw new Error("resync changed the version or expiration");
  }

  const controllerAbi = (await import("../src/contracts/abis/AccessController.json", { with: { type: "json" } })).default;
  await destination.request({ method: "anvil_impersonateAccount", params: [proxy] });
  await destination.request({ method: "anvil_setBalance", params: [proxy, "0x8AC7230489E80000"] });
  const proxyWallet = createWalletClient({ account: proxy, chain: sepolia, transport: http(DESTINATION) });
  await proxyWallet.writeContract({
    address: controller,
    abi: controllerAbi,
    functionName: "applyMembershipUpdate",
    args: [issuer.address, member.address, 1n, PERMISSION, BigInt(membership.expiresAt / 1000), true, 1n],
    account: proxy,
    chain: sepolia,
  });
  if (!(await buying.hasAccess(member.address, "etherpass-founders", "resource-generation"))) {
    throw new Error("callback did not open access");
  }

  const arcadeService = createLiveService({
    deployment: config,
    account: member.address,
    walletChainId: 11155111,
    origin,
    destination,
    wallet: memberDestination,
    localAnvil: true,
  });
  const standard = await arcadeService.generateResources(member.address, "standard");
  if (!standard.ok || standard.data?.balance !== 10) throw new Error(`standard ${standard.data?.balance}`);
  const premium = await arcadeService.generateResources(member.address, "premium");
  if (!premium.ok || premium.data?.balance !== 60) throw new Error(`premium ${premium.data?.balance}`);

  const denied = await buying.revokePass(member.address, member.address, "etherpass-founders");
  if (denied.ok) throw new Error("a member revoked their own pass");
  const issuerPorts = {
    deployment: config,
    account: issuer.address,
    walletChainId: 84532,
    origin,
    destination,
    wallet: issuerOrigin,
    localAnvil: true,
  };
  const issuerService = createLiveService(issuerPorts);
  const proceeds = await readProceeds(issuerPorts, issuer.address);
  if (proceeds !== parseEther("0.001")) throw new Error(`proceeds ${proceeds}`);
  const withdrawn = await withdrawProceeds(issuerPorts, proceeds);
  if (!withdrawn.ok) throw new Error(withdrawn.message ?? "withdraw failed");
  if ((await readProceeds(issuerPorts, issuer.address)) !== 0n) throw new Error("proceeds remained");
  const memberWithdraw = await withdrawProceeds(
    {
      deployment: config,
      account: member.address,
      walletChainId: 84532,
      origin,
      destination,
      wallet: memberOrigin,
      localAnvil: true,
    },
    1n,
  );
  if (memberWithdraw.ok) throw new Error("a member withdrew issuer proceeds");

  const revoked = await issuerService.revokePass(issuer.address, member.address, "etherpass-founders");
  if (!revoked.ok) throw new Error(revoked.message ?? "issuer revoke failed");
  const revokedMembership = await buying.getMembership(member.address, "etherpass-founders");
  if (revokedMembership?.active) throw new Error("origin was not revoked");
  if (!(await buying.hasAccess(member.address, "etherpass-founders", "resource-generation"))) {
    throw new Error("destination access disappeared before the callback");
  }
  await proxyWallet.writeContract({
    address: controller,
    abi: controllerAbi,
    functionName: "applyMembershipUpdate",
    args: [issuer.address, member.address, 1n, PERMISSION, BigInt(membership.expiresAt / 1000), false, revokedMembership.version],
    account: proxy,
    chain: sepolia,
  });
  const premiumDenied = await arcadeService.generateResources(member.address, "premium");
  if (premiumDenied.ok) throw new Error("premium succeeded after revocation");
  const stillThere = await arcadeService.generateResources(member.address, "standard");
  if (!stillThere.ok || stillThere.data?.balance !== 70) throw new Error("crystals were not preserved");

  await origin.request({ method: "anvil_setAutomine", params: [false] });
  const replacement = await replacePurchase(origin, fresh);
  await origin.request({ method: "anvil_setAutomine", params: [true] });
  if (replacement.kind !== "repriced") throw new Error(`expected repriced, got ${replacement.kind}`);
  const cancel = await cancelPurchase(origin, other, registry);
  const ghost = await buying.getMembership(other.address, "etherpass-founders");
  if (ghost) throw new Error("a cancelled purchase created a membership");
  if (cancel.kind !== "cancelled") throw new Error(`expected cancelled, got ${cancel.kind}`);

  console.log(JSON.stringify({
    remediation: "passed",
    publicReactive: false,
    extension: false,
    registry,
    controller,
    arcade,
    coordinator,
    operations: ["purchase", "resync", "standard", "premium", "revoke", "withdraw", "repriced-transfer", "cancelled-purchase"],
  }, null, 2));
} catch (error) {
  console.error(error instanceof Error ? error.stack ?? error.message : error);
  process.exitCode = 1;
} finally {
  for (const child of children) child.kill("SIGTERM");
}

function memoryStorage() {
  let raw = null;
  return {
    getItem: () => raw,
    setItem: (_key, value) => {
      raw = value;
    },
  };
}

async function replacePurchase(client, account) {
  const { createWalletClient, http } = await import("viem");
  const { baseSepolia } = await import("viem/chains");
  const wallet = createWalletClient({ account, chain: baseSepolia, transport: http(ORIGIN) });
  const nonce = await client.getTransactionCount({ address: account.address });
  const value = 1n;
  const first = await wallet.sendTransaction({
    account,
    to: account.address,
    value,
    nonce,
    gasPrice: parseGwei("1"),
    chain: baseSepolia,
  });
  const second = await wallet.sendTransaction({
    account,
    to: account.address,
    value,
    nonce,
    gasPrice: parseGwei("3"),
    chain: baseSepolia,
  });
  const { settleReceipt } = await import("../src/blockchain/replacement.ts");
  const pending = settleReceipt(client, first, {
    from: account.address,
    to: account.address,
    input: "0x",
    value,
    nonce,
  });
  await client.request({ method: "anvil_mine", params: ["0x1"] });
  const settled = await pending;
  return { kind: settled.ok ? settled.replacement : settled.phase, second };
}

async function cancelPurchase(client, account, registry) {
  const { encodeFunctionData, createWalletClient, http } = await import("viem");
  const { baseSepolia } = await import("viem/chains");
  const registryAbi = (await import("../src/contracts/abis/MembershipRegistry.json", { with: { type: "json" } })).default;
  const data = encodeFunctionData({ abi: registryAbi, functionName: "purchasePass", args: [1n] });
  const wallet = createWalletClient({ account, chain: baseSepolia, transport: http(ORIGIN) });
  await client.request({ method: "anvil_setAutomine", params: [false] });
  const nonce = await client.getTransactionCount({ address: account.address });
  const first = await wallet.sendTransaction({
    account,
    to: registry,
    data,
    value: parseEther("0.001"),
    nonce,
    gasPrice: parseGwei("1"),
    chain: baseSepolia,
  });
  await wallet.sendTransaction({
    account,
    to: account.address,
    value: 0n,
    nonce,
    gasPrice: parseGwei("3"),
    chain: baseSepolia,
  });
  const { settleReceipt } = await import("../src/blockchain/replacement.ts");
  const pending = settleReceipt(client, first, {
    from: account.address,
    to: registry,
    input: data,
    value: parseEther("0.001"),
    nonce,
  });
  await client.request({ method: "anvil_mine", params: ["0x1"] });
  const settled = await pending;
  await client.request({ method: "anvil_setAutomine", params: [true] });
  return { kind: settled.ok ? "confirmed" : settled.phase };
}
