#!/usr/bin/env node
/**
 * AT-12. Production build and automated tests, plus the local Phase 4A checks.
 * A failing step is printed and the process exits 1. Later steps still run.
 * This does not deploy contracts and does not enable public live checkout.
 */
import { spawn } from "node:child_process";
import { homedir } from "node:os";

const foundry = `${homedir()}/.foundry/bin`;
const steps = [
  ["npm test", "npm", ["test"], "/workspace"],
  ["typecheck", "npx", ["tsc", "--noEmit"], "/workspace"],
  ["eslint", "npx", ["eslint", ".", "--max-warnings", "0"], "/workspace"],
  ["domain", "npm", ["run", "test:domain"], "/workspace"],
  ["abi", "npm", ["run", "test:abi"], "/workspace"],
  ["node", "npm", ["run", "test:node"], "/workspace"],
  ["build", "npm", ["run", "build"], "/workspace"],
  ["forge fmt", `${foundry}/forge`, ["fmt", "--check"], "/workspace/contracts"],
  ["forge build", `${foundry}/forge`, ["build"], "/workspace/contracts"],
  ["forge test", `${foundry}/forge`, ["test"], "/workspace/contracts"],
  ["browser acceptance", "node", ["scripts/phase1-acceptance.mjs"], "/workspace"],
  ["wallet harness", "node", ["scripts/wallet-harness.mjs"], "/workspace"],
  ["scene readiness", "node", ["scripts/scene-readiness.mjs"], "/workspace"],
  ["local lifecycle", "node", ["--experimental-strip-types", "scripts/phase4a-local-lifecycle.mjs"], "/workspace"],
  ["remediation", "node", ["scripts/phase4a-remediation.mjs"], "/workspace"],
  ["browser lifecycle", "node", ["scripts/phase4a-browser.mjs"], "/workspace"],
  ["screenshots", "node", ["scripts/phase4a-screenshots.mjs"], "/workspace"],
];

const results = [];
for (const [name, command, args, cwd] of steps) {
  const code = await new Promise((resolve) => {
    const child = spawn(command, args, { cwd, stdio: "inherit", env: process.env });
    child.on("exit", (exitCode) => resolve(exitCode ?? 1));
  });
  results.push({ name, code });
  console.log(`[at-12] ${name}: ${code === 0 ? "PASS" : "FAIL"}`);
}

const failed = results.filter((result) => result.code !== 0);
console.log(JSON.stringify({ at12: failed.length === 0 ? "PASS" : "FAIL", results }, null, 2));
if (failed.length > 0) process.exit(1);
