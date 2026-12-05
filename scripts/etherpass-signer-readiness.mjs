#!/usr/bin/env node
/**
 * Funded-signer gate for EtherPass testnet deployment.
 * Reads public balances only. Never reads a key and never broadcasts.
 *
 * Exit 0 only when the signer address is set and the three wallet balances
 * can pay signer gas and still fund the contract reserves.
 * A reachable RPC is not readiness. That result stays not-ready.
 */

const ETH = 10n ** 18n;

export const PLAN = {
  baseAcquireWei: 5n * 10n ** 16n,
  sepoliaAcquireWei: 10n ** 17n,
  lasnaAcquireWei: 3n * ETH,
  baseFaucetWei: 3n * 10n ** 16n,
  baseRetainWei: 15n * 10n ** 15n,
  coordinatorReserveWei: 2n * ETH,
  controllerReserveWei: 5n * 10n ** 16n,
  sepoliaRetainWei: 3n * 10n ** 16n,
  lasnaRetainWei: 5n * 10n ** 17n,
  // Measured gas × planning prices, not a live receipt.
  // Lasna: deploy 1,499,247 + configure 46,125 + 900,000 activation cap, at 150 gwei.
  lasnaSignerGasWei: 366_805_800_000_000_000n,
  // Sepolia: controller 676,996 + arcade 266,541 + both arcade calls 100,534, at 5 gwei.
  sepoliaSignerGasWei: 5_220_355_000_000_000n,
};

const ZERO = "0x0000000000000000000000000000000000000000";

/** @param {string | null | undefined} value */
export function normalizeAddress(value) {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!/^0x[0-9a-fA-F]{40}$/.test(trimmed)) return null;
  if (trimmed.toLowerCase() === ZERO) return null;
  return trimmed;
}

/** @param {bigint} wei */
function fmt(wei) {
  const sign = wei < 0n ? "-" : "";
  const abs = wei < 0n ? -wei : wei;
  const whole = abs / ETH;
  const frac = (abs % ETH).toString().padStart(18, "0").replace(/0+$/, "");
  return `${sign}${whole.toString()}${frac ? `.${frac}` : ""}`;
}

/** @param {{ address?: string, baseWei?: bigint, sepoliaWei?: bigint, lasnaWei?: bigint, balancesKnown?: boolean }} input */
export function assessFunding({ address, baseWei = 0n, sepoliaWei = 0n, lasnaWei = 0n, balancesKnown = true }) {
  const signer = normalizeAddress(address);
  const reasons = [];
  const notes = [];
  if (!signer) reasons.push("Signer address is not configured. Set ETHERPASS_ISSUER_ADDRESS. Do not paste a private key.");
  if (!balancesKnown) reasons.push("Wallet balances could not be read. RPC connectivity is not deployment readiness.");

  const lasnaRemainder = lasnaWei - PLAN.coordinatorReserveWei - PLAN.lasnaSignerGasWei;
  const sepoliaRemainder = sepoliaWei - PLAN.controllerReserveWei - PLAN.sepoliaSignerGasWei;

  if (balancesKnown) {
    if (baseWei < PLAN.baseRetainWei) {
      reasons.push(`Base Sepolia wallet ${fmt(baseWei)} ETH is below the 0.015 ETH spendable floor.`);
    }
    if (sepoliaWei < PLAN.sepoliaAcquireWei) {
      reasons.push(`Ethereum Sepolia wallet ${fmt(sepoliaWei)} ETH is below the 0.10 ETH target.`);
    }
    if (lasnaWei < PLAN.lasnaAcquireWei) {
      reasons.push(
        `Lasna wallet ${fmt(lasnaWei)} lREACT is below the 3 lREACT target. 2 lREACT is the coordinator reserve, not the wallet.`,
      );
    }
    if (lasnaWei >= PLAN.lasnaAcquireWei && lasnaRemainder < PLAN.lasnaRetainWei) {
      reasons.push(
        `After the 2 lREACT reserve and estimated signer gas, Lasna remainder is ${fmt(lasnaRemainder)} lREACT, below the 0.5 lREACT retention floor.`,
      );
    }
    if (sepoliaWei >= PLAN.sepoliaAcquireWei && sepoliaRemainder < PLAN.sepoliaRetainWei) {
      reasons.push(
        `After the 0.05 ETH controller reserve and estimated signer gas, Sepolia remainder is ${fmt(sepoliaRemainder)} ETH, below the 0.03 ETH retention floor.`,
      );
    }
  }

  const acquisitionReady =
    Boolean(signer) && balancesKnown && baseWei >= PLAN.baseAcquireWei && sepoliaWei >= PLAN.sepoliaAcquireWei;
  const broadcastReady =
    Boolean(signer) &&
    balancesKnown &&
    baseWei >= PLAN.baseRetainWei &&
    sepoliaWei >= PLAN.sepoliaAcquireWei &&
    lasnaWei >= PLAN.lasnaAcquireWei &&
    lasnaRemainder >= PLAN.lasnaRetainWei &&
    sepoliaRemainder >= PLAN.sepoliaRetainWei;

  if (broadcastReady && baseWei < PLAN.baseAcquireWei) {
    notes.push(
      "Base balance is under the 0.05 ETH acquisition target. That is accepted only when the 0.03 ETH faucet transfer has already left at least 0.015 ETH in the wallet.",
    );
  }
  if (balancesKnown && baseWei < PLAN.baseAcquireWei && !broadcastReady) {
    reasons.push(
      "Base Sepolia is also under the 0.05 ETH acquisition target. Fund 0.05 ETH before sending 0.03 ETH to the lREACT faucet.",
    );
  }

  return {
    signer,
    deploymentReadiness: broadcastReady ? "ready" : "not-ready",
    readyForBroadcast: broadcastReady,
    networkCheckIsNotReadiness: true,
    acquisitionReady,
    callbackGasLimit: 1_000_000,
    wallet: {
      baseSepoliaEth: fmt(baseWei),
      ethereumSepoliaEth: fmt(sepoliaWei),
      lasnaReact: fmt(lasnaWei),
    },
    reservesNotInWallet: {
      coordinatorLreact: "2",
      accessControllerEth: "0.05",
    },
    projectedSignerRemainder: balancesKnown
      ? {
          baseSepoliaEth: fmt(baseWei),
          ethereumSepoliaEth: fmt(sepoliaRemainder),
          lasnaReact: fmt(lasnaRemainder),
        }
      : null,
    reasons,
    notes,
  };
}

/** @param {string} url @param {string} method @param {unknown[]} params */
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

async function main() {
  const address = process.env.ETHERPASS_ISSUER_ADDRESS || "";
  const urls = {
    base: process.env.BASE_SEPOLIA_RPC_URL || "https://sepolia.base.org",
    sepolia: process.env.ETHEREUM_SEPOLIA_RPC_URL || "https://ethereum-sepolia-rpc.publicnode.com",
    lasna: process.env.REACTIVE_LASNA_RPC_URL || "https://lasna-rpc.rnk.dev/",
  };
  let baseWei = 0n;
  let sepoliaWei = 0n;
  let lasnaWei = 0n;
  let balancesKnown = false;
  const errors = [];
  if (normalizeAddress(address)) {
    try {
      const [baseHex, sepoliaHex, lasnaHex] = await Promise.all([
        rpc(urls.base, "eth_getBalance", [address, "latest"]),
        rpc(urls.sepolia, "eth_getBalance", [address, "latest"]),
        rpc(urls.lasna, "eth_getBalance", [address, "latest"]),
      ]);
      baseWei = BigInt(baseHex);
      sepoliaWei = BigInt(sepoliaHex);
      lasnaWei = BigInt(lasnaHex);
      balancesKnown = true;
    } catch (error) {
      errors.push(error instanceof Error ? error.message : String(error));
    }
  }
  const report = {
    ...assessFunding({ address, baseWei, sepoliaWei, lasnaWei, balancesKnown }),
    broadcast: "not-authorized",
  };
  if (errors.length) report.reasons = [...report.reasons, ...errors];
  console.log(JSON.stringify(report, null, 2));
  process.exit(report.readyForBroadcast ? 0 : 1);
}

const invoked = process.argv[1];
const isDirectRun = typeof process !== "undefined" && Boolean(invoked)
  && import.meta.url.endsWith(invoked.replace(/\\/g, "/").split("/").pop() ?? "");
if (isDirectRun) {
  main();
}
