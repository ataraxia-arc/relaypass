#!/usr/bin/env node
/**
 * Mocked EIP-1193 provider. This does not touch a browser extension, a seed,
 * or a transaction. Public RPC hosts are intercepted and answered locally.
 */
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { decodeFunctionData, encodeAbiParameters, encodeFunctionResult } from "viem";

const BASE = process.env.ACCEPTANCE_BASE || "http://127.0.0.1:8080";
const MEMBER = "0x1111111111111111111111111111111111111111";
const NEXT = "0x2222222222222222222222222222222222222222";
const ONE_ETH = 10n ** 18n;
const multicallAbi = [
  {
    name: "aggregate3",
    type: "function",
    stateMutability: "payable",
    inputs: [
      {
        name: "calls",
        type: "tuple[]",
        components: [
          { name: "target", type: "address" },
          { name: "allowFailure", type: "bool" },
          { name: "callData", type: "bytes" },
        ],
      },
    ],
    outputs: [
      {
        name: "returnData",
        type: "tuple[]",
        components: [
          { name: "success", type: "bool" },
          { name: "returnData", type: "bytes" },
        ],
      },
    ],
  },
];

function rpcResult(request) {
  const method = request?.method;
  if (method === "eth_chainId") return "0x14a34";
  if (method === "eth_blockNumber") return "0x10";
  if (method === "eth_getBalance") return "0xde0b6b3a7640000";
  if (method === "eth_getCode") return "0x";
  if (method === "eth_call") {
    const data = request.params?.[0]?.data;
    try {
      const decoded = decodeFunctionData({ abi: multicallAbi, data });
      if (decoded.functionName === "aggregate3") {
        const word = encodeAbiParameters([{ type: "uint256" }], [ONE_ETH]);
        return encodeFunctionResult({
          abi: multicallAbi,
          functionName: "aggregate3",
          result: decoded.args[0].map(() => ({ success: true, returnData: word })),
        });
      }
    } catch {
      return "0x";
    }
  }
  if (method === "eth_estimateGas") return "0x5208";
  if (method === "eth_gasPrice" || method === "eth_maxPriorityFeePerGas") return "0x3b9aca00";
  if (method === "eth_getTransactionCount") return "0x0";
  if (method === "net_version") return "84532";
  return "0x0";
}

async function installRpc(page) {
  const fulfill = async (route) => {
    let payload;
    try {
      payload = route.request().postDataJSON();
    } catch {
      payload = null;
    }
    const answer = rpcResult;
    const body = Array.isArray(payload)
      ? payload.map((request) => ({ jsonrpc: "2.0", id: request.id, result: answer(request) }))
      : { jsonrpc: "2.0", id: payload?.id ?? 1, result: answer(payload) };
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) });
  };
  await page.route("https://sepolia.base.org/**", fulfill);
  await page.route("https://ethereum-sepolia-rpc.publicnode.com/**", fulfill);
  await page.route("https://lasna-rpc.rnk.dev/**", fulfill);
}

async function installProvider(context) {
  await context.addInitScript(() => {
    const listeners = {};
    const state = {
      accounts: [],
      chainId: "0x14a34",
      connected: false,
      rejectConnect: false,
      rejectSwitch: false,
      methods: [],
    };
    const emit = (event, ...args) => {
      for (const listener of listeners[event] ?? []) listener(...args);
    };
    const provider = {
      isEtherPassHarness: true,
      request: async ({ method, params }) => {
        state.methods.push(method);
        if (method === "eth_accounts") return state.connected ? [...state.accounts] : [];
        if (method === "eth_chainId") return state.chainId;
        if (method === "wallet_requestPermissions" || method === "eth_requestAccounts") {
          if (state.rejectConnect) {
            const error = new Error("User rejected the request");
            error.code = 4001;
            throw error;
          }
          state.connected = true;
          if (state.accounts.length === 0) state.accounts = ["0x1111111111111111111111111111111111111111"];
          if (method === "wallet_requestPermissions") {
            return [{ parentCapability: "eth_accounts", caveats: [{ type: "restrictReturnedAccounts", value: [...state.accounts] }] }];
          }
          return [...state.accounts];
        }
        if (method === "wallet_revokePermissions") {
          state.connected = false;
          state.accounts = [];
          return null;
        }
        if (method === "wallet_switchEthereumChain") {
          if (state.rejectSwitch) {
            const error = new Error("User rejected the request");
            error.code = 4001;
            throw error;
          }
          state.chainId = params?.[0]?.chainId ?? state.chainId;
          queueMicrotask(() => emit("chainChanged", state.chainId));
          return null;
        }
        if (method === "eth_sendTransaction" || method === "eth_sign" || method === "personal_sign" || method === "eth_signTypedData_v4") {
          const error = new Error("This harness does not sign or send transactions");
          error.code = 4001;
          throw error;
        }
        return null;
      },
      on(event, listener) {
        (listeners[event] ??= []).push(listener);
      },
      removeListener(event, listener) {
        listeners[event] = (listeners[event] ?? []).filter((item) => item !== listener);
      },
    };
    window.__etherpassHarness = { state, emit };
    Object.defineProperty(window, "ethereum", { configurable: true, writable: true, value: provider });
  });
}

async function openLiveWallet(page) {
  await page.goto(`${BASE}/settings`, { waitUntil: "domcontentloaded", timeout: 30000 });
  await page.getByTestId("demo-banner").waitFor({ timeout: 15000 });
  await page.waitForFunction(() => {
    const el = document.querySelector('[data-testid="app-mode"]');
    return Boolean(el && Object.keys(el).some((key) => key.startsWith("__reactProps")));
  });
  await page.getByTestId("app-mode").selectOption("live");
  await page.waitForFunction(() => (document.querySelector('[data-testid="demo-banner"]')?.textContent ?? "").includes("Live mode"));
  await page.getByTestId("wallet-menu").click();
}

const browser = await chromium.launch({
  headless: true,
  args: ["--no-sandbox", "--disable-dev-shm-usage"],
});

const report = { harness: "mocked-eip-1193", extension: false, transactions: 0, cases: [] };

try {
  {
    const context = await browser.newContext();
    const page = await context.newPage({ viewport: { width: 1280, height: 800 } });
    await page.goto(`${BASE}/settings`, { waitUntil: "domcontentloaded", timeout: 30000 });
    await page.getByTestId("demo-banner").waitFor({ timeout: 15000 });
    await page.waitForFunction(() => {
      const el = document.querySelector('[data-testid="app-mode"]');
      return Boolean(el && Object.keys(el).some((key) => key.startsWith("__reactProps")));
    });
    await page.getByTestId("app-mode").selectOption("live");
    await page.waitForFunction(() => (document.querySelector('[data-testid="demo-banner"]')?.textContent ?? "").includes("Live mode"));
    await page.getByTestId("wallet-menu").click();
    await page.getByText("No injected wallet was found in this browser.").waitFor();
    report.cases.push("missing-provider");
    await context.close();
  }

  const context = await browser.newContext();
  await installProvider(context);
  const page = await context.newPage({ viewport: { width: 1280, height: 800 } });
  await installRpc(page);

  await openLiveWallet(page);
  await page.evaluate(() => {
    window.__etherpassHarness.state.rejectConnect = true;
  });
  await page.getByRole("button", { name: "Connect Injected" }).click();
  await page.locator("p.text-pink").getByText(/rejected/i).waitFor();
  report.cases.push("connection-rejected");

  await page.evaluate(() => {
    window.__etherpassHarness.state.rejectConnect = false;
  });
  await page.getByRole("button", { name: "Connect Injected" }).click();
  const popover = page.locator("[data-radix-popper-content-wrapper]");
  await popover.getByText(MEMBER, { exact: true }).waitFor();
  await popover.getByText("Base Sepolia").waitFor();
  await popover.getByText(/1 ETH/).waitFor({ timeout: 10000 });
  report.cases.push("connected-balance");

  await page.evaluate((next) => {
    window.__etherpassHarness.state.accounts = [next];
    window.__etherpassHarness.emit("accountsChanged", [next]);
  }, NEXT);
  await popover.getByText(NEXT, { exact: true }).waitFor();
  report.cases.push("account-changed");

  await page.evaluate(() => {
    window.__etherpassHarness.state.chainId = "0x1";
    window.__etherpassHarness.emit("chainChanged", "0x1");
  });
  await popover.getByText("Unsupported network").waitFor();
  report.cases.push("unsupported-network");

  await page.evaluate(() => {
    window.__etherpassHarness.state.rejectSwitch = true;
  });
  await popover.getByRole("button", { name: "Switch to Base Sepolia" }).click();
  await popover.locator("p.text-pink").getByText(/rejected/i).waitFor();
  await popover.getByText("Unsupported network").waitFor();
  report.cases.push("switch-rejected");

  await page.evaluate(() => {
    window.__etherpassHarness.state.rejectSwitch = false;
  });
  await popover.getByRole("button", { name: "Switch to Base Sepolia" }).click();
  await popover.getByText("Base Sepolia").waitFor();
  await popover.getByRole("button", { name: "Switch to Base Sepolia" }).waitFor({ state: "hidden" });
  report.cases.push("switch-supported");

  await popover.getByRole("button", { name: "Disconnect" }).click();
  await popover.getByRole("button", { name: "Connect Injected" }).waitFor();
  assert.equal(await popover.getByText(NEXT, { exact: true }).count(), 0);
  report.cases.push("disconnected");

  const methods = await page.evaluate(() => window.__etherpassHarness.state.methods);
  const forbidden = methods.filter((method) => /sendTransaction|eth_sign|personal_sign|signTypedData/.test(method));
  assert.deepEqual(forbidden, []);
  report.requestedMethods = [...new Set(methods)];
  await context.close();
} finally {
  await browser.close();
}

console.log(JSON.stringify({ ok: true, ...report }, null, 2));
