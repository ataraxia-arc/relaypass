#!/usr/bin/env node
/**
 * Read-only reduced-budget check. Does not broadcast and does not change the conservative gate.
 * Exit 0 only when the observed balances already satisfy one purchase-to-premium lifecycle.
 * faucetSupported in the JSON is not that permission.
 */
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

if (!process.env.ETHERPASS_REDUCED_INNER) {
  const child = spawnSync(
    process.execPath,
    ["--experimental-strip-types", fileURLToPath(import.meta.url)],
    { stdio: "inherit", env: { ...process.env, ETHERPASS_REDUCED_INNER: "1" } },
  );
  process.exit(child.status ?? 1);
}

const { assessReducedFunding } = await import("../src/config/reduced-funding.ts");

const SIGNER = "0x7ccD0278e50E2aB1DD54021AE370f26ECDB210Ef";
const address = process.env.ETHERPASS_ISSUER_ADDRESS || SIGNER;
const urls = {
  base: process.env.BASE_SEPOLIA_RPC_URL || "https://sepolia.base.org",
  sepolia: process.env.ETHEREUM_SEPOLIA_RPC_URL || "https://ethereum-sepolia-rpc.publicnode.com",
  lasna: process.env.REACTIVE_LASNA_RPC_URL || "https://lasna-rpc.rnk.dev/",
};

async function rpc(url, method, params) {
  const response = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
  });
  if (!response.ok) throw new Error(`${method} HTTP ${response.status}`);
  const body = await response.json();
  if (body.error) throw new Error(`${method} ${JSON.stringify(body.error)}`);
  return body.result;
}

async function call(url, to, data) {
  const result = await rpc(url, "eth_call", [{ to, data }, "latest"]);
  return BigInt(result);
}

const extra = "0xe5563728";
const coeff = "0x2c16b16f";
let report;
try {
  const [baseHex, sepoliaHex, lasnaHex, baseGas, sepoliaGas, lasnaGas, sepoliaExtra, sepoliaCoeff, lasnaExtra, lasnaCoeff] = await Promise.all([
    rpc(urls.base, "eth_getBalance", [address, "latest"]),
    rpc(urls.sepolia, "eth_getBalance", [address, "latest"]),
    rpc(urls.lasna, "eth_getBalance", [address, "latest"]),
    rpc(urls.base, "eth_gasPrice", []),
    rpc(urls.sepolia, "eth_gasPrice", []),
    rpc(urls.lasna, "eth_gasPrice", []),
    call(urls.sepolia, "0xAa14d9Cd0f788Ca23d11805986C1d8bd035D23b4", extra),
    call(urls.sepolia, "0xAa14d9Cd0f788Ca23d11805986C1d8bd035D23b4", coeff),
    call(urls.lasna, "0x8888888888888888888888888888888888888888", extra),
    call(urls.lasna, "0x8888888888888888888888888888888888888888", coeff),
  ]);
  const assessed = assessReducedFunding({
    baseWei: BigInt(baseHex),
    sepoliaWei: BigInt(sepoliaHex),
    lasnaWei: BigInt(lasnaHex),
    baseGasPrice: BigInt(baseGas),
    sepoliaGasPrice: BigInt(sepoliaGas),
    lasnaGasPrice: BigInt(lasnaGas),
    sepoliaCoeffPer1000: sepoliaCoeff,
    sepoliaExtraGas: sepoliaExtra,
    lasnaCoeffPer1000: lasnaCoeff,
    lasnaExtraGas: lasnaExtra,
  });
  report = {
    address,
    broadcast: "not-authorized",
    deploymentReadiness: assessed.deploymentReady ? "reduced-ready" : "not-ready",
    readyForBroadcast: false,
    faucetSupported: assessed.faucetSupported,
    deploymentReady: assessed.deploymentReady,
    callbackGasLimit: assessed.callbackGasLimit,
    projectionNote: assessed.projectionNote,
    reasons: assessed.reasons,
    faucetReasons: assessed.faucetReasons,
    callbackFeeEth: assessed.callbackFeeWei.toString(),
    reactiveFeeLreact: assessed.reactiveFeeWei.toString(),
    sepoliaCoeffPer1000: sepoliaCoeff.toString(),
    sepoliaExtraGas: sepoliaExtra.toString(),
    lasnaCoeffPer1000: lasnaCoeff.toString(),
    lasnaExtraGas: lasnaExtra.toString(),
    balances: {
      baseWei: BigInt(baseHex).toString(),
      sepoliaWei: BigInt(sepoliaHex).toString(),
      lasnaWei: BigInt(lasnaHex).toString(),
    },
    gasPriceWei: {
      base: BigInt(baseGas).toString(),
      sepolia: BigInt(sepoliaGas).toString(),
      lasna: BigInt(lasnaGas).toString(),
    },
    conservativeProfile: "unchanged",
  };
} catch (error) {
  report = {
    address,
    broadcast: "not-authorized",
    deploymentReadiness: "not-ready",
    readyForBroadcast: false,
    faucetSupported: false,
    deploymentReady: false,
    reasons: [error instanceof Error ? error.message : String(error)],
  };
}
console.log(JSON.stringify(report, null, 2));
process.exit(report.deploymentReady ? 0 : 1);
