#!/usr/bin/env node
/**
 * Read-only release audit. Does not broadcast.
 * Compares deployed runtime code with Foundry artifacts and sums known receipts.
 */
import { readFileSync } from "node:fs";
import { encodeDeployData, encodeFunctionData, decodeEventLog } from "viem";

const SIGNER = "0x7ccD0278e50E2aB1DD54021AE370f26ECDB210Ef";
const RPC = {
  84532: "https://sepolia.base.org",
  11155111: "https://ethereum-sepolia-rpc.publicnode.com",
  5318007: "https://lasna-rpc.rnk.dev/",
};
const SYSTEM = "0x8888888888888888888888888888888888888888";
const PROXY = "0xAa14d9Cd0f788Ca23d11805986C1d8bd035D23b4";

const contracts = [
  {
    name: "MembershipRegistry",
    chainId: 84532,
    address: "0x0295EB5b01EccB010b784429a28d50E4260D61cA",
    artifact: "contracts/out/MembershipRegistry.sol/MembershipRegistry.json",
    tx: "0xcfc385dbee79795ac9be5247c8def7396abf5b5891051bd688a45fa4a7322174",
    args: [SIGNER, SIGNER, 1_000_000_000_000_000n, 2_592_000n],
  },
  {
    name: "AccessController",
    chainId: 11155111,
    address: "0x3Ddf48999F26C7Da9caBC37658601ab6e90fB4c8",
    artifact: "contracts/out/AccessController.sol/AccessController.json",
    tx: "0xfbe7dcab8987ccb87121d87b816dfc0badf2d6ff08f859605ebda89ac0778a0a",
    args: [PROXY, "0x0295EB5b01EccB010b784429a28d50E4260D61cA", 84532n, "0x0295EB5b01EccB010b784429a28d50E4260D61cA", 1n, "0x3d3b7f9055d354b6a815f0c82e0ddfa3e875e2a8bac53073d720ec4ac5598e45"],
  },
  {
    name: "EtherArcade",
    chainId: 11155111,
    address: "0x241B6815a3A2d4746a736CB9c4bBF287DCd23144",
    artifact: "contracts/out/EtherArcade.sol/EtherArcade.json",
    tx: "0xe3de4c971240812a52b807a6dcdf44265b26d7e79e163a28bfdef5317a3d1607",
    args: ["0x3Ddf48999F26C7Da9caBC37658601ab6e90fB4c8", 1n],
  },
  {
    name: "EtherPassCoordinator",
    chainId: 5318007,
    address: "0x0295EB5b01EccB010b784429a28d50E4260D61cA",
    artifact: "contracts/out/EtherPassCoordinator.sol/EtherPassCoordinator.json",
    tx: "0x883f4d01098e3da82cfa221642a073365eac622cfcf883a99e370084f97770ae",
    args: ["0x0295EB5b01EccB010b784429a28d50E4260D61cA", SIGNER],
  },
];

const extra = [
  ["purchase", 84532, "0x61b26bf23284c730fae08010e4202902e291d57dafce49c22cb0eee5b461eef6"],
  ["reactive", 5318007, "0xa2aee4bba9bd400826dddd81e0f0b009f233b02bdd8570530a3b25af3926b8f9"],
  ["callback", 11155111, "0xf3df5309f20e402bd71fed36b7c18427f57ebdfcf2b47c1766ad3fe1c63d8108"],
  ["premium", 11155111, "0x5adddb28e2544c001c470e9791f6d2832b9c51fcd6e2874d4435ed19fda1312c"],
  ["coordinatorDeposit", 5318007, "0x2aababbbad2307003a5217787426c99eb5e26c2797462f6d8da6b6535e9bc2f0"],
  ["controllerDeposit", 11155111, "0x96c52896456c43325a18f098f22d6e7b5dc80bd8b042ade676a847ae5477e623"],
  ["activation", 5318007, "0xd1491f678070323263225da1e937fa4d826556a8e5b7cfbf95512eddbdcd30fc"],
];

function stripMetadata(bytecode) {
  const body = bytecode.toLowerCase().replace(/^0x/, "");
  if (body.length < 4) return bytecode.toLowerCase();
  const bytes = Buffer.from(body, "hex");
  const metaLength = bytes.readUInt16BE(bytes.length - 2);
  const start = bytes.length - 2 - metaLength;
  if (metaLength < 4 || start < 0) return `0x${body}`;
  const marker = bytes[start];
  if (marker !== 0xa1 && marker !== 0xa2 && marker !== 0xa3) return `0x${body}`;
  return `0x${bytes.subarray(0, start).toString("hex")}`;
}

function zeroRanges(bytecode, references) {
  const body = bytecode.toLowerCase().replace(/^0x/, "");
  const chars = body.split("");
  for (const spans of Object.values(references ?? {})) {
    for (const span of spans) {
      const from = span.start * 2;
      const to = from + span.length * 2;
      for (let i = from; i < to && i < chars.length; i += 1) chars[i] = "0";
    }
  }
  return `0x${chars.join("")}`;
}

async function rpc(chainId, method, params) {
  const response = await fetch(RPC[chainId], {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
  });
  const payload = await response.json();
  if (payload.error) throw new Error(`${method} ${chainId}: ${payload.error.message}`);
  return payload.result;
}

function classify(artifactCode, chainCode, references) {
  if (!chainCode || chainCode === "0x") return "unable-to-verify";
  if (artifactCode.toLowerCase() === chainCode.toLowerCase()) return "exact-match";
  const normalizedArtifact = stripMetadata(zeroRanges(artifactCode, references));
  const normalizedChain = stripMetadata(zeroRanges(chainCode, references));
  if (normalizedArtifact === normalizedChain) return "match-after-immutable-and-metadata";
  return "mismatch";
}

const registryAbi = JSON.parse(readFileSync("src/contracts/abis/MembershipRegistry.json", "utf8"));

const results = [];
for (const item of contracts) {
  const artifact = JSON.parse(readFileSync(item.artifact, "utf8"));
  const chainCode = await rpc(item.chainId, "eth_getCode", [item.address, "latest"]);
  const tx = await rpc(item.chainId, "eth_getTransactionByHash", [item.tx]);
  const receipt = await rpc(item.chainId, "eth_getTransactionReceipt", [item.tx]);
  let creation = "unable-to-verify";
  try {
    const expected = encodeDeployData({ abi: artifact.abi, bytecode: artifact.bytecode.object, args: item.args });
    creation = expected.toLowerCase() === String(tx.input).toLowerCase() ? "constructor-and-creation-match" : "creation-mismatch";
  } catch (error) {
    creation = `unable-to-verify: ${error instanceof Error ? error.message : "encode failed"}`;
  }
  const meta = typeof artifact.metadata === "string" ? JSON.parse(artifact.metadata) : artifact.metadata ?? {};
  const links = artifact.bytecode?.linkReferences ?? {};
  results.push({
    name: item.name,
    chainId: item.chainId,
    address: item.address,
    compiler: meta.compiler?.version ?? null,
    optimizer: meta.settings?.optimizer ?? null,
    evmVersion: meta.settings?.evmVersion ?? null,
    linkedLibraries: Object.keys(links).length === 0 && Object.keys(artifact.deployedBytecode?.linkReferences ?? {}).length === 0,
    immutableReferenceCount: Object.keys(artifact.deployedBytecode?.immutableReferences ?? {}).length,
    runtime: classify(artifact.deployedBytecode.object, chainCode, artifact.deployedBytecode.immutableReferences),
    creation,
    deployer: tx.from,
    receiptStatus: receipt.status,
    contractAddress: receipt.contractAddress,
  });
}

const movements = [];
for (const [name, chainId, hash] of extra) {
  const tx = await rpc(chainId, "eth_getTransactionByHash", [hash]);
  const receipt = await rpc(chainId, "eth_getTransactionReceipt", [hash]);
  const gasUsed = BigInt(receipt.gasUsed);
  const price = BigInt(receipt.effectiveGasPrice ?? tx.gasPrice ?? "0x0");
  movements.push({
    name,
    chainId,
    hash,
    from: tx.from,
    to: tx.to,
    nonce: Number(tx.nonce),
    type: tx.type,
    valueWei: BigInt(tx.value).toString(),
    gasUsed: gasUsed.toString(),
    feeWei: (gasUsed * price).toString(),
    status: receipt.status,
    authorizationList: tx.authorizationList ?? tx.authorization_list ?? null,
  });
}

const purchase = movements.find((item) => item.name === "purchase");
const purchaseReceipt = await rpc(84532, "eth_getTransactionReceipt", [purchase.hash]);
const decoded = [];
for (const log of purchaseReceipt.logs ?? []) {
  try {
    const event = decodeEventLog({ abi: registryAbi, data: log.data, topics: log.topics });
    decoded.push({ name: event.eventName, args: Object.fromEntries(Object.entries(event.args).map(([key, value]) => [key, typeof value === "bigint" ? value.toString() : value])) });
  } catch {
    decoded.push({ address: log.address, topic0: log.topics?.[0] });
  }
}

const balances = {};
for (const [name, chainId] of [["base", 84532], ["sepolia", 11155111], ["lasna", 5318007]]) {
  balances[name] = {
    wei: BigInt(await rpc(chainId, "eth_getBalance", [SIGNER, "latest"])).toString(),
    nonce: Number(await rpc(chainId, "eth_getTransactionCount", [SIGNER, "latest"])),
    code: await rpc(chainId, "eth_getCode", [SIGNER, "latest"]),
  };
}

async function debt(chainId, target, account) {
  const data = encodeFunctionData({
    abi: [{ type: "function", name: "debt", stateMutability: "view", inputs: [{ name: "contract_", type: "address" }], outputs: [{ type: "uint256" }] }],
    functionName: "debt",
    args: [account],
  });
  try {
    return BigInt(await rpc(chainId, "eth_call", [{ to: target, data }, "latest"])).toString();
  } catch (error) {
    return `unread: ${error instanceof Error ? error.message : "failed"}`;
  }
}

const state = {
  balances,
  signerDelegation: {
    base: balances.base.code,
    sepolia: balances.sepolia.code,
    lasna: balances.lasna.code,
  },
  coordinatorDebt: await debt(5318007, SYSTEM, "0x0295EB5b01EccB010b784429a28d50E4260D61cA"),
  controllerDebt: await debt(11155111, PROXY, "0x3Ddf48999F26C7Da9caBC37658601ab6e90fB4c8"),
  coordinatorBalance: BigInt(await rpc(5318007, "eth_getBalance", ["0x0295EB5b01EccB010b784429a28d50E4260D61cA", "latest"])).toString(),
  controllerBalance: BigInt(await rpc(11155111, "eth_getBalance", ["0x3Ddf48999F26C7Da9caBC37658601ab6e90fB4c8", "latest"])).toString(),
  purchaseEvents: decoded,
  ignoredDebtSelectorCheck: null,
};

const memberData = encodeFunctionData({
  abi: registryAbi,
  functionName: "getMembership",
  args: [SIGNER, 1n],
});
const activeData = encodeFunctionData({
  abi: registryAbi,
  functionName: "isMembershipActive",
  args: [SIGNER, 1n],
});
const proceedsData = encodeFunctionData({
  abi: registryAbi,
  functionName: "proceedsOf",
  args: [SIGNER],
});
const accessAbi = [{ type: "function", name: "hasAccess", stateMutability: "view", inputs: [{ type: "address" }, { type: "uint256" }, { type: "bytes32" }], outputs: [{ type: "bool" }] }];
const balanceAbi = [{ type: "function", name: "getResourceBalance", stateMutability: "view", inputs: [{ type: "address" }], outputs: [{ type: "uint256" }] }];
const accessData = encodeFunctionData({
  abi: accessAbi,
  functionName: "hasAccess",
  args: [SIGNER, 1n, "0x3d3b7f9055d354b6a815f0c82e0ddfa3e875e2a8bac53073d720ec4ac5598e45"],
});
const crystalsData = encodeFunctionData({ abi: balanceAbi, functionName: "getResourceBalance", args: [SIGNER] });
const premiumAbi = [{ type: "function", name: "generatePremium", stateMutability: "nonpayable", inputs: [], outputs: [] }];
const premiumData = encodeFunctionData({ abi: premiumAbi, functionName: "generatePremium" });

state.membership = {
  raw: await rpc(84532, "eth_call", [{ to: contracts[0].address, data: memberData }, "latest"]),
  active: await rpc(84532, "eth_call", [{ to: contracts[0].address, data: activeData }, "latest"]),
  proceeds: BigInt(await rpc(84532, "eth_call", [{ to: contracts[0].address, data: proceedsData }, "latest"])).toString(),
  hasAccess: await rpc(11155111, "eth_call", [{ to: contracts[1].address, data: accessData }, "latest"]),
  crystals: BigInt(await rpc(11155111, "eth_call", [{ to: contracts[2].address, data: crystalsData }, "latest"])).toString(),
};
try {
  await rpc(11155111, "eth_call", [{ from: SIGNER, to: contracts[2].address, data: premiumData }, "latest"]);
  const gas = await rpc(11155111, "eth_estimateGas", [{ from: SIGNER, to: contracts[2].address, data: premiumData }]);
  const price = BigInt(await rpc(11155111, "eth_gasPrice", []));
  state.premiumSimulation = { ok: true, gas: BigInt(gas).toString(), gasPriceWei: price.toString(), feeWei: (BigInt(gas) * price).toString() };
} catch (error) {
  state.premiumSimulation = { ok: false, error: error instanceof Error ? error.message : "failed" };
}

console.log(JSON.stringify({ contracts: results, movements, state }, (_, value) => (typeof value === "bigint" ? value.toString() : value), 2));
