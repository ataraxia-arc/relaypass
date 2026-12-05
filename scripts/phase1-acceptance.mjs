/**
 * Public workspace acceptance.
 * The in-browser demonstration was removed from the product.
 * Purchase, renewal, revocation, delay, and expiration rules remain in src/domain/engine.test.ts.
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";

const BASE = process.env.ACCEPTANCE_BASE || "http://127.0.0.1:8080";
const RESULT_DIR = "docs/testing/test-results";
const results = [];

function scenario(id, title) {
  return { id, title, status: "PASS", error: "" };
}

async function check(id, title, fn) {
  const record = scenario(id, title);
  try {
    await fn();
  } catch (error) {
    record.status = "FAIL";
    record.error = error instanceof Error ? error.message : String(error);
  }
  results.push(record);
  if (record.status !== "PASS") console.error(record.error);
}

const browser = await chromium.launch({ headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
const errors = [];
page.on("pageerror", (error) => errors.push(error.message));

async function open(route) {
  await page.goto(`${BASE}${route}`, { waitUntil: "domcontentloaded" });
  if (route !== "/") await page.getByTestId("network-indicator").waitFor();
}

await check("AT-01", "Founders is the only public membership", async () => {
  await open("/explore");
  await page.getByTestId("pass-etherpass-founders").waitFor();
  assert.equal(await page.getByTestId("pass-night-circuit").count(), 0);
  await page.getByText("New memberships are temporarily unavailable.", { exact: true }).waitFor();
});

await check("AT-02", "Arcade does not invent a crystal balance", async () => {
  await open("/apps/arcade");
  await page.getByText("Premium generation is unavailable for this account.").waitFor();
  assert.equal(await page.getByTestId("generate-premium").count(), 0);
  assert.equal(await page.getByTestId("crystal-balance").count(), 0);
});

await check("AT-03", "Settings does not expose a demonstration", async () => {
  await open("/settings");
  assert.equal(await page.getByTestId("app-mode").count(), 0);
  assert.equal(await page.getByTestId("next-sync").count(), 0);
  await page.getByText("No wallet is connected.").waitFor();
});

await check("AT-04", "Checkout cannot broadcast a purchase", async () => {
  await open("/checkout/etherpass-founders");
  assert.equal((await page.getByTestId("checkout-stage").innerText()).trim(), "Disconnected");
  assert.equal(await page.getByTestId("checkout-pay").count(), 0);
});

await check("AT-05", "My Passes is empty without a wallet", async () => {
  await open("/my-passes");
  await page.getByText("Connect a wallet to see your memberships.").waitFor();
});

await check("AT-06", "Access checker rejects an invalid address", async () => {
  await open("/developers");
  await page.getByLabel("Wallet address").fill("not-an-address");
  const button = page.getByRole("button", { name: "Check access" });
  await button.evaluate((element) => element.scrollIntoView({ block: "center" }));
  await button.click();
  await page.getByText("That is not an Ethereum address.").waitFor();
});

await check("AT-07", "Overview does not fabricate account data", async () => {
  await open("/overview");
  await page.getByRole("heading", { name: "Start building" }).waitFor();
  assert.equal(await page.getByText("TVL").count(), 0);
});

await check("AT-08", "Integrations do not claim undeployed networks", async () => {
  await open("/integrations");
  await page.getByText("Configuration required").waitFor();
  await page.getByText("Not deployed").first().waitFor();
});

await check("AT-09", "The workspace is testnet, not a demonstration", async () => {
  await open("/explore");
  assert.match(await page.getByTestId("network-indicator").innerText(), /Testnet/);
  assert.equal(await page.getByText("Demonstration").count(), 0);
});

await check("AT-10", "Workspace routes resolve", async () => {
  for (const route of ["/overview", "/explore", "/my-passes", "/apps", "/integrations", "/activity", "/studio", "/developers", "/settings"]) {
    const response = await page.goto(`${BASE}${route}`, { waitUntil: "domcontentloaded" });
    assert.ok(response && response.status() < 400, route);
    await page.getByTestId("network-indicator").waitFor();
  }
});

await check("AT-11", "Mobile explore does not overflow", async () => {
  await page.setViewportSize({ width: 320, height: 700 });
  await open("/explore");
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
  assert.equal(overflow, false);
  await page.setViewportSize({ width: 1440, height: 900 });
  await open("/");
  await page.getByText("Build access across chains.").waitFor();
});

assert.equal(errors.length, 0, errors.join("\n"));
await browser.close();
fs.mkdirSync(RESULT_DIR, { recursive: true });
const file = "phase1-acceptance.json";
fs.writeFileSync(path.join(RESULT_DIR, file), JSON.stringify({ base: BASE, scenarios: results }, null, 2));
console.log(results.map((item) => `${item.status}\t${item.id}\t${item.title}`).join("\n"));
if (results.some((item) => item.status === "FAIL") || errors.length) process.exitCode = 1;
