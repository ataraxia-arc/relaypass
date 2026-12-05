#!/usr/bin/env node
/**
 * Read-only EtherPass testnet preflight.
 * Never broadcasts and never reads a private key.
 *
 * Exit 0 when the three networks and official contracts match.
 * That exit is not deployment readiness. A missing or unfunded signer stays not-ready.
 * Run scripts/etherpass-signer-readiness.mjs before any broadcast.
 */

const DEFAULTS = {
  baseRpc: process.env.BASE_SEPOLIA_RPC_URL || "https://sepolia.base.org",
  ethereumRpc: process.env.ETHEREUM_SEPOLIA_RPC_URL || "https://ethereum-sepolia-rpc.publicnode.com",
  lasnaRpc: process.env.REACTIVE_LASNA_RPC_URL || "https://lasna-rpc.rnk.dev/",
};

const EXPECTED = {
  base: 84532,
  ethereum: 11155111,
  lasna: 5318007,
};

const CODE_TARGETS = [
  {
    name: "Reactive system contract",
    rpc: DEFAULTS.lasnaRpc,
    address: process.env.REACTIVE_SYSTEM_CONTRACT || "0x8888888888888888888888888888888888888888",
  },
  {
    name: "Ethereum Sepolia callback proxy",
    rpc: DEFAULTS.ethereumRpc,
    address: process.env.ETHEREUM_SEPOLIA_CALLBACK_PROXY || "0xAa14d9Cd0f788Ca23d11805986C1d8bd035D23b4",
  },
  {
    name: "Base Sepolia callback proxy",
    rpc: DEFAULTS.baseRpc,
    address: process.env.BASE_SEPOLIA_CALLBACK_PROXY || "0x476F44b11F5C942c58f4c8E3d0300E5710743585",
  },
];

const TOPIC = "0xd8e0bf88cc5afdd5d2cbc088377fa4f250330b0bdcbc7573eeeb9d51c23ee6b4";
const SELECTOR = "0xff5981a7";
const PERMISSION = "0x3d3b7f9055d354b6a815f0c82e0ddfa3e875e2a8bac53073d720ec4ac5598e45";

async function rpc(url, method, params) {
  const response = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
  });
  if (!response.ok) throw new Error(`${method} HTTP ${response.status} from ${url}`);
  const body = await response.json();
  if (body.error) throw new Error(`${method} ${JSON.stringify(body.error)} from ${url}`);
  return body.result;
}

function chainId(hex) {
  return Number(BigInt(hex));
}

const report = {
  networks: {},
  code: {},
  constants: { topic: TOPIC, selector: SELECTOR, permission: PERMISSION, callbackGasLimit: 1_000_000 },
  signer: {
    issuer: process.env.ETHERPASS_ISSUER_ADDRESS || null,
    configured: Boolean(process.env.ETHERPASS_ISSUER_ADDRESS),
    funded: "not-checked",
  },
  deploymentReadiness: "not-ready",
  readyForBroadcast: false,
  networkCheckIsNotReadiness: true,
  deployment: "not-deployed",
  notes: [
    "Exit 0 means the RPCs and official contract addresses matched. It does not mean a signer is funded.",
    "Broadcast only after node scripts/etherpass-signer-readiness.mjs exits 0.",
    "Wallet targets are 0.05 Base ETH, 0.10 Ethereum Sepolia ETH, and 3 lREACT. Reserves are a separate 2 lREACT and 0.05 Sepolia ETH.",
    "Callback gas 1000000 is unchanged. It is not a measured official-proxy receipt.",
  ],
};

let failed = false;

try {
  const checks = [
    ["baseSepolia", DEFAULTS.baseRpc, EXPECTED.base],
    ["ethereumSepolia", DEFAULTS.ethereumRpc, EXPECTED.ethereum],
    ["reactiveLasna", DEFAULTS.lasnaRpc, EXPECTED.lasna],
  ];
  for (const [name, url, expected] of checks) {
    const hex = await rpc(url, "eth_chainId", []);
    const actual = chainId(hex);
    report.networks[name] = { url, chainId: actual, expected, ok: actual === expected };
    if (actual !== expected) failed = true;
  }
  for (const target of CODE_TARGETS) {
    const code = await rpc(target.rpc, "eth_getCode", [target.address, "latest"]);
    const ok = typeof code === "string" && code !== "0x" && code.length > 2;
    report.code[target.name] = { address: target.address, bytecodeBytes: ok ? (code.length - 2) / 2 : 0, ok };
    if (!ok) failed = true;
  }
} catch (error) {
  failed = true;
  report.error = error instanceof Error ? error.message : String(error);
}

console.log(JSON.stringify(report, null, 2));
process.exit(failed ? 1 : 0);
