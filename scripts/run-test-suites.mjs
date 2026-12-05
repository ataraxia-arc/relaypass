import { spawn } from "node:child_process";

const nodeSuites = [
  "src/lib/app-data/app-data.test.ts",
  "src/lib/app-data/readiness-schedule.test.ts",
  "src/lib/auth/gate-identity.test.ts",
  "src/lib/auth/sign-in-gate.test.ts",
  "src/lib/preview-path-prefix.test.ts",
  "src/domain/engine.test.ts",
  "src/domain/synchronization.test.ts",
  "src/blockchain/transactions.test.ts",
  "src/blockchain/replacement.test.ts",
  "src/config/deployment.test.ts",
  "src/config/operations.test.ts",
  "src/config/reduced-funding.test.ts",
  "src/ops/creation-code.test.ts",
  "src/ops/lifecycle-status.test.ts",
  "src/ops/subscription-proof.test.ts",
  "src/services/live-service.test.ts",
  "src/contracts/abi-shape.test.ts",
];

const suites = [
  { name: "platform", args: ["--test", "scripts/**/*.test.mjs"] },
  { name: "node", args: ["--experimental-strip-types", "--test", ...nodeSuites] },
];

function run(suite) {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, suite.args, { stdio: "inherit" });
    child.on("exit", (code, signal) => {
      resolve({ name: suite.name, code: code ?? 1, signal });
    });
  });
}

const results = [];
for (const suite of suites) {
  console.log(`\n[test] ${suite.name}`);
  results.push(await run(suite));
}

const failed = results.filter((result) => result.code !== 0);
console.log("\n[test] summary");
for (const result of results) {
  console.log(`  ${result.name}: ${result.code === 0 ? "passed" : `failed (${result.code})`}`);
}
if (failed.length > 0) {
  console.error(`[test] ${failed.length} suite(s) failed. Later suites were still executed.`);
  process.exit(1);
}
