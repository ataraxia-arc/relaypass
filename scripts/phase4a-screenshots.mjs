#!/usr/bin/env node
/** Local screenshots of the running app. These are not public-testnet states. */
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";

const BASE = process.env.ACCEPTANCE_BASE || "http://127.0.0.1:8080";
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const DIR = path.join(ROOT, "docs/design/screenshots/phase4a");
const PAGES = [
  ["/", "landing"],
  ["/explore", "explore"],
  ["/passes/etherpass-founders", "details"],
  ["/checkout/etherpass-founders", "checkout"],
  ["/my-passes", "my-passes"],
  ["/apps", "applications"],
  ["/apps/arcade", "arcade"],
  ["/studio", "studio"],
  ["/settings", "settings"],
  ["/developers", "developers"],
];
const SIZES = [
  [1920, 1080],
  [1440, 900],
  [1280, 800],
  [1024, 768],
  [768, 1024],
  [430, 932],
  [390, 844],
  [320, 640],
];

fs.mkdirSync(DIR, { recursive: true });
const browser = await chromium.launch({ headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
const overflows = [];
try {
  const page = await browser.newPage();
  for (const [width, height] of SIZES) {
    await page.setViewportSize({ width, height });
    for (const [route, name] of PAGES) {
      await page.goto(`${BASE}${route}`, { waitUntil: "domcontentloaded", timeout: 30000 });
      await page.waitForTimeout(400);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
      if (overflow) overflows.push(`${width}x${height} ${name}`);
      await page.screenshot({ path: path.join(DIR, `${name}-${width}x${height}.png`) });
    }
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${BASE}/settings`, { waitUntil: "domcontentloaded" });
  await page.getByTestId("app-mode").selectOption("live");
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(DIR, "settings-live-390x844.png") });
  await page.goto(`${BASE}/checkout/etherpass-founders`, { waitUntil: "domcontentloaded" });
  await page.screenshot({ path: path.join(DIR, "checkout-live-disconnected-390x844.png") });
} finally {
  await browser.close();
}
console.log(JSON.stringify({ screenshots: DIR, overflows }, null, 2));
if (overflows.length > 0) process.exitCode = 1;
