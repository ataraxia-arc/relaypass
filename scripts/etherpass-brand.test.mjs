import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { injectGrokPwaHead, readOgSite } from "./grok-pwa-shared.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

test("RelayPass site contract is the branded production identity", () => {
  const site = readOgSite(ROOT);
  assert.equal(site.title, "relaypass");
  assert.equal(String(site.card).toLowerCase(), "custom");
  assert.equal(existsSync(join(ROOT, "public/og.jpg")), true);
});

test("branded production injection prefers the site title over a document title", () => {
  const out = injectGrokPwaHead("<html><head><title>Hello World</title></head></html>", {
    cwd: ROOT,
    appName: "Wild Race",
  });
  assert.match(out, /property="og:title" content="relaypass"/);
  assert.doesNotMatch(out, /content="Hello World"/);
  assert.match(out, /apple-mobile-web-app-title" content="relaypass"/);
});

test("branded production injection prefers the custom card over the placeholder", () => {
  const out = injectGrokPwaHead("<html><head></head></html>", {
    cwd: ROOT,
    host: "etherpass.grok.me",
    appName: "Wild Race",
  });
  assert.match(out, /property="og:title" content="relaypass"/);
  assert.match(out, /property="og:image" content="https:\/\/etherpass\.grok\.me\/og\.jpg"/);
  assert.doesNotMatch(out, /og\.grok\.me/);
  assert.doesNotMatch(out, /content="Wild Race"/);
});
