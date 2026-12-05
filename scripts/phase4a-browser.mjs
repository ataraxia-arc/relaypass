#!/usr/bin/env node
/**
 * Browser journey against a Vite process that is given a local Anvil deployment.
 * The public manifest is not modified. This is not a wallet extension and not Lasna.
 */
import { spawn } from "node:child_process";
import fs from "node:fs";
import { homedir } from "node:os";
import { chromium } from "playwright";
import { http } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { sepolia } from "viem/chains";

const FOUNDRY = `${homedir()}/.foundry/bin`;
const ISSUER_KEY = "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80";
const MEMBER = "0x70997970C51812dc3A010C7d01b50e0d17dc79C8";
const PERMISSION = "0x3d3b7f9055d354b6a815f0c82e0ddfa3e875e2a8bac53073d720ec4ac5598e45";
const ORIGIN = "http://127.0.0.1:8556";
const DESTINATION = "http://127.0.0.1:8557";
const children = [];

function start(bin, args, extra = {}) {
  const child = spawn(bin, args, { stdio: "ignore", ...extra });
  children.push(child);
  return child;
}

function forgeCreate(rpc, contract, args) {
  return new Promise((resolve, reject) => {
    const command = ["create", contract, "--rpc-url", rpc, "--private-key", ISSUER_KEY, "--broadcast"];
    if (args.length) command.push("--constructor-args", ...args);
    const child = spawn(`${FOUNDRY}/forge`, command, { cwd: "/workspace/contracts" });
    let out = "";
    child.stdout.on("data", (chunk) => { out += chunk; });
    child.stderr.on("data", (chunk) => { out += chunk; });
    child.on("exit", (code) => {
      const match = out.match(/Deployed to: (0x[0-9a-fA-F]{40})/);
      if (code !== 0 || !match) reject(new Error(out));
      else resolve(match[1]);
    });
  });
}

async function waitHttp(url) {
  for (let i = 0; i < 160; i += 1) {
    try {
      const response = await fetch(url);
      if (response.ok) return;
    } catch { /* starting */ }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  const log = fs.existsSync("/tmp/etherpass-vite-8095.log") ? fs.readFileSync("/tmp/etherpass-vite-8095.log", "utf8") : "";
  throw new Error(`${url}\n${log}`);
}

async function waitFor(url) {
  for (let i = 0; i < 80; i += 1) {
    try {
      const response = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "eth_chainId", params: [] }) });
      if (response.ok) return;
    } catch { /* starting */ }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error(url);
}

start(`${FOUNDRY}/anvil`, ["--port", "8556", "--chain-id", "84532", "--silent"]);
start(`${FOUNDRY}/anvil`, ["--port", "8557", "--chain-id", "11155111", "--silent"]);

let browser;
try {
  await Promise.all([waitFor(ORIGIN), waitFor(DESTINATION)]);
  const issuer = privateKeyToAccount(ISSUER_KEY);
  const registry = await forgeCreate(ORIGIN, "src/MembershipRegistry.sol:MembershipRegistry", [issuer.address, issuer.address, "1000000000000000", "2592000"]);
  const proxy = await forgeCreate(DESTINATION, "test/mocks/MockCallbackProxy.sol:MockCallbackProxy", []);
  const controller = await forgeCreate(DESTINATION, "src/AccessController.sol:AccessController", [proxy, issuer.address, "84532", registry, "1", PERMISSION]);
  const arcade = await forgeCreate(DESTINATION, "src/EtherArcade.sol:EtherArcade", [controller, "1"]);
  const coordinator = await forgeCreate(ORIGIN, "src/EtherPassCoordinator.sol:EtherPassCoordinator", [registry, issuer.address]);
  const deployment = JSON.stringify({ registry, controller, arcade, coordinator, issuer: issuer.address });
  const log = fs.openSync("/tmp/etherpass-vite-8095.log", "w");
  start("/workspace/node_modules/.bin/vite", ["dev", "--host", "127.0.0.1", "--port", "8095"], {
    cwd: "/workspace",
    stdio: ["ignore", log, log],
    env: {
      ...process.env,
      VITE_ETHERPASS_LOCAL_RPC: ORIGIN,
      VITE_ETHERPASS_LOCAL_DESTINATION_RPC: DESTINATION,
      VITE_ETHERPASS_LOCAL_DEPLOYMENT: deployment,
    },
  });
  await waitHttp("http://127.0.0.1:8095/");

  browser = await chromium.launch({ headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  await context.addInitScript({
    content: `
      const origin = ${JSON.stringify(ORIGIN)};
      const destination = ${JSON.stringify(DESTINATION)};
      const member = ${JSON.stringify(MEMBER)};
      const listeners = {};
      const saved = sessionStorage.getItem("etherpass-mock-wallet");
      const parsed = saved ? JSON.parse(saved) : null;
      const state = {
        chainId: parsed && parsed.chainId ? parsed.chainId : "0x14a34",
        accounts: parsed && parsed.accounts ? parsed.accounts : [member],
      };
      const persist = () => sessionStorage.setItem("etherpass-mock-wallet", JSON.stringify(state));
      const emit = (event, ...args) => { for (const listener of listeners[event] ?? []) listener(...args); };
      window.__etherpass = {
        setAccount(next) {
          state.accounts = [next];
          persist();
          emit("accountsChanged", state.accounts);
        },
      };
      const forward = async (method, params) => {
        const response = await fetch(state.chainId === "0xaa36a7" ? destination : origin, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
        });
        const body = await response.json();
        if (body.error) throw new Error(body.error.message || "rpc error");
        return body.result;
      };
      window.ethereum = {
        request: async ({ method, params }) => {
          if (method === "eth_requestAccounts" || method === "eth_accounts") return state.accounts;
          if (method === "eth_chainId") return state.chainId;
          if (method === "wallet_switchEthereumChain") {
            state.chainId = params[0].chainId;
            persist();
            emit("chainChanged", state.chainId);
            return null;
          }
          if (method === "wallet_revokePermissions") {
            state.accounts = [];
            emit("accountsChanged", []);
            return null;
          }
          return forward(method, params);
        },
        on(event, listener) { (listeners[event] ??= []).push(listener); },
        removeListener() {},
      };
    `,
  });
  const page = await context.newPage();
  await page.goto("http://127.0.0.1:8095/settings", { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => {
    const el = document.querySelector('[data-testid="app-mode"]');
    return Boolean(el && Object.keys(el).some((key) => key.startsWith("__reactProps")));
  });
  await page.getByTestId("app-mode").selectOption("live");
  await page.getByTestId("wallet-menu").click();
  await page.waitForTimeout(500);
  const labels = await page.locator("button").allInnerTexts();
  if (!labels.some((label) => label.startsWith("Connect ") && label !== "Connect wallet")) {
    throw new Error(labels.join(" | "));
  }
  await page.getByRole("button", { name: /^Connect (?!wallet)/ }).click();
  await page.getByTestId("wallet-menu").filter({ hasText: "0x7099" }).waitFor({ timeout: 15000 });

  const rpc = async (url, method, params = []) => {
    const response = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
    });
    const body = await response.json();
    if (body.error) throw new Error(body.error.message || method);
    return body.result;
  };
  const switchChain = async (label) => {
    await page.getByTestId("wallet-menu").click();
    await page.getByRole("button", { name: label }).click();
    await page.keyboard.press("Escape");
  };
  const selectAccount = async (address) => {
    await page.evaluate((next) => window.__etherpass.setAccount(next), address);
    await page.getByTestId("wallet-menu").filter({ hasText: address.slice(0, 6) }).waitFor({ timeout: 15000 });
  };

  await page.goto("http://127.0.0.1:8095/explore", { waitUntil: "domcontentloaded" });
  await page.getByTestId("live-price").waitFor();
  const listed = await page.getByTestId("live-price").innerText();
  if (!listed.includes("0.001")) throw new Error(`explore price ${listed}`);
  await page.getByTestId("pass-etherpass-founders").click();
  await page.getByTestId("buy-pass").click();
  await page.getByTestId("checkout-price").waitFor();
  const price = await page.getByTestId("checkout-price").innerText();
  if (!price.includes("0.001")) throw new Error(`price ${price}`);

  await rpc(ORIGIN, "anvil_setAutomine", [false]);
  await page.getByTestId("checkout-pay-live").click();
  await page.getByText("was not submitted again").waitFor({ timeout: 40000 });
  const pendingRaw = await page.evaluate(() => localStorage.getItem("etherpass-live-ops-v1"));
  const pendingOps = JSON.parse(pendingRaw ?? "[]");
  if (pendingOps.length !== 1 || pendingOps[0].phase !== "confirmation-delayed" || pendingOps[0].account.toLowerCase() !== MEMBER.toLowerCase()) {
    throw new Error(`pending storage ${pendingRaw}`);
  }
  await rpc(ORIGIN, "anvil_mine");
  await rpc(ORIGIN, "anvil_setAutomine", [true]);

  await page.goto("http://127.0.0.1:8095/my-passes", { waitUntil: "domcontentloaded" });
  await page.getByText("version 1").waitFor({ timeout: 20000 });
  await page.getByText("destination synchronization is still pending").waitFor();
  await page.waitForFunction(() => {
    const raw = localStorage.getItem("etherpass-live-ops-v1");
    return Boolean(raw && JSON.parse(raw).some((item) => item.kind === "purchase" && item.phase === "confirmed"));
  });
  await page.getByTestId("live-resync").click();
  await page.getByText("Resync submitted").waitFor({ timeout: 20000 });
  await page.getByText("version 1").waitFor();

  await switchChain("Ethereum Sepolia");
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.getByText("version 1").waitFor({ timeout: 20000 });
  await page.goto("http://127.0.0.1:8095/apps/arcade", { waitUntil: "domcontentloaded" });
  await page.getByTestId("generate-premium").click();
  try {
    await page.getByText(/rejected|reverted|not confirmed/i).waitFor({ timeout: 20000 });
  } catch (error) {
    throw new Error(`${await page.locator("body").innerText()}\n${error instanceof Error ? error.message : error}`);
  }

  const controllerAbi = (await import("../src/contracts/abis/AccessController.json", { with: { type: "json" } })).default;
  const registryAbi = (await import("../src/contracts/abis/MembershipRegistry.json", { with: { type: "json" } })).default;
  const { createPublicClient, createWalletClient } = await import("viem");
  const { baseSepolia } = await import("viem/chains");
  const destinationClient = createPublicClient({ chain: sepolia, transport: http(DESTINATION) });
  const originClient = createPublicClient({ chain: baseSepolia, transport: http(ORIGIN) });
  const readMembership = () => originClient.readContract({
    address: registry,
    abi: registryAbi,
    functionName: "getMembership",
    args: [MEMBER, 1n],
  });
  const deliver = async (active, version, expiresAt) => {
    const proxyWallet = createWalletClient({ account: proxy, chain: sepolia, transport: http(DESTINATION) });
    await proxyWallet.writeContract({
      address: controller,
      abi: controllerAbi,
      functionName: "applyMembershipUpdate",
      args: [issuer.address, MEMBER, 1n, PERMISSION, expiresAt, active, version],
      account: proxy,
      chain: sepolia,
    });
  };
  await destinationClient.request({ method: "anvil_impersonateAccount", params: [proxy] });
  await destinationClient.request({ method: "anvil_setBalance", params: [proxy, "0x8AC7230489E80000"] });
  const membership = await readMembership();
  await deliver(true, 1n, membership.expiresAt);
  await page.getByTestId("generate-premium").click();
  await page.getByText("On-chain balance 50").waitFor({ timeout: 30000 });
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.getByTestId("generate-standard").click();
  await page.getByText("On-chain balance 60").waitFor({ timeout: 30000 });

  await switchChain("Switch to Base Sepolia");
  await page.goto("http://127.0.0.1:8095/my-passes", { waitUntil: "domcontentloaded" });
  await page.getByTestId("live-renew").click();
  await page.getByText("Renewal confirmed on origin").waitFor({ timeout: 30000 });
  await page.getByText("version 2").waitFor({ timeout: 20000 });
  const renewed = await readMembership();
  if (renewed.version !== 2n || renewed.expiresAt === membership.expiresAt) throw new Error("renewal did not extend the origin membership");
  await deliver(true, renewed.version, renewed.expiresAt);
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.getByText("destination access is active").waitFor({ timeout: 20000 });

  await selectAccount(issuer.address);
  await page.goto("http://127.0.0.1:8095/studio", { waitUntil: "domcontentloaded" });
  await page.getByText("This wallet is the Founders issuer.").waitFor();
  await page.getByTestId("issuer-proceeds").click();
  await page.getByTestId("issuer-proceeds-value").waitFor();
  const proceeds = await page.getByTestId("issuer-proceeds-value").innerText();
  if (!proceeds.includes("0.002")) throw new Error(`proceeds ${proceeds}`);
  await page.getByTestId("issuer-withdraw").click();
  await page.getByText("Withdrawal confirmed").waitFor({ timeout: 30000 });
  await page.getByTestId("issuer-member").fill(MEMBER);
  await page.getByTestId("issuer-inspect").click();
  await page.getByTestId("issuer-inspection").getByText("destination access is active").waitFor();
  await page.getByTestId("issuer-revoke").click();
  await page.getByRole("button", { name: "Revoke", exact: true }).click();
  await page.getByText(/Confirmed 0x/).waitFor({ timeout: 30000 });
  await page.getByTestId("issuer-inspection").getByText("revoked").waitFor();
  await page.getByTestId("issuer-inspection").getByText("destination access is active").waitFor();
  const revoked = await readMembership();
  if (revoked.active) throw new Error("origin revoke did not stick");
  await deliver(false, revoked.version, revoked.expiresAt);

  await selectAccount(MEMBER);
  await switchChain("Ethereum Sepolia");
  await page.goto("http://127.0.0.1:8095/apps/arcade", { waitUntil: "domcontentloaded" });
  await page.getByTestId("generate-premium").click();
  try {
    await page.getByText(/rejected|reverted|not confirmed/i).waitFor({ timeout: 20000 });
  } catch (error) {
    throw new Error(`${await page.locator("body").innerText()}\n${error instanceof Error ? error.message : error}`);
  }
  await page.getByTestId("generate-standard").click();
  await page.getByText("On-chain balance 70").waitFor({ timeout: 30000 });
  console.log(JSON.stringify({ browser: "passed", extension: false, publicManifest: "unchanged", registry, controller, mockCallback: true }, null, 2));
} catch (error) {
  console.error(error instanceof Error ? error.stack ?? error.message : error);
  process.exitCode = 1;
} finally {
  if (browser) await browser.close();
  for (const child of children) child.kill("SIGTERM");
}
