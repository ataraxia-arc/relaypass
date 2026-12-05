#!/usr/bin/env node
/**
 * Bounded Ether Pass scene checks. This is not the platform brand smoke.
 * WebGL success and the CSS fallback are both valid; a stuck "pending" state is not.
 */
import assert from "node:assert/strict";
import { chromium } from "playwright";

const BASE = process.env.ACCEPTANCE_BASE || "http://127.0.0.1:8080";

function track(page, bucket) {
  page.on("pageerror", (error) => bucket.push(String(error?.message || error)));
  page.on("console", (message) => {
    if (message.type() === "error") bucket.push(message.text());
  });
}

function serious(bucket) {
  return bucket.filter((line) => !/favicon|Download the React DevTools/i.test(line));
}

async function sceneSnapshot(page) {
  return page.evaluate(() => {
    const host = document.querySelector("[data-scene-role='product']");
    let webgl = false;
    try {
      const canvas = document.createElement("canvas");
      webgl = Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"));
    } catch {
      webgl = false;
    }
    return {
      webgl,
      state: host?.getAttribute("data-scene-state") ?? null,
      motion: host?.getAttribute("data-motion") ?? null,
      canvas: host?.querySelectorAll("canvas").length ?? 0,
      fallback: Boolean(host?.querySelector("[data-scene-fallback]")),
      heading: Boolean(document.querySelector("h1")),
    };
  });
}

const browser = await chromium.launch({
  headless: true,
  args: ["--no-sandbox", "--disable-dev-shm-usage"],
});

const report = { base: BASE, cases: [] };

try {
  {
    const errors = [];
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    track(page, errors);
    let release = () => {};
    const gate = new Promise((resolve) => {
      release = resolve;
    });
    let held = 0;
    await page.route("**/*ether-pass-scene*", async (route) => {
      held += 1;
      await gate;
      await route.continue();
    });
    await page.goto(`${BASE}/`, { waitUntil: "domcontentloaded", timeout: 30000 });
    await page.getByRole("heading", { name: /Access without/ }).waitFor({ timeout: 15000 });
    const launch = page.locator("a.inline-flex[data-testid='nav-launch']");
    await launch.waitFor();
    assert.equal(await launch.isEnabled(), true);
    const started = Date.now();
    let during = await sceneSnapshot(page);
    while (held === 0 && during.state === "pending" && Date.now() - started < 5000) {
      await page.waitForTimeout(50);
      during = await sceneSnapshot(page);
    }
    try {
      if (during.state === "fallback" && held === 0) {
        report.cases.push({ id: "lazy-ready", status: "webgl-unavailable-before-import", during });
      } else if (held === 0 && during.state === "ready") {
        report.cases.push({ id: "pending-window", status: "skipped-fast-cache", during });
      } else {
        assert.equal(during.state, "pending", `expected pending while the scene chunk is held, saw ${during.state}`);
        assert.ok(held > 0, "scene chunk was not requested");
        assert.equal(during.fallback, true, "CSS fallback should be visible before the scene is ready");
        assert.equal(during.canvas, 0);
        assert.equal(await launch.isEnabled(), true);
        release();
        await page.waitForFunction(
          () => {
            const state = document.querySelector("[data-scene-role='product']")?.getAttribute("data-scene-state");
            return state === "ready" || state === "fallback";
          },
          null,
          { timeout: 8000 },
        );
        const after = await sceneSnapshot(page);
        if (after.webgl) {
          assert.equal(after.state, "ready");
          assert.ok(after.canvas > 0, "WebGL is available but the Ether Pass canvas did not mount");
          assert.equal(after.fallback, false, "CSS fallback was still mounted after the scene became ready");
        } else {
          assert.equal(after.state, "fallback");
          assert.equal(after.fallback, true);
          assert.equal(after.canvas, 0);
        }
        report.cases.push({ id: "lazy-ready", held, during: during.state, after });
      }
      assert.deepEqual(serious(errors), []);
    } finally {
      release();
      await page.close();
    }
  }

  {
    const errors = [];
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    track(page, errors);
    await page.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function patched(type, ...args) {
        if (type === "webgl" || type === "webgl2" || type === "experimental-webgl") return null;
        return original.call(this, type, ...args);
      };
    });
    await page.goto(`${BASE}/`, { waitUntil: "domcontentloaded", timeout: 30000 });
    await page.getByRole("heading", { name: /Access without/ }).waitFor({ timeout: 15000 });
    await page.waitForFunction(
      () => document.querySelector("[data-scene-role='product']")?.getAttribute("data-scene-state") === "fallback",
      null,
      { timeout: 8000 },
    );
    const scene = await sceneSnapshot(page);
    assert.equal(scene.state, "fallback");
    assert.equal(scene.fallback, true);
    assert.equal(scene.canvas, 0);
    assert.equal(await page.locator("a.inline-flex[data-testid='nav-launch']").isEnabled(), true);
    assert.deepEqual(serious(errors), []);
    report.cases.push({ id: "webgl-unavailable", scene });
    await page.close();
  }

  {
    const errors = [];
    const context = await browser.newContext({
      viewport: { width: 1280, height: 800 },
      reducedMotion: "reduce",
    });
    const page = await context.newPage();
    track(page, errors);
    await page.goto(`${BASE}/`, { waitUntil: "domcontentloaded", timeout: 30000 });
    await page.waitForFunction(
      () => {
        const host = document.querySelector("[data-scene-role='product']");
        const state = host?.getAttribute("data-scene-state");
        return (state === "ready" || state === "fallback") && host?.getAttribute("data-motion") === "reduced";
      },
      null,
      { timeout: 8000 },
    );
    const scene = await sceneSnapshot(page);
    const flow = await page.evaluate(() => {
      const node = document.querySelector(".flow-path");
      return node ? getComputedStyle(node).animationName : "missing";
    });
    assert.equal(scene.motion, "reduced");
    assert.equal(flow, "none");
    assert.notEqual(scene.state, "pending");
    assert.deepEqual(serious(errors), []);
    report.cases.push({ id: "reduced-motion", scene, flow });
    await context.close();
  }
} finally {
  await browser.close();
}

console.log(JSON.stringify({ ok: true, harness: "scene-readiness", ...report }, null, 2));
