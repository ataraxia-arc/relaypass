#!/usr/bin/env node
/**
 * Local frontend-service lifecycle against Anvil.
 * This is not public Reactive Omni execution. The callback is delivered by
 * impersonating the local mock proxy, which is the contract's callback sender.
 */
import { spawn } from "node:child_process";
import { homedir } from "node:os";
import { createPublicClient, createWalletClient, http, parseEther } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { foundry } from "viem/chains";

const RPC = "http://127.0.0.1:8546";
const PK = "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80";
const PERMISSION = "0x3d3b7f9055d354b6a815f0c82e0ddfa3e875e2a8bac53073d720ec4ac5598e45";

const FOUNDRY = `${homedir()}/.foundry/bin`;

function startAnvil() {
  const child = spawn(`${FOUNDRY}/anvil`, ["--port", "8546", "--silent", "--chain-id", "31337"], {
    stdio: "ignore",
  });
  child.on("error", (error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
  return child;
}

function forgeCreate(contract, args) {
  return new Promise((resolve, reject) => {
    const command = [
      "create",
      contract,
      "--rpc-url",
      RPC,
      "--private-key",
      PK,
      "--broadcast",
    ];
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
      if (!match) reject(new Error(`No address in forge output\n${out}`));
      else resolve(match[1]);
    });
  });
}

async function waitForRpc() {
  for (let i = 0; i < 40; i += 1) {
    try {
      const response = await fetch(RPC, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "eth_chainId", params: [] }),
      });
      if (response.ok) return;
    } catch {
      // anvil is still starting
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error("Anvil did not answer on 8546.");
}

const anvil = startAnvil();
try {
  await waitForRpc();
  const account = privateKeyToAccount(PK);
  const registry = await forgeCreate("src/MembershipRegistry.sol:MembershipRegistry", [
    account.address,
    account.address,
    "1000000000000000",
    "2592000",
  ]);
  const proxy = await forgeCreate("test/mocks/MockCallbackProxy.sol:MockCallbackProxy", []);
  const controller = await forgeCreate("src/AccessController.sol:AccessController", [
    proxy,
    account.address,
    "84532",
    registry,
    "1",
    PERMISSION,
  ]);
  const arcade = await forgeCreate("src/EtherArcade.sol:EtherArcade", [controller, "1"]);

  const { createLiveService } = await import("../src/services/live-service.ts");
  const { deriveAccessStatus } = await import("../src/domain/synchronization.ts");
  const client = createPublicClient({ chain: foundry, transport: http(RPC) });
  const wallet = createWalletClient({ account, chain: foundry, transport: http(RPC) });
  const deployment = {
    environment: "local-anvil",
    status: "local",
    registry: { name: "MembershipRegistry", chainId: 31337, address: registry },
    coordinator: { name: "EtherPassCoordinator", chainId: 31337, address: account.address },
    controller: { name: "AccessController", chainId: 31337, address: controller },
    arcade: { name: "EtherArcade", chainId: 31337, address: arcade },
    subscriptionStatus: "local-mock",
    lifecycleVerified: false,
    fundingVerified: false,
    writesAuthorized: false,
  };
  const service = createLiveService({
    deployment,
    account: account.address,
    walletChainId: 31337,
    origin: client,
    destination: client,
    wallet,
    localAnvil: true,
  });

  const product = await service.getProduct("etherpass-founders");
  if (!product || product.priceWei !== parseEther("0.001")) {
    throw new Error(`Unexpected local price ${product?.priceWei?.toString()}`);
  }
  const purchased = await service.purchasePass(account.address, "etherpass-founders");
  if (!purchased.ok) throw new Error(purchased.message ?? "purchase failed");
  const membership = await service.getMembership(account.address, "etherpass-founders");
  if (!membership || membership.version !== 1) throw new Error("Origin membership was not recorded.");
  const before = await service.hasAccess(account.address, "etherpass-founders", "resource-generation");
  if (before) throw new Error("Destination access was granted before the callback.");
  const activating = deriveAccessStatus(
    { record: "present", active: true, expired: false, version: 1n },
    { record: "missing", active: false, expired: false, version: 0n, access: false },
  );
  if (activating.phase !== "activating") throw new Error(activating.phase);

  await client.request({ method: "anvil_impersonateAccount", params: [proxy] });
  await client.request({ method: "anvil_setBalance", params: [proxy, "0x8AC7230489E80000"] });
  const proxyWallet = createWalletClient({ account: proxy, chain: foundry, transport: http(RPC) });
  const controllerAbi = (await import("../src/contracts/abis/AccessController.json", { with: { type: "json" } })).default;
  await proxyWallet.writeContract({
    address: controller,
    abi: controllerAbi,
    functionName: "applyMembershipUpdate",
    args: [account.address, account.address, 1n, PERMISSION, BigInt(membership.expiresAt / 1000), true, 1n],
    account: proxy,
    chain: foundry,
  });
  const entitled = await service.hasAccess(account.address, "etherpass-founders", "resource-generation");
  if (!entitled) throw new Error("Callback did not open destination access.");

  const standard = await service.generateResources(account.address, "standard");
  if (!standard.ok || standard.data?.balance !== 10) throw new Error(`standard balance ${standard.data?.balance}`);
  const premium = await service.generateResources(account.address, "premium");
  if (!premium.ok || premium.data?.balance !== 60) throw new Error(`premium balance ${premium.data?.balance}`);

  const renewed = await service.renewPass(account.address, "etherpass-founders");
  if (!renewed.ok) throw new Error(renewed.message ?? "renew failed");
  const renewedMembership = await service.getMembership(account.address, "etherpass-founders");
  if (!renewedMembership || renewedMembership.version !== 2) throw new Error("Renewal did not bump the origin version.");
  await proxyWallet.writeContract({
    address: controller,
    abi: controllerAbi,
    functionName: "applyMembershipUpdate",
    args: [account.address, account.address, 1n, PERMISSION, BigInt(renewedMembership.expiresAt / 1000), true, 2n],
    account: proxy,
    chain: foundry,
  });

  const revoked = await service.revokePass(account.address, account.address, "etherpass-founders");
  if (!revoked.ok) throw new Error(revoked.message ?? "revoke failed");
  await proxyWallet.writeContract({
    address: controller,
    abi: controllerAbi,
    functionName: "applyMembershipUpdate",
    args: [account.address, account.address, 1n, PERMISSION, BigInt(renewedMembership.expiresAt / 1000), false, 3n],
    account: proxy,
    chain: foundry,
  });
  const denied = await service.generateResources(account.address, "premium");
  if (denied.ok) throw new Error("Premium generation succeeded after revocation.");
  const balance = await service.generateResources(account.address, "standard");
  if (!balance.ok || balance.data?.balance !== 70) throw new Error("Existing crystals were not preserved.");

  console.log(JSON.stringify({
    localLifecycle: "passed",
    publicReactive: false,
    registry,
    controller,
    arcade,
    note: "Callback delivery used anvil_impersonateAccount on the mock proxy. This is not a Lasna subscription.",
  }, null, 2));
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  anvil.kill("SIGTERM");
}
