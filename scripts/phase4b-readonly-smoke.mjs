import assert from "node:assert/strict";
import { chromium } from "playwright";

const base = process.env.ACCEPTANCE_BASE || "http://127.0.0.1:8080";
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
const errors = [];
page.on("pageerror", (error) => errors.push(error.message));

async function openApp(path) {
  await page.goto(`${base}${path}`, { waitUntil: "domcontentloaded" });
  await page.getByTestId("network-indicator").waitFor();
}

await openApp("/explore");
assert.match(await page.getByTestId("network-indicator").innerText(), /Testnet/);
await page.getByTestId("pass-etherpass-founders").waitFor();
assert.equal(await page.getByTestId("pass-night-circuit").count(), 0);
await page.getByText("New memberships are temporarily unavailable.", { exact: true }).waitFor();
assert.equal(await page.getByTestId("app-mode").count(), 0);

await openApp("/passes/etherpass-founders");
await page.getByTestId("buy-pass").waitFor();
await page.waitForFunction(() => (document.querySelector('[data-testid="live-price"]')?.textContent ?? "").includes("0.001"), null, { timeout: 20000 });

await openApp("/checkout/etherpass-founders");
assert.equal((await page.getByTestId("checkout-stage").innerText()).trim(), "Disconnected");
await page.getByText("New memberships are temporarily unavailable.", { exact: true }).waitFor();
assert.equal(/0x[a-fA-F0-9]{64}/.test(await page.locator("body").innerText()), false);
assert.equal(await page.getByTestId("checkout-pay").count(), 0);

await openApp("/my-passes");
await page.getByText("Connect a wallet to see your memberships.").waitFor();

await openApp("/apps/arcade");
await page.getByText("Premium generation is unavailable for this account.").waitFor();
assert.equal(await page.getByTestId("generate-premium").count(), 0);
assert.equal(await page.getByTestId("approve-premium").count(), 0);

await openApp("/studio");
await page.getByText("Founders is the configured product.").waitFor();

await openApp("/overview");
await page.getByRole("heading", { name: "Start building" }).waitFor();

await openApp("/integrations");
await page.getByText("Configuration required").waitFor();

await page.setViewportSize({ width: 320, height: 700 });
await openApp("/explore");
const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
assert.equal(overflow, false, "explore overflows at 320px");

await page.goto(`${base}/developers`, { waitUntil: "domcontentloaded" });
await page.getByText("0x0295EB5b01EccB010b784429a28d50E4260D61cA").first().waitFor();
const devOverflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
assert.equal(devOverflow, false, "developers overflows at 320px");

assert.equal(errors.length, 0, errors.join("\n"));
await browser.close();
console.log("phase4b readonly smoke passed");
