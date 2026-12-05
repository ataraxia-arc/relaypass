import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  createPublicClient,
  createWalletClient,
  custom,
  decodeFunctionData,
  encodeDeployData,
  encodeFunctionData,
  http,
  isAddress,
  isAddressEqual,
  type Abi,
  type Address,
  type Hash,
  type Hex,
  type WalletClient,
} from "viem";
import { baseSepolia, sepolia } from "viem/chains";
import { useAccount, useConnect } from "wagmi";
import { assessReducedFunding, formatWei, REDUCED, type ReducedInputs, type ReducedReport, type RemainingNeed } from "../config/reduced-funding";
import registryAbi from "../contracts/abis/MembershipRegistry.json";
import controllerAbi from "../contracts/abis/AccessController.json";
import arcadeAbi from "../contracts/abis/EtherArcade.json";
import coordinatorAbi from "../contracts/abis/EtherPassCoordinator.json";
import { reactiveLasna } from "../config/wagmi";
import { lifecycleSentence } from "./lifecycle-status";
import { creationBytecode } from "./creation-code";
import manifestJson from "../../deployments/manifest.json";
import { FOUNDERS_TOPIC, MEMBERSHIP_TOPIC, readActiveSubscription, REACTIVE_IGNORE } from "./subscription-proof";

const SIGNER = "0x7ccD0278e50E2aB1DD54021AE370f26ECDB210Ef" as const;
const FAUCET = "0x9b9BB25f1A81078C544C829c5EB7822d747Cf434" as const;
const SYSTEM = "0x8888888888888888888888888888888888888888" as const;
const PROXY = "0xAa14d9Cd0f788Ca23d11805986C1d8bd035D23b4" as const;
const PERMISSION = "0x3d3b7f9055d354b6a815f0c82e0ddfa3e875e2a8bac53073d720ec4ac5598e45" as const;
const PRICE = 1_000_000_000_000_000n;
const DURATION = 2_592_000n;
const CALLBACK_GAS = 1_000_000n;

const CHAIN_META: Record<ChainId, { hex: Hex; name: string; symbol: string; rpc: string; explorer: string }> = {
  84532: { hex: "0x14a34", name: "Base Sepolia", symbol: "ETH", rpc: "https://sepolia.base.org", explorer: "https://sepolia.basescan.org" },
  11155111: { hex: "0xaa36a7", name: "Ethereum Sepolia", symbol: "ETH", rpc: "https://ethereum-sepolia-rpc.publicnode.com", explorer: "https://sepolia.etherscan.io" },
  5318007: { hex: "0x512577", name: "Reactive Lasna", symbol: "lREACT", rpc: "https://lasna-rpc.rnk.dev/", explorer: "https://lasna.reactscan.net" },
};

const NEXT_REVIEW: Record<TxStep, string> = {
  registry: "Review Registry Deployment",
  coordinator: "Review Coordinator Deployment",
  controller: "Review AccessController Deployment",
  arcade: "Review EtherArcade Deployment",
  configure: "Review Destination Configuration",
  fundCoordinator: "Review Coordinator Reserve",
  fundController: "Review Callback Reserve",
  activate: "Review Subscription Activation",
  purchase: "Review Founders Purchase",
  premium: "Review Premium Generation",
};

const NEXT_APPROVE: Record<TxStep, string> = {
  registry: "Approve Registry Deployment",
  coordinator: "Approve Coordinator Deployment",
  controller: "Approve AccessController Deployment",
  arcade: "Approve EtherArcade Deployment",
  configure: "Approve Destination Configuration",
  fundCoordinator: "Approve Coordinator Reserve",
  fundController: "Approve Callback Reserve",
  activate: "Approve Subscription Activation",
  purchase: "Approve Founders Purchase",
  premium: "Approve Premium Generation",
};

const READ_LABEL = {
  verifySubscription: "Verify Active Subscription",
  watchAccess: "Check Destination Access",
} as const;

function actionLabel(step: ActionStep | null, reviewId: StepId | undefined, blocked: boolean, done: boolean): string {
  if (!step) return blocked ? "Deployment sequence is blocked" : done ? "No further transaction is ready" : "No further transaction is ready";
  if (step === "verifySubscription" || step === "watchAccess") return READ_LABEL[step];
  return reviewId === step ? NEXT_APPROVE[step] : NEXT_REVIEW[step];
}

function criteriaParts(value: unknown): [bigint, Address, bigint, bigint, bigint, bigint] {
  const row = Array.isArray(value) ? value : value && typeof value === "object" ? value as Record<string, unknown> : null;
  if (!row) throw new Error("subscriptionCriteria could not be read. Nothing was sent.");
  const chainId = Array.isArray(row) ? row[0] : row.chainId;
  const registry = Array.isArray(row) ? row[1] : row.registry;
  const topic0 = Array.isArray(row) ? row[2] : row.topic0;
  const topic1 = Array.isArray(row) ? row[3] : row.topic1;
  const topic2 = Array.isArray(row) ? row[4] : row.topic2;
  const topic3 = Array.isArray(row) ? row[5] : row.topic3;
  if (typeof chainId !== "bigint" || typeof registry !== "string" || typeof topic0 !== "bigint" || typeof topic1 !== "bigint" || typeof topic2 !== "bigint" || typeof topic3 !== "bigint") {
    throw new Error("subscriptionCriteria could not be read. Nothing was sent.");
  }
  return [chainId, registry as Address, topic0, topic1, topic2, topic3];
}

function nextOperation(flags: Flags, subscriptionVerified: boolean): ActionStep | null {
  if (flags.problems.length > 0) return null;
  if (!flags.registry) return "registry";
  if (!flags.coordinator) return "coordinator";
  if (!flags.controller) return "controller";
  if (!flags.arcade) return "arcade";
  if (!flags.destination) return "configure";
  if (!flags.coordinatorReserve) return "fundCoordinator";
  if (!flags.controllerReserve) return "fundController";
  if (!flags.activated) return "activate";
  if (!subscriptionVerified) return "verifySubscription";
  if (!flags.purchased) return "purchase";
  if (!flags.destinationAccess) return "watchAccess";
  if (!flags.premium) return "premium";
  return null;
}

type Eip1193 = {
  request: (args: { method: string; params?: unknown[] | object }) => Promise<unknown>;
};

function chainNumber(value: unknown): number {
  if (typeof value === "number") return value;
  if (typeof value !== "string") return 0;
  return value.startsWith("0x") ? Number.parseInt(value, 16) : Number(value);
}

function windowProvider(): Eip1193 | null {
  if (typeof window === "undefined") return null;
  const ethereum = (window as Window & { ethereum?: Eip1193 }).ethereum;
  return ethereum && typeof ethereum.request === "function" ? ethereum : null;
}
const STORAGE_KEY = "etherpass-ops-phase3b-v1";
type ChainId = 84532 | 11155111 | 5318007;
type TxStep = "registry" | "coordinator" | "controller" | "arcade" | "configure" | "fundCoordinator" | "fundController" | "activate" | "purchase" | "premium";
type ReadStep = "verifySubscription" | "watchAccess";
type ActionStep = TxStep | ReadStep;
type StepId = "faucet" | ActionStep;

const faucetAbi = [
  { type: "function", name: "request", stateMutability: "payable", inputs: [{ name: "recipient", type: "address" }], outputs: [] },
] as const;
const depositAbi = [
  { type: "function", name: "depositTo", stateMutability: "payable", inputs: [{ name: "account", type: "address" }], outputs: [] },
] as const;
const feeAbi = [
  { type: "function", name: "_extraGas", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
  { type: "function", name: "_gasPriceCoeffPer1000", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
] as const;

interface Saved {
  address: Address;
  hash: Hash;
}

interface Progress {
  faucetHash?: Hash;
  registry?: Saved;
  coordinator?: Saved;
  controller?: Saved;
  arcade?: Saved;
  configureHash?: Hash;
  coordinatorReserveHash?: Hash;
  controllerReserveHash?: Hash;
  activateHash?: Hash;
  purchaseHash?: Hash;
  premiumHash?: Hash;
  premiumBalanceBefore?: string;
}

interface Flags {
  registry: boolean;
  coordinator: boolean;
  controller: boolean;
  arcade: boolean;
  destination: boolean;
  coordinatorReserve: boolean;
  controllerReserve: boolean;
  activated: boolean;
  purchased: boolean;
  destinationAccess: boolean;
  premium: boolean;
  problems: string[];
}

interface Review {
  id: StepId;
  chainId: ChainId;
  chainLabel: string;
  to: string;
  method: string;
  args: string;
  valueWei: bigint;
  gas: bigint;
  gasPrice: bigint;
  balanceWei: bigint;
  calldata: Hex;
  snap: string;
}

const EMPTY_FLAGS: Flags = {
  registry: false,
  coordinator: false,
  controller: false,
  arcade: false,
  destination: false,
  coordinatorReserve: false,
  controllerReserve: false,
  activated: false,
  purchased: false,
  destinationAccess: false,
  premium: false,
  problems: [],
};

function asBigint(value: unknown): bigint {
  if (typeof value !== "bigint") throw new Error("A contract read did not return an integer.");
  return value;
}

function readProgress(): Progress {
  const stored = readStored();
  return seedVerified(stored);
}

function readStored(): Progress {
  if (typeof localStorage === "undefined") return {};
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}") as Progress;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function manifestAddress(name: string): Address | null {
  const row = (manifestJson.contracts as Array<{ name: string; address?: string | null }>).find((item) => item.name === name);
  return row?.address && isAddress(row.address) ? row.address : null;
}

function manifestHash(name: string): Hash | undefined {
  const row = (manifestJson.contracts as Array<{ name: string; deploymentTransaction?: string | null }>).find((item) => item.name === name);
  return row?.deploymentTransaction && /^0x[0-9a-fA-F]{64}$/.test(row.deploymentTransaction) ? row.deploymentTransaction as Hash : undefined;
}

function txHash(value: string | undefined): Hash | undefined {
  return value && /^0x[0-9a-fA-F]{64}$/.test(value) ? (value as Hash) : undefined;
}

function seedVerified(stored: Progress): Progress {
  const next = { ...stored };
  const registry = manifestAddress("MembershipRegistry");
  const coordinator = manifestAddress("EtherPassCoordinator");
  const controller = manifestAddress("AccessController");
  const arcade = manifestAddress("EtherArcade");
  if (!next.registry && registry && manifestHash("MembershipRegistry")) next.registry = { address: registry, hash: manifestHash("MembershipRegistry")! };
  if (!next.coordinator && coordinator && manifestHash("EtherPassCoordinator")) next.coordinator = { address: coordinator, hash: manifestHash("EtherPassCoordinator")! };
  if (!next.controller && controller && manifestHash("AccessController")) next.controller = { address: controller, hash: manifestHash("AccessController")! };
  if (!next.arcade && arcade && manifestHash("EtherArcade")) next.arcade = { address: arcade, hash: manifestHash("EtherArcade")! };
  const lifecycle = manifestJson.lifecycle as { originPurchase?: string; premiumGeneration?: string; resourceBalanceBefore?: string } | undefined;
  const funding = manifestJson.funding as { coordinatorDeposit?: string; controllerDeposit?: string } | undefined;
  const subscription = manifestJson.subscription as { activationTransaction?: string } | undefined;
  if (!next.purchaseHash) next.purchaseHash = txHash(lifecycle?.originPurchase);
  if (!next.premiumHash) next.premiumHash = txHash(lifecycle?.premiumGeneration);
  if (!next.premiumBalanceBefore && lifecycle?.resourceBalanceBefore === "0") next.premiumBalanceBefore = "0";
  if (!next.coordinatorReserveHash) next.coordinatorReserveHash = txHash(funding?.coordinatorDeposit);
  if (!next.controllerReserveHash) next.controllerReserveHash = txHash(funding?.controllerDeposit);
  if (!next.activateHash) next.activateHash = txHash(subscription?.activationTransaction);
  return next;
}

function writeProgress(progress: Progress) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
}

function sameAddress(value: unknown, expected: Address): boolean {
  return typeof value === "string" && isAddress(value) && isAddressEqual(value, expected);
}

function sameWord(value: unknown, expected: string): boolean {
  return typeof value === "string" && value.toLowerCase() === expected.toLowerCase();
}

function chainClient(clients: Clients, chainId: ChainId): ChainRpc {
  if (chainId === 84532) return clients.base;
  if (chainId === 11155111) return clients.sepolia;
  return clients.lasna;
}

interface ChainRpc {
  getBytecode(args: { address: Address }): Promise<Hex | undefined>;
  readContract(args: { address: Address; abi: Abi | readonly unknown[]; functionName: string; args?: readonly unknown[] }): Promise<unknown>;
  getBalance(args: { address: Address }): Promise<bigint>;
  getGasPrice(): Promise<bigint>;
  estimateGas(args: { account: Address; data: Hex }): Promise<bigint>;
  estimateContractGas(args: { address: Address; abi: Abi | readonly unknown[]; functionName: string; args?: readonly unknown[]; value?: bigint; account: Address }): Promise<bigint>;
  simulateContract(args: { address: Address; abi: Abi | readonly unknown[]; functionName: string; args?: readonly unknown[]; value?: bigint; account: Address }): Promise<unknown>;
  getTransactionReceipt(args: { hash: Hash }): Promise<{ status: "success" | "reverted"; contractAddress?: Address | null }>;
  getTransaction(args: { hash: Hash }): Promise<{ to: Address | null; value: bigint; input: Hex }>;
  waitForTransactionReceipt(args: { hash: Hash }): Promise<{ status: "success" | "reverted"; contractAddress: Address | null }>;
}

interface Clients {
  base: ChainRpc;
  sepolia: ChainRpc;
  lasna: ChainRpc;
}

function remainingNeed(flags: Flags): RemainingNeed {
  return {
    baseGas: (flags.registry ? 0n : REDUCED.registryDeployGas) + (flags.purchased ? 0n : REDUCED.purchaseGas),
    baseValue: flags.purchased ? 0n : REDUCED.foundersPriceWei,
    sepoliaGas:
      (flags.controller ? 0n : REDUCED.controllerDeployGas) +
      (flags.arcade ? 0n : REDUCED.arcadeDeployGas) +
      (flags.premium ? 0n : REDUCED.premiumGas),
    sepoliaReserve: flags.controllerReserve ? 0n : REDUCED.controllerReserveWei,
    lasnaGas:
      (flags.coordinator ? 0n : REDUCED.coordinatorDeployGas) +
      (flags.destination ? 0n : REDUCED.configureGas) +
      (flags.activated ? 0n : REDUCED.activateCapGas),
    lasnaReserve: flags.coordinatorReserve ? 0n : REDUCED.coordinatorReserveWei,
  };
}

async function hasCode(client: ChainRpc, address: Address): Promise<"present" | "empty"> {
  const code = await client.getBytecode({ address });
  return code && code !== "0x" ? "present" : "empty";
}

async function reserveStatus(
  client: ChainRpc,
  hash: Hash | undefined,
  spender: Address,
  target: Address,
  value: bigint,
): Promise<"paid" | "absent" | "reverted" | "mismatch" | "unread"> {
  if (!hash) return "absent";
  try {
    const receipt = await client.getTransactionReceipt({ hash });
    const tx = await client.getTransaction({ hash });
    if (receipt.status !== "success") return "reverted";
    if (!tx.to || !isAddressEqual(tx.to, spender) || tx.value !== value) return "mismatch";
    const decoded = decodeFunctionData({ abi: depositAbi, data: tx.input });
    if (decoded.functionName !== "depositTo" || !isAddressEqual(decoded.args[0], target)) return "mismatch";
    return "paid";
  } catch {
    return "unread";
  }
}

async function reconcile(clients: Clients, progress: Progress): Promise<Flags> {
  const flags: Flags = { ...EMPTY_FLAGS, problems: [] };
  const problem = (message: string) => flags.problems.push(message);

  if (progress.registry) {
    try {
      const code = await hasCode(clients.base, progress.registry.address);
      if (code === "empty") problem(`Saved registry ${progress.registry.address} has no code. It was not redeployed.`);
      else {
        const pass = (await clients.base.readContract({
          address: progress.registry.address,
          abi: registryAbi as Abi,
          functionName: "getPass",
          args: [1n],
        })) as { issuer: Address; priceWei: bigint; duration: bigint; permissionId: Hex; exists: boolean };
        const registrar = await clients.base.readContract({
          address: progress.registry.address,
          abi: registryAbi as Abi,
          functionName: "registrar",
        });
        flags.registry =
          sameAddress(pass.issuer, SIGNER) &&
          pass.priceWei === PRICE &&
          pass.duration === DURATION &&
          sameWord(pass.permissionId, PERMISSION) &&
          pass.exists === true &&
          sameAddress(registrar, SIGNER);
        if (!flags.registry) problem(`Registry ${progress.registry.address} does not match the Founders constructor. It was not redeployed.`);
      }
    } catch {
      problem("Saved registry could not be read. Nothing was sent.");
    }
  }

  if (progress.coordinator) {
    try {
      const code = await hasCode(clients.lasna, progress.coordinator.address);
      if (code === "empty") problem(`Saved coordinator ${progress.coordinator.address} has no code. It was not redeployed.`);
      else if (!progress.registry || !flags.registry) problem("Coordinator is saved, but the registry it must point at is not verified.");
      else {
        const origin = await clients.lasna.readContract({
          address: progress.coordinator.address,
          abi: coordinatorAbi as Abi,
          functionName: "originRegistry",
        });
        const operator = await clients.lasna.readContract({
          address: progress.coordinator.address,
          abi: coordinatorAbi as Abi,
          functionName: "operator",
        });
        flags.coordinator = sameAddress(origin, progress.registry.address) && sameAddress(operator, SIGNER);
        if (!flags.coordinator) problem(`Coordinator ${progress.coordinator.address} does not match this registry and signer. It was not redeployed.`);
      }
    } catch {
      problem("Saved coordinator could not be read. Nothing was sent.");
    }
  }

  if (progress.controller) {
    try {
      const code = await hasCode(clients.sepolia, progress.controller.address);
      if (code === "empty") problem(`Saved AccessController ${progress.controller.address} has no code. It was not redeployed.`);
      else if (!progress.coordinator || !flags.coordinator || !progress.registry) problem("AccessController is saved, but its coordinator is not verified.");
      else {
        const sender = await clients.sepolia.readContract({ address: progress.controller.address, abi: controllerAbi as Abi, functionName: "_CALLBACK_SENDER" });
        const provider = await clients.sepolia.readContract({ address: progress.controller.address, abi: controllerAbi as Abi, functionName: "_SERVICE_PROVIDER" });
        const originChain = await clients.sepolia.readContract({ address: progress.controller.address, abi: controllerAbi as Abi, functionName: "originChainId" });
        const originRegistry = await clients.sepolia.readContract({ address: progress.controller.address, abi: controllerAbi as Abi, functionName: "originRegistry" });
        const passId = await clients.sepolia.readContract({ address: progress.controller.address, abi: controllerAbi as Abi, functionName: "supportedPassId" });
        const permission = await clients.sepolia.readContract({ address: progress.controller.address, abi: controllerAbi as Abi, functionName: "supportedPermissionId" });
        flags.controller =
          sameAddress(sender, progress.coordinator.address) &&
          sameAddress(provider, PROXY) &&
          originChain === 84532n &&
          sameAddress(originRegistry, progress.registry.address) &&
          passId === 1n &&
          sameWord(permission, PERMISSION);
        if (!flags.controller) problem(`AccessController ${progress.controller.address} does not match the official proxy and coordinator. It was not redeployed.`);
      }
    } catch {
      problem("Saved AccessController could not be read. Nothing was sent.");
    }
  }

  if (progress.arcade) {
    try {
      const code = await hasCode(clients.sepolia, progress.arcade.address);
      if (code === "empty") problem(`Saved EtherArcade ${progress.arcade.address} has no code. It was not redeployed.`);
      else if (!progress.controller || !flags.controller) problem("EtherArcade is saved, but its AccessController is not verified.");
      else {
        const controller = await clients.sepolia.readContract({ address: progress.arcade.address, abi: arcadeAbi as Abi, functionName: "accessController" });
        const passId = await clients.sepolia.readContract({ address: progress.arcade.address, abi: arcadeAbi as Abi, functionName: "foundersPassId" });
        flags.arcade = sameAddress(controller, progress.controller.address) && passId === 1n;
        if (!flags.arcade) problem(`EtherArcade ${progress.arcade.address} does not match this AccessController. It was not redeployed.`);
      }
    } catch {
      problem("Saved EtherArcade could not be read. Nothing was sent.");
    }
  }

  if (flags.coordinator && flags.controller && progress.coordinator && progress.controller) {
    try {
      const configured = await clients.lasna.readContract({
        address: progress.coordinator.address,
        abi: coordinatorAbi as Abi,
        functionName: "destinationConfigured",
      });
      const destination = await clients.lasna.readContract({
        address: progress.coordinator.address,
        abi: coordinatorAbi as Abi,
        functionName: "destinationController",
      });
      const gasLimit = await clients.lasna.readContract({
        address: progress.coordinator.address,
        abi: coordinatorAbi as Abi,
        functionName: "callbackGasLimit",
      });
      if (configured === true && sameAddress(destination, progress.controller.address) && gasLimit === CALLBACK_GAS) flags.destination = true;
      else if (configured === true) problem("Destination is already configured with different arguments. configureDestination was not sent again.");
    } catch {
      problem("Coordinator destination could not be read. Configuration was not sent.");
    }
  }

  if (progress.coordinator) {
    const status = await reserveStatus(clients.lasna, progress.coordinatorReserveHash, SYSTEM, progress.coordinator.address, REDUCED.coordinatorReserveWei);
    if (status === "paid") flags.coordinatorReserve = true;
    if (status === "reverted") problem("Coordinator reserve transaction reverted. It was not sent again.");
    if (status === "mismatch") problem("Coordinator reserve transaction does not match depositTo of 1 lREACT. It was not sent again.");
    if (status === "unread" && progress.coordinatorReserveHash) problem("Coordinator reserve receipt could not be read. depositTo was not sent again.");
  }
  if (progress.controller) {
    const status = await reserveStatus(clients.sepolia, progress.controllerReserveHash, PROXY, progress.controller.address, REDUCED.controllerReserveWei);
    if (status === "paid") flags.controllerReserve = true;
    if (status === "reverted") problem("Controller reserve transaction reverted. It was not sent again.");
    if (status === "mismatch") problem("Controller reserve transaction does not match depositTo of 0.015 ETH. It was not sent again.");
    if (status === "unread" && progress.controllerReserveHash) problem("Controller reserve receipt could not be read. depositTo was not sent again.");
  }

  if (flags.coordinator && progress.coordinator) {
    try {
      const intended = await clients.lasna.readContract({ address: progress.coordinator.address, abi: coordinatorAbi as Abi, functionName: "subscriptionIntended" });
      const count = asBigint(await clients.lasna.readContract({ address: progress.coordinator.address, abi: coordinatorAbi as Abi, functionName: "activationCount" }));
      flags.activated = intended === true && count > 0n;
    } catch {
      problem("Subscription intent could not be read. Nothing was sent.");
    }
    if (progress.activateHash) {
      try {
        const receipt = await clients.lasna.getTransactionReceipt({ hash: progress.activateHash });
        if (receipt.status !== "success") problem("Subscription activation reverted. It was not sent again.");
        else if (!flags.activated) problem("Activation receipt succeeded, but subscriptionIntended is not set. It was not treated as an active subscription.");
      } catch {
        problem("Activation receipt could not be read. It was not sent again.");
      }
    }
  }

  if (flags.registry && progress.registry) {
    try {
      const active = await clients.base.readContract({ address: progress.registry.address, abi: registryAbi as Abi, functionName: "isMembershipActive", args: [SIGNER, 1n] });
      flags.purchased = active === true;
      if (progress.purchaseHash) {
        const receipt = await clients.base.getTransactionReceipt({ hash: progress.purchaseHash });
        if (receipt.status !== "success") problem("Founders purchase reverted. It was not sent again.");
        else if (!flags.purchased) problem("Purchase receipt succeeded, but the origin membership is not active. Destination access was not assumed.");
      }
    } catch {
      if (progress.purchaseHash) problem("Founders purchase receipt could not be read. It was not sent again.");
    }
  }

  if (flags.controller && progress.controller) {
    try {
      const access = await clients.sepolia.readContract({
        address: progress.controller.address,
        abi: controllerAbi as Abi,
        functionName: "hasAccess",
        args: [SIGNER, 1n, PERMISSION],
      });
      flags.destinationAccess = access === true;
    } catch {
      problem("Destination access could not be read. Premium was not sent.");
    }
  }

  if (flags.arcade && progress.arcade && progress.premiumHash) {
    try {
      const receipt = await clients.sepolia.getTransactionReceipt({ hash: progress.premiumHash });
      const amount = asBigint(await clients.sepolia.readContract({ address: progress.arcade.address, abi: arcadeAbi as Abi, functionName: "PREMIUM_AMOUNT" }));
      const balance = asBigint(await clients.sepolia.readContract({ address: progress.arcade.address, abi: arcadeAbi as Abi, functionName: "getResourceBalance", args: [SIGNER] }));
      const before = progress.premiumBalanceBefore ? BigInt(progress.premiumBalanceBefore) : null;
      if (receipt.status !== "success") problem("Premium generation reverted. It was not sent again.");
      else if (before === null) problem("Premium receipt exists, but the balance from before the transaction was not saved. It was not sent again.");
      else if (balance - before !== amount) problem(`Premium receipt succeeded, but the crystal balance did not increase by ${amount.toString()}. It was not sent again.`);
      else flags.premium = true;
    } catch {
      problem("Premium receipt could not be read. It was not sent again.");
    }
  }

  return flags;
}

export function DeployConsole() {
  const account = useAccount();
  const { connect, connectors, isPending } = useConnect();
  const [progress, setProgress] = useState<Progress>({});
  const [flags, setFlags] = useState<Flags>(EMPTY_FLAGS);
  const [report, setReport] = useState<ReducedReport | null>(null);
  const [conservative, setConservative] = useState("not read");
  const [balances, setBalances] = useState("Reading balances.");
  const [notice, setNotice] = useState<string | null>(null);
  const [authorize, setAuthorize] = useState(false);
  const [busy, setBusy] = useState(false);
  const [review, setReview] = useState<Review | null>(null);
  const [faucetBytes, setFaucetBytes] = useState<number | null>(null);
  const [faucetReview, setFaucetReview] = useState<{ gas: bigint; gasPrice: bigint; balanceWei: bigint } | null>(null);
  const [lasnaLive, setLasnaLive] = useState<bigint | null>(null);
  const [walletReady, setWalletReady] = useState(false);
  const [subscriptionVerified, setSubscriptionVerified] = useState(false);
  const subscriptionChecked = useRef(false);
  const confirmSubscriptionRef = useRef<(current: Progress) => Promise<unknown>>(async () => {
    throw new Error("The subscription check is not ready.");
  });
  const convertCard = useRef<HTMLDivElement>(null);
  const clients = useMemo<Clients>(() => ({
    base: createPublicClient({ chain: baseSepolia, transport: http("https://sepolia.base.org", { timeout: 12_000 }) }) as unknown as ChainRpc,
    sepolia: createPublicClient({ chain: sepolia, transport: http("https://ethereum-sepolia-rpc.publicnode.com", { timeout: 12_000 }) }) as unknown as ChainRpc,
    lasna: createPublicClient({ chain: reactiveLasna, transport: http("https://lasna-rpc.rnk.dev/", { timeout: 12_000 }) }) as unknown as ChainRpc,
  }), []);

  const readInputs = useCallback(async (): Promise<ReducedInputs & { faucetBytes: number }> => {
    const [baseWei, sepoliaWei, lasnaWei, baseGasPrice, sepoliaGasPrice, lasnaGasPrice, sepoliaExtraGas, sepoliaCoeffPer1000, lasnaExtraGas, lasnaCoeffPer1000, faucetCode] = await Promise.all([
      clients.base.getBalance({ address: SIGNER }),
      clients.sepolia.getBalance({ address: SIGNER }),
      clients.lasna.getBalance({ address: SIGNER }),
      clients.base.getGasPrice(),
      clients.sepolia.getGasPrice(),
      clients.lasna.getGasPrice(),
      clients.sepolia.readContract({ address: PROXY, abi: feeAbi, functionName: "_extraGas" }),
      clients.sepolia.readContract({ address: PROXY, abi: feeAbi, functionName: "_gasPriceCoeffPer1000" }),
      clients.lasna.readContract({ address: SYSTEM, abi: feeAbi, functionName: "_extraGas" }),
      clients.lasna.readContract({ address: SYSTEM, abi: feeAbi, functionName: "_gasPriceCoeffPer1000" }),
      clients.sepolia.getBytecode({ address: FAUCET }),
    ]);
    const bytes = faucetCode && faucetCode !== "0x" ? (faucetCode.length - 2) / 2 : 0;
    return {
      baseWei,
      sepoliaWei,
      lasnaWei,
      baseGasPrice,
      sepoliaGasPrice,
      lasnaGasPrice,
      sepoliaExtraGas: asBigint(sepoliaExtraGas),
      sepoliaCoeffPer1000: asBigint(sepoliaCoeffPer1000),
      lasnaExtraGas: asBigint(lasnaExtraGas),
      lasnaCoeffPer1000: asBigint(lasnaCoeffPer1000),
      faucetBytes: bytes,
    };
  }, [clients]);

  const load = useCallback(async () => {
    const stored = readProgress();
    const nextFlags = await reconcile(clients, stored);
    const inputs = await readInputs();
    const nextReport = assessReducedFunding(inputs, remainingNeed(nextFlags));
    const conservativeReady = inputs.baseWei >= 15_000_000_000_000_000n && inputs.sepoliaWei >= 100_000_000_000_000_000n && inputs.lasnaWei >= 3_000_000_000_000_000_000n;
    setProgress(stored);
    setFlags(nextFlags);
    setReport(nextReport);
    if (!nextFlags.activated) setSubscriptionVerified(false);
    setFaucetBytes(inputs.faucetBytes);
    setConservative(conservativeReady ? "headline balances met; the unchanged script still applies remainder rules" : "not-ready");
    setBalances(`Base ${formatWei(inputs.baseWei)} ETH · Sepolia ${formatWei(inputs.sepoliaWei)} ETH · Lasna ${formatWei(inputs.lasnaWei)} lREACT`);
    return { inputs, report: nextReport, flags: nextFlags };
  }, [clients, readInputs]);

  useEffect(() => {
    void load().catch((error: unknown) => setNotice(error instanceof Error ? error.message : "Balance read failed."));
  }, [load]);

  useEffect(() => {
    setWalletReady(Boolean(windowProvider()));
  }, [account.address]);

  useEffect(() => {
    if (!progress.faucetHash) return;
    let stopped = false;
    const readLasna = async () => {
      try {
        const wei = await clients.lasna.getBalance({ address: SIGNER });
        if (!stopped) setLasnaLive(wei);
      } catch {
        // A failed Lasna read must not clear the Sepolia hash or unlock deployment.
      }
    };
    void readLasna();
    const timer = setInterval(() => void readLasna(), 8_000);
    return () => {
      stopped = true;
      clearInterval(timer);
    };
  }, [clients, progress.faucetHash]);

  useEffect(() => {
    if (!flags.purchased || flags.destinationAccess || !progress.purchaseHash) return;
    let tries = 0;
    const timer = setInterval(() => {
      tries += 1;
      if (tries > 30) {
        clearInterval(timer);
        setNotice("Destination access is still not true. No callback was invented.");
        return;
      }
      void load().catch(() => undefined);
    }, 20_000);
    return () => clearInterval(timer);
  }, [flags.purchased, flags.destinationAccess, progress.purchaseHash, load]);

  useEffect(() => {
    if (subscriptionChecked.current) return;
    if (!flags.activated || flags.problems.length > 0 || !progress.coordinator || !progress.registry) return;
    subscriptionChecked.current = true;
    void confirmSubscriptionRef.current(progress).catch((error: unknown) => {
      setNotice(error instanceof Error ? error.message : "The Lasna filter could not be read.");
    });
  }, [flags.activated, flags.problems.length, progress]);

  const signerMatches = Boolean(account.address && isAddressEqual(account.address, SIGNER));
  const deployLocked = !report?.deploymentReady || flags.problems.length > 0;

  const save = (patch: Partial<Progress>) => {
    const next = { ...readProgress(), ...patch };
    writeProgress(next);
    setProgress(next);
  };

  const confirmSubscription = async (current: Progress) => {
    if (!current.coordinator || !current.registry) throw new Error("The registry and coordinator are not verified. The subscription was not checked.");
    const intended = await clients.lasna.readContract({ address: current.coordinator.address, abi: coordinatorAbi as Abi, functionName: "subscriptionIntended" });
    const count = asBigint(await clients.lasna.readContract({ address: current.coordinator.address, abi: coordinatorAbi as Abi, functionName: "activationCount" }));
    if (intended !== true || count === 0n) {
      setSubscriptionVerified(false);
      throw new Error("The coordinator has not recorded subscription intent. A Lasna filter was not treated as a substitute, and nothing was sent.");
    }
    const [chainId, registry, topic0, topic1, topic2, topic3] = criteriaParts(await clients.lasna.readContract({ address: current.coordinator.address, abi: coordinatorAbi as Abi, functionName: "subscriptionCriteria" }));
    if (chainId !== 84532n || !sameAddress(registry, current.registry.address) || topic0 !== BigInt(MEMBERSHIP_TOPIC) || topic1 !== BigInt(REACTIVE_IGNORE) || topic2 !== 1n || topic3 !== BigInt(REACTIVE_IGNORE)) {
      setSubscriptionVerified(false);
      throw new Error("subscriptionCriteria does not match Base Sepolia, this registry, and Founders pass 1. Nothing was sent.");
    }
    const proof = await readActiveSubscription(CHAIN_META[5318007].rpc, {
      chainId: 84532,
      registry: current.registry.address,
      coordinator: current.coordinator.address,
      topic0: MEMBERSHIP_TOPIC,
      topic2: FOUNDERS_TOPIC,
    });
    setSubscriptionVerified(proof.active);
    if (!proof.active) throw new Error(proof.reason);
    return proof;
  };
  confirmSubscriptionRef.current = confirmSubscription;

  const quoteStep = async (id: StepId, inputs: ReducedInputs, current = readProgress()) => {
    const balanceOf = (chainId: ChainId) => (chainId === 84532 ? inputs.baseWei : chainId === 11155111 ? inputs.sepoliaWei : inputs.lasnaWei);
    const priceOf = (chainId: ChainId) => (chainId === 84532 ? inputs.baseGasPrice : chainId === 11155111 ? inputs.sepoliaGasPrice : inputs.lasnaGasPrice);
    if (id === "faucet") {
      const gas = await clients.sepolia.estimateContractGas({ address: FAUCET, abi: faucetAbi, functionName: "request", args: [SIGNER], value: REDUCED.faucetWei, account: SIGNER });
      await clients.sepolia.simulateContract({ address: FAUCET, abi: faucetAbi, functionName: "request", args: [SIGNER], value: REDUCED.faucetWei, account: SIGNER });
      const calldata = encodeFunctionData({ abi: faucetAbi, functionName: "request", args: [SIGNER] });
      return reviewFrom(id, sepolia.id, "Ethereum Sepolia", FAUCET, "request(address)", SIGNER, REDUCED.faucetWei, gas, priceOf(sepolia.id), balanceOf(sepolia.id), calldata, inputs);
    }

    if (id === "registry" || id === "coordinator" || id === "controller" || id === "arcade") {
      const chain = id === "registry" ? baseSepolia : id === "coordinator" ? reactiveLasna : sepolia;
      const abi = (id === "registry" ? registryAbi : id === "coordinator" ? coordinatorAbi : id === "controller" ? controllerAbi : arcadeAbi) as Abi;
      const bytecode = creationBytecode[id] as Hex;
      const args = id === "registry"
        ? [SIGNER, SIGNER, PRICE, DURATION]
        : id === "coordinator"
          ? [current.registry!.address, SIGNER]
          : id === "controller"
            ? [PROXY, current.coordinator!.address, 84532n, current.registry!.address, 1n, PERMISSION]
            : [current.controller!.address, 1n];
      const calldata = encodeDeployData({ abi, bytecode, args });
      const gas = await chainClient(clients, chain.id as ChainId).estimateGas({ account: SIGNER, data: calldata });
      const argText = args.map((value) => value.toString()).join(", ");
      return reviewFrom(id, chain.id as ChainId, chain.name, "new contract", "constructor", argText, 0n, gas, priceOf(chain.id as ChainId), balanceOf(chain.id as ChainId), calldata, inputs);
    }

    if (id === "configure") {
      const calldata = encodeFunctionData({ abi: coordinatorAbi as Abi, functionName: "configureDestination", args: [current.controller!.address, CALLBACK_GAS] });
      const gas = await clients.lasna.estimateContractGas({
        address: current.coordinator!.address,
        abi: coordinatorAbi as Abi,
        functionName: "configureDestination",
        args: [current.controller!.address, CALLBACK_GAS],
        account: SIGNER,
      });
      await clients.lasna.simulateContract({
        address: current.coordinator!.address,
        abi: coordinatorAbi as Abi,
        functionName: "configureDestination",
        args: [current.controller!.address, CALLBACK_GAS],
        account: SIGNER,
      });
      return reviewFrom(id, reactiveLasna.id, reactiveLasna.name, current.coordinator!.address, "configureDestination(address,uint64)", `${current.controller!.address}, ${CALLBACK_GAS}`, 0n, gas, inputs.lasnaGasPrice, inputs.lasnaWei, calldata, inputs);
    }

    if (id === "activate") {
      const calldata = encodeFunctionData({ abi: coordinatorAbi as Abi, functionName: "activateSubscription" });
      const gas = await clients.lasna.estimateContractGas({ address: current.coordinator!.address, abi: coordinatorAbi as Abi, functionName: "activateSubscription", account: SIGNER });
      if (gas > REDUCED.activateCapGas) throw new Error(`Activation estimates ${gas.toString()} gas, above the 900000 cap. Nothing was sent.`);
      await clients.lasna.simulateContract({ address: current.coordinator!.address, abi: coordinatorAbi as Abi, functionName: "activateSubscription", account: SIGNER });
      return reviewFrom(id, reactiveLasna.id, reactiveLasna.name, current.coordinator!.address, "activateSubscription()", "none", 0n, gas, inputs.lasnaGasPrice, inputs.lasnaWei, calldata, inputs);
    }

    if (id === "purchase") {
      await confirmSubscription(current);
      const registry = current.registry!.address;
      const pass = (await clients.base.readContract({ address: registry, abi: registryAbi as Abi, functionName: "getPass", args: [1n] })) as { priceWei: bigint; saleEnabled: boolean };
      if (pass.priceWei !== PRICE || pass.saleEnabled !== true) throw new Error("Founders price or sale flag does not match 0.001 ETH. The purchase was not prepared.");
      const active = await clients.base.readContract({ address: registry, abi: registryAbi as Abi, functionName: "isMembershipActive", args: [SIGNER, 1n] });
      if (active === true) throw new Error("This signer already has an active Founders membership. purchasePass was not prepared.");
      try {
        await clients.sepolia.simulateContract({ address: current.arcade!.address, abi: arcadeAbi as Abi, functionName: "generatePremium", account: SIGNER });
        throw new Error("generatePremium simulated successfully before destination access. The purchase was not prepared.");
      } catch (error) {
        const message = error instanceof Error ? error.message : "";
        if (message.includes("simulated successfully") || /fetch|timeout|network|HTTP request failed/i.test(message)) {
          throw error instanceof Error ? error : new Error("Premium denial could not be simulated. The purchase was not prepared.");
        }
      }
      const calldata = encodeFunctionData({ abi: registryAbi as Abi, functionName: "purchasePass", args: [1n] });
      const gas = await clients.base.estimateContractGas({ address: registry, abi: registryAbi as Abi, functionName: "purchasePass", args: [1n], value: PRICE, account: SIGNER });
      await clients.base.simulateContract({ address: registry, abi: registryAbi as Abi, functionName: "purchasePass", args: [1n], value: PRICE, account: SIGNER });
      return reviewFrom(id, baseSepolia.id, baseSepolia.name, registry, "purchasePass(uint256)", "1", PRICE, gas, inputs.baseGasPrice, inputs.baseWei, calldata, inputs);
    }

    if (id === "premium") {
      const access = await clients.sepolia.readContract({
        address: current.controller!.address,
        abi: controllerAbi as Abi,
        functionName: "hasAccess",
        args: [SIGNER, 1n, PERMISSION],
      });
      if (access !== true) throw new Error("Destination hasAccess is not true. Premium was not prepared.");
      const arcade = current.arcade!.address;
      const before = asBigint(await clients.sepolia.readContract({ address: arcade, abi: arcadeAbi as Abi, functionName: "getResourceBalance", args: [SIGNER] }));
      const amount = asBigint(await clients.sepolia.readContract({ address: arcade, abi: arcadeAbi as Abi, functionName: "PREMIUM_AMOUNT" }));
      if (amount !== 50n) throw new Error(`Premium amount is ${amount.toString()}, not 50. Nothing was sent.`);
      const calldata = encodeFunctionData({ abi: arcadeAbi as Abi, functionName: "generatePremium" });
      const gas = await clients.sepolia.estimateContractGas({ address: arcade, abi: arcadeAbi as Abi, functionName: "generatePremium", account: SIGNER });
      await clients.sepolia.simulateContract({ address: arcade, abi: arcadeAbi as Abi, functionName: "generatePremium", account: SIGNER });
      save({ premiumBalanceBefore: before.toString() });
      return reviewFrom(id, sepolia.id, sepolia.name, arcade, "generatePremium()", `balance before ${before.toString()}; expected +${amount.toString()}`, 0n, gas, inputs.sepoliaGasPrice, inputs.sepoliaWei, calldata, inputs);
    }

    if (id !== "fundCoordinator" && id !== "fundController") throw new Error("That step is not a transaction.");
    const coordinatorFund = id === "fundCoordinator";
    const target = coordinatorFund ? current.coordinator!.address : current.controller!.address;
    const spender = coordinatorFund ? SYSTEM : PROXY;
    const value = coordinatorFund ? REDUCED.coordinatorReserveWei : REDUCED.controllerReserveWei;
    const client = coordinatorFund ? clients.lasna : clients.sepolia;
    const chainId = coordinatorFund ? reactiveLasna.id : sepolia.id;
    const calldata = encodeFunctionData({ abi: depositAbi, functionName: "depositTo", args: [target] });
    const gas = await client.estimateContractGas({ address: spender, abi: depositAbi, functionName: "depositTo", args: [target], value, account: SIGNER });
    await client.simulateContract({ address: spender, abi: depositAbi, functionName: "depositTo", args: [target], value, account: SIGNER });
    return reviewFrom(id, chainId, coordinatorFund ? reactiveLasna.name : sepolia.name, spender, "depositTo(address)", target, value, gas, priceOf(chainId), balanceOf(chainId), calldata, inputs);
  };

  const prepare = async (id: StepId) => {
    const latest = await load();
    if (id === "faucet") {
      if (!latest.report.faucetSupported) throw new Error("The reduced profile does not support another 0.02 ETH conversion at these prices.");
      if (latest.inputs.faucetBytes !== 776) throw new Error("Faucet bytecode is not the previously verified 776 bytes. The conversion was not offered.");
    } else if (!latest.report.deploymentReady || latest.flags.problems.length > 0) {
      throw new Error(latest.flags.problems[0] || latest.report.reasons[0] || "Observed balances do not satisfy the reduced profile.");
    }
    assertOrder(id, latest.flags);
    const next = await quoteStep(id, latest.inputs);
    setReview(next);
    setFaucetReview(null);
    setNotice("Nothing is sent until you approve this exact transaction in MetaMask.");
  };

  const sign = async () => {
    if (!review) throw new Error("Prepare a review first.");
    const ethereum = await provider();
    await requireChain(ethereum, review.chainId);
    await requireFaucetSigner(ethereum);
    const inputs = await readInputs();
    const again = await quoteStep(review.id, inputs);
    if (again.calldata !== review.calldata || again.valueWei !== review.valueWei || again.chainId !== review.chainId) {
      setReview(null);
      throw new Error("The transaction changed after review. Nothing was sent.");
    }
    if (again.gas > (review.gas * 12n) / 10n) {
      setReview(again);
      throw new Error("Gas increased past the reviewed estimate. Nothing was sent. Review the new figure, then approve it.");
    }
    const chain = review.chainId === 84532 ? baseSepolia : review.chainId === 11155111 ? sepolia : reactiveLasna;
    const walletClient = createWalletClient({ account: SIGNER, chain, transport: custom(ethereum) });
    const hash = await sendReviewed(walletClient, review, readProgress(), again.gas);
    const client = chainClient(clients, review.chainId);
    const receipt = await client.waitForTransactionReceipt({ hash });
    if (receipt.status !== "success") throw new Error("The transaction reverted. It was not retried.");
    if (review.id === "faucet") {
      save({ faucetHash: hash });
      setNotice("Ethereum Sepolia accepted the faucet payment. That receipt is not an lREACT balance. Read Lasna again before any deployment.");
    } else if (review.id === "registry" || review.id === "coordinator" || review.id === "controller" || review.id === "arcade") {
      if (!receipt.contractAddress) throw new Error("The receipt did not contain a contract address.");
      save({ [review.id]: { address: receipt.contractAddress, hash } });
      setNotice(`${review.method} receipt ${hash}. The next step stays locked until this contract's configuration is read back.`);
    } else if (review.id === "configure") {
      save({ configureHash: hash });
      setNotice("configureDestination was confirmed. It is not treated as done until the destination and gas limit are read back.");
    } else if (review.id === "fundCoordinator") {
      save({ coordinatorReserveHash: hash });
      setNotice("Coordinator depositTo was confirmed. A later step stays locked if the reduced balance no longer fits.");
    } else if (review.id === "fundController") {
      save({ controllerReserveHash: hash });
      setNotice("AccessController depositTo was confirmed. A later step stays locked if the reduced balance no longer fits.");
    } else if (review.id === "activate") {
      save({ activateHash: hash });
      setSubscriptionVerified(false);
      setNotice("Activation receipt succeeded. The next button reads rnk_getFilters. It does not send another transaction.");
    } else if (review.id === "purchase") {
      save({ purchaseHash: hash });
      setNotice("Origin purchase confirmed. Premium stays locked until hasAccess is read as true. No callback was sent from this page.");
    } else if (review.id === "premium") {
      save({ premiumHash: hash });
      setNotice("Premium receipt succeeded. It is verified only if the on-chain crystal balance increased by 50.");
    } else {
      throw new Error("That step cannot be saved. Nothing else was sent.");
    }
    setReview(null);
    const after = await load();
    if (review.id !== "faucet" && !after.report.deploymentReady) {
      setNotice("Balances no longer satisfy the reduced profile. Later steps stay locked.");
    }
  };

  const run = async (work: () => Promise<void>) => {
    setBusy(true);
    try {
      await work();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "The wallet did not confirm the transaction.");
    } finally {
      setBusy(false);
    }
  };

  const dropReceipt = (key: "coordinatorReserveHash" | "controllerReserveHash") => {
    const next = { ...readProgress() };
    delete next[key];
    writeProgress(next);
    setReview(null);
    setNotice("That receipt was dropped from this browser. No transaction was sent.");
    void load().catch((error: unknown) => setNotice(error instanceof Error ? error.message : "Read failed."));
  };

  const forget = () => {
    localStorage.removeItem(STORAGE_KEY);
    setReview(null);
    setFaucetReview(null);
    setNotice("Saved addresses were removed from this browser. No transaction was sent.");
    void load().catch((error: unknown) => setNotice(error instanceof Error ? error.message : "Read failed."));
  };

  const provider = async (): Promise<Eip1193> => {
    const fromWindow = windowProvider();
    if (fromWindow) return fromWindow;
    const provided = account.connector ? await account.connector.getProvider() : null;
    if (provided && typeof (provided as Eip1193).request === "function") return provided as Eip1193;
    throw new Error("MetaMask is not available in this browser. Nothing was sent.");
  };

  const requireChain = async (ethereum: Eip1193, chainId: ChainId) => {
    if (chainNumber(await ethereum.request({ method: "eth_chainId" })) === chainId) return;
    const meta = CHAIN_META[chainId];
    try {
      await ethereum.request({ method: "wallet_switchEthereumChain", params: [{ chainId: meta.hex }] });
    } catch (error) {
      const code = typeof error === "object" && error && "code" in error ? Number((error as { code: number }).code) : 0;
      if (code !== 4902) throw error;
      await ethereum.request({
        method: "wallet_addEthereumChain",
        params: [{
          chainId: meta.hex,
          chainName: meta.name,
          nativeCurrency: { name: meta.name, symbol: meta.symbol, decimals: 18 },
          rpcUrls: [meta.rpc],
          blockExplorerUrls: [meta.explorer],
        }],
      });
    }
    if (chainNumber(await ethereum.request({ method: "eth_chainId" })) !== chainId) {
      throw new Error(`MetaMask is not on ${meta.name}. Nothing was sent.`);
    }
  };

  const requireSepolia = async (ethereum: Eip1193) => {
    await requireChain(ethereum, sepolia.id);
  };

  const requireFaucetSigner = async (ethereum: Eip1193) => {
    let accounts = (await ethereum.request({ method: "eth_accounts" })) as string[];
    if (!accounts?.length) accounts = (await ethereum.request({ method: "eth_requestAccounts" })) as string[];
    const selected = accounts?.[0];
    if (!selected || !isAddressEqual(selected as Address, SIGNER)) {
      throw new Error("The connected wallet is not the funded signer. Nothing was sent.");
    }
  };

  const simulateFaucet = async () => {
    const code = await clients.sepolia.getBytecode({ address: FAUCET });
    const bytes = code && code !== "0x" ? (code.length - 2) / 2 : 0;
    if (bytes !== 776) throw new Error("Faucet bytecode is not the verified 776-byte contract. Nothing was sent.");
    const balanceWei = await clients.sepolia.getBalance({ address: SIGNER });
    if (balanceWei < REDUCED.faucetWei) throw new Error("Ethereum Sepolia balance is below 0.02 ETH. Nothing was sent.");
    await clients.sepolia.simulateContract({
      address: FAUCET,
      abi: faucetAbi,
      functionName: "request",
      args: [SIGNER],
      value: REDUCED.faucetWei,
      account: SIGNER,
    });
    const gas = await clients.sepolia.estimateContractGas({
      address: FAUCET,
      abi: faucetAbi,
      functionName: "request",
      args: [SIGNER],
      value: REDUCED.faucetWei,
      account: SIGNER,
    });
    const gasPrice = await clients.sepolia.getGasPrice();
    return { gas, gasPrice, balanceWei };
  };

  const prepareConvert = async () => {
    if (report?.deploymentReady) throw new Error("Lasna is already funded for this profile. Another 0.02 ETH was not sent.");
    const ethereum = await provider();
    await requireSepolia(ethereum);
    await requireFaucetSigner(ethereum);
    const quote = await simulateFaucet();
    setFaucetReview(quote);
    setNotice("Ethereum Sepolia accepted the simulation. Approve it in MetaMask. Nothing has been sent, and deployment stays locked.");
    convertCard.current?.scrollIntoView({ block: "nearest" });
  };

  const approveConvert = async () => {
    if (!faucetReview) throw new Error("Review the conversion first. Nothing was sent.");
    if (report?.deploymentReady) throw new Error("Lasna is already funded for this profile. Another 0.02 ETH was not sent.");
    const ethereum = await provider();
    await requireSepolia(ethereum);
    await requireFaucetSigner(ethereum);
    const quote = await simulateFaucet();
    setFaucetReview(quote);
    const walletClient = createWalletClient({ account: SIGNER, chain: sepolia, transport: custom(ethereum) });
    const hash = await walletClient.writeContract({
      address: FAUCET,
      abi: faucetAbi,
      functionName: "request",
      args: [SIGNER],
      value: REDUCED.faucetWei,
      account: SIGNER,
      chain: sepolia,
      gas: quote.gas,
    });
    save({ faucetHash: hash });
    setFaucetReview(null);
    setLasnaLive(null);
    setNotice("Sepolia accepted the faucet payment. Watching the Lasna balance. This hash is not an lREACT credit, and deployment stays locked.");
  };

  const checkAccess = async () => {
    const next = await load();
    if (!next.flags.purchased) throw new Error("The origin membership is not active. Destination access was not assumed.");
    if (!next.flags.destinationAccess) throw new Error("Destination access is not active. No callback was recorded, and premium was not sent.");
    setNotice("hasAccess is true. Review premium generation before MetaMask can approve it.");
  };

  const stepDisabled = (id: StepId) => {
    if (busy || review?.id === id) return true;
    if (id === "faucet") return busy || review?.id === id || !report?.faucetSupported || faucetBytes !== 776;
    if (deployLocked) return true;
    if (id === "registry") return flags.registry;
    if (id === "coordinator") return !flags.registry || flags.coordinator;
    if (id === "controller") return !flags.coordinator || flags.controller;
    if (id === "arcade") return !flags.controller || flags.arcade;
    if (id === "configure") return !flags.arcade || !flags.controller || flags.destination;
    if (id === "fundCoordinator") return !flags.destination || flags.coordinatorReserve;
    if (id === "fundController") return !flags.destination || flags.controllerReserve;
    if (id === "activate") return !flags.controllerReserve || !flags.coordinatorReserve || flags.activated;
    if (id === "purchase") return !flags.activated || !subscriptionVerified || flags.purchased;
    if (id === "premium") return !flags.destinationAccess || flags.premium;
    return true;
  };

  const step = nextOperation(flags, subscriptionVerified);
  const readOnly = step === "verifySubscription" || step === "watchAccess";

  return (
    <main className="mx-auto min-w-0 max-w-3xl overflow-x-clip px-4 py-10 text-porcelain" data-testid="ops-console">
      <p className="text-sm text-secondary">Temporary developer console. Not part of public RelayPass. No transaction is sent until you approve it in the wallet.</p>
      <h1 className="mt-3 font-display text-4xl tracking-tight">Phase 3B signer</h1>
      <p className="mt-3 break-all text-sm text-secondary">Funded signer {SIGNER}. A different connected account cannot sign. Public checkout stays off.</p>
      <p className="mt-4 text-sm break-all" data-testid="ops-balances">{balances}</p>
      <div ref={convertCard} className="mt-4 rounded-lg border border-mint/40 p-4" data-testid="ops-convert-card">
        {report == null ? (
          <button type="button" className="flex min-h-12 w-full items-center justify-center rounded-md bg-mint px-3 text-base font-medium text-obsidian disabled:opacity-40" disabled>Reading balances</button>
        ) : report.deploymentReady ? (
          <button
            type="button"
            data-testid="ops-next"
            className="flex min-h-12 w-full items-center justify-center rounded-md bg-mint px-3 py-2 text-center text-base font-medium leading-tight text-obsidian disabled:opacity-40"
            disabled={busy || flags.problems.length > 0 || (!readOnly && Boolean(account.address && !signerMatches)) || !step}
            onClick={() => {
              const current = nextOperation(flags, subscriptionVerified);
              if (!current) return;
              if (current === "verifySubscription") {
                void run(async () => {
                  await confirmSubscription(readProgress());
                  setNotice("Lasna lists this coordinator as an active subscriber. Nothing was sent.");
                });
                return;
              }
              if (current === "watchAccess") {
                void run(checkAccess);
                return;
              }
              void run(review?.id === current ? sign : () => prepare(current));
            }}
          >
            {actionLabel(step, review?.id, flags.problems.length > 0, flags.premium)}
          </button>
        ) : (
          <button
            type="button"
            data-testid="ops-convert"
            className="flex h-12 w-full items-center justify-center rounded-md bg-mint px-4 text-base font-medium text-obsidian disabled:opacity-40"
            disabled={busy || Boolean(report && report.sepolia.availableWei < REDUCED.faucetWei) || Boolean(account.address && !signerMatches)}
            onClick={() => void run(faucetReview ? approveConvert : prepareConvert)}
          >
            {faucetReview ? "Approve in MetaMask" : "Convert 0.02 ETH to lREACT"}
          </button>
        )}
        <p className="mt-3 text-sm text-secondary" data-testid="ops-lifecycle">{lifecycleSentence(flags, subscriptionVerified)}</p>
        {account.address && !signerMatches ? <p className="mt-2 text-sm text-pink break-all">Connected wallet is not the funded signer. {account.address}</p> : null}
        {!report?.deploymentReady && report && report.sepolia.availableWei < REDUCED.faucetWei ? <p className="mt-2 text-sm text-pink">Ethereum Sepolia is below 0.02 ETH.</p> : null}
        {faucetReview && !report?.deploymentReady ? (
          <dl className="mt-4 grid gap-2 text-sm" data-testid="ops-convert-review">
            <Row label="Chain" value={`Ethereum Sepolia · ${sepolia.id}`} />
            <Row label="To" value={FAUCET} />
            <Row label="Method" value="request(address)" />
            <Row label="Arguments" value={SIGNER} />
            <Row label="Value" value="0.02 ETH" />
            <Row label="Estimated gas" value={`${faucetReview.gas.toString()} · about ${formatWei(faucetReview.gas * faucetReview.gasPrice)} ETH`} />
            <Row label="Sepolia balance" value={`${formatWei(faucetReview.balanceWei)} ETH`} />
          </dl>
        ) : null}
        {review && report?.deploymentReady ? (
          <>
          <dl className="mt-4 grid gap-2 text-sm" data-testid="ops-review">
            <Row label="Chain" value={`${review.chainLabel} · ${review.chainId}`} />
            <Row label="To" value={review.to} />
            <Row label="Method" value={review.method} />
            <Row label="Arguments" value={review.args} />
            <Row label="Value" value={`${formatWei(review.valueWei)} ${review.chainId === 5318007 ? "lREACT" : "ETH"}`} />
            <Row label="Estimated gas" value={`${review.gas.toString()} · about ${formatWei(review.gas * review.gasPrice)} ${review.chainId === 5318007 ? "lREACT" : "ETH"}`} />
            <Row label="Signer balance" value={`${formatWei(review.balanceWei)} ${review.chainId === 5318007 ? "lREACT" : "ETH"}`} />
          </dl>
          <details className="mt-3">
            <summary className="cursor-pointer text-sm text-secondary">Technical details</summary>
            <p className="mt-2 max-h-40 overflow-auto break-all font-mono text-xs">{review.calldata}</p>
          </details>
          </>
        ) : null}
        {progress.faucetHash ? <p className="mt-4 break-all font-mono text-xs" data-testid="ops-faucet-hash">Faucet transaction {progress.faucetHash}</p> : null}
        <p className="mt-3 text-sm break-all" data-testid="ops-lasna-watch">
          {lasnaLive === null && !report ? "Lasna balance is still being read." : `Observed Lasna ${formatWei(lasnaLive ?? report?.lasna.availableWei ?? 0n)} lREACT.`}
          {report?.deploymentReady ? " This is enough for the reduced one-lifecycle reserve. Deployment is not automatic." : progress.faucetHash ? " The Sepolia hash is not this balance." : ""}
        </p>
        {notice ? <p className="mt-3 text-sm text-pink break-words" role="status">{notice}</p> : null}
      </div>
      <p className="mt-4 text-sm text-secondary">Conservative gate: {conservative}. Reduced deployment: {report ? (report.deploymentReady ? "ready to review" : "not ready") : "unread"}.</p>
      <p className="mt-2 text-sm text-secondary">Callback gas limit {REDUCED.callbackGasLimit.toString()}. One full callback {report ? `${formatWei(report.callbackFeeWei)} ETH` : "unread"}. One capped reactive execution {report ? `${formatWei(report.reactiveFeeWei)} lREACT` : "unread"}. Faucet code {faucetBytes === null ? "unread" : `${faucetBytes} bytes`}.</p>
      <p className="mt-2 text-sm text-secondary">{report?.projectionNote}</p>
      {report && !report.deploymentReady ? (
        <ul className="mt-3 list-disc pl-5 text-sm text-secondary">
          {report.reasons.map((reason) => <li key={reason}>{reason}</li>)}
        </ul>
      ) : null}
      {flags.problems.length > 0 ? (
        <ul className="mt-3 list-disc pl-5 text-sm text-pink">
          {flags.problems.map((reason) => <li key={reason}>{reason}</li>)}
        </ul>
      ) : null}
      <div className="mt-4 flex flex-wrap gap-3">
        {!account.address ? connectors.map((connector) => (
          <button key={connector.uid} type="button" className="h-11 rounded-md bg-porcelain px-4 text-sm font-medium text-obsidian disabled:opacity-40" disabled={!walletReady || isPending} onClick={() => connect({ connector })}>
            {walletReady ? `Connect ${connector.name}` : "Connect wallet"}
          </button>
        )) : <p className="break-all text-sm">{signerMatches ? "Funded signer connected." : `Connected wallet is not the funded signer. ${account.address}`}</p>}
        <button type="button" className="h-11 rounded-md border border-line px-4 text-sm" onClick={() => void load().then(() => setReview(null)).catch((error: unknown) => setNotice(error instanceof Error ? error.message : "Read failed."))}>Read balances again</button>
        <button type="button" className="h-11 rounded-md border border-line px-4 text-sm" onClick={forget}>Forget saved addresses</button>
        {progress.coordinatorReserveHash && !flags.coordinatorReserve ? <button type="button" className="h-11 rounded-md border border-line px-4 text-sm" onClick={() => dropReceipt("coordinatorReserveHash")}>Drop coordinator receipt</button> : null}
        {progress.controllerReserveHash && !flags.controllerReserve ? <button type="button" className="h-11 rounded-md border border-line px-4 text-sm" onClick={() => dropReceipt("controllerReserveHash")}>Drop controller receipt</button> : null}
      </div>
      <section className="mt-8 rounded-lg border border-line p-4">
        <h2 className="font-display text-2xl">1. Funding already observed</h2>
        <p className="mt-2 text-sm text-secondary break-all">Another 0.02 ETH faucet payment is not offered. Lasna was read from its own RPC. The Sepolia faucet is {FAUCET}.</p>
      </section>

      <section className="mt-4 rounded-lg border border-line p-4">
        <h2 className="font-display text-2xl">2. Deploy and fund</h2>
        <label className="mt-3 flex items-start gap-3 text-sm">
          <input className="mt-1 size-4" type="checkbox" checked={authorize} onChange={(event) => setAuthorize(event.target.checked)} />
          <span>Deployment is authorized for this reduced sequence. This checkbox does not approve a transaction and is not required. MetaMask is the approval.</span>
        </label>
        <div className="mt-4">
          <Step title="Deploy MembershipRegistry on Base Sepolia" detail={`constructor(${SIGNER}, ${SIGNER}, 0.001 ETH, 2592000)`} done={flags.registry ? progress.registry?.address : undefined} disabled={stepDisabled("registry")} onReview={() => void run(() => prepare("registry"))} />
          <Step title="Deploy EtherPassCoordinator on Reactive Lasna" detail="constructor(registry, signer) on chain 5318007" done={flags.coordinator ? progress.coordinator?.address : undefined} disabled={stepDisabled("coordinator")} onReview={() => void run(() => prepare("coordinator"))} />
          <Step title="Deploy AccessController on Ethereum Sepolia" detail={`constructor(official proxy, coordinator, 84532, registry, 1, premium permission)`} done={flags.controller ? progress.controller?.address : undefined} disabled={stepDisabled("controller")} onReview={() => void run(() => prepare("controller"))} />
          <Step title="Deploy EtherArcade on Ethereum Sepolia" detail="constructor(controller, 1)" done={flags.arcade ? progress.arcade?.address : undefined} disabled={stepDisabled("arcade")} onReview={() => void run(() => prepare("arcade"))} />
          <Step title="Configure destination, callback gas 1000000" detail="configureDestination(controller, 1000000)" done={flags.destination ? progress.configureHash || "read from the coordinator" : undefined} disabled={stepDisabled("configure")} onReview={() => void run(() => prepare("configure"))} />
          <Step title="depositTo 1 lREACT for the coordinator" detail={`depositTo on ${SYSTEM}`} done={flags.coordinatorReserve ? progress.coordinatorReserveHash : undefined} disabled={stepDisabled("fundCoordinator")} onReview={() => void run(() => prepare("fundCoordinator"))} />
          <Step title="depositTo 0.015 ETH for the controller" detail={`depositTo on ${PROXY}`} done={flags.controllerReserve ? progress.controllerReserveHash : undefined} disabled={stepDisabled("fundController")} onReview={() => void run(() => prepare("fundController"))} />
          <Step title="Activate subscription" detail="activateSubscription() on the coordinator. This records intent only." done={flags.activated ? progress.activateHash || "read from the coordinator" : undefined} disabled={stepDisabled("activate")} onReview={() => void run(() => prepare("activate"))} />
          <Step title="Purchase Founders" detail="purchasePass(1) for 0.001 ETH after the Lasna filter is active" done={flags.purchased ? progress.purchaseHash || "origin membership is active" : undefined} disabled={stepDisabled("purchase")} onReview={() => void run(() => prepare("purchase"))} />
          <Step title="Generate premium crystals" detail="generatePremium() only after hasAccess is true" done={flags.premium ? progress.premiumHash : undefined} disabled={stepDisabled("premium")} onReview={() => void run(() => prepare("premium"))} />
        </div>
        <div className="mt-4 rounded-md border border-line p-3 text-sm text-secondary">
          <p>Verify Active Subscription reads rnk_getFilters. subscriptionIntended is not that proof. Check Destination Access reads hasAccess. Neither button sends a transaction.</p>
          <p className="mt-2">Premium stays locked while hasAccess is {flags.destinationAccess ? "true" : "false"}. A purchase receipt is not destination access. No callback is sent manually.</p>
        </div>
      </section>

      {review && !report?.deploymentReady ? (
        <section className="mt-4 rounded-lg border border-mint/50 p-4" data-testid="ops-review">
          <h2 className="font-display text-2xl">Review before signing</h2>
          <dl className="mt-3 grid gap-2 text-sm">
            <Row label="Chain" value={`${review.chainLabel} · ${review.chainId}`} />
            <Row label="To" value={review.to} />
            <Row label="Method" value={review.method} />
            <Row label="Arguments" value={review.args} />
            <Row label="Value" value={`${formatWei(review.valueWei)} ${review.chainId === 5318007 ? "lREACT" : "ETH"}`} />
            <Row label="Estimated gas" value={`${review.gas.toString()} · about ${formatWei(review.gas * review.gasPrice)} at the current gas price`} />
            <Row label="Signer balance" value={`${formatWei(review.balanceWei)} ${review.chainId === 5318007 ? "lREACT" : "ETH"}`} />
          </dl>
          <p className="mt-3 text-sm text-secondary">If the wallet, chain, balance, gas, or calldata changes, signing stops and this review is discarded.</p>
          <button type="button" data-testid="ops-sign" className="mt-4 h-11 w-full rounded-md bg-mint px-4 text-sm font-medium text-obsidian disabled:opacity-40 sm:w-auto" disabled={busy || !signerMatches || (review.id !== "faucet" && !authorize)} onClick={() => void run(sign)}>
            Sign reviewed transaction
          </button>
        </section>
      ) : null}
    </main>
  );
}

function reviewFrom(
  id: StepId,
  chainId: ChainId,
  chainLabel: string,
  to: string,
  method: string,
  args: string,
  valueWei: bigint,
  gas: bigint,
  gasPrice: bigint,
  balanceWei: bigint,
  calldata: Hex,
  inputs: ReducedInputs,
): Review {
  return {
    id,
    chainId,
    chainLabel,
    to,
    method,
    args,
    valueWei,
    gas,
    gasPrice,
    balanceWei,
    calldata,
    snap: [inputs.baseWei, inputs.sepoliaWei, inputs.lasnaWei, inputs.baseGasPrice, inputs.sepoliaGasPrice, inputs.lasnaGasPrice, gas].join(":"),
  };
}

function assertOrder(id: StepId, flags: Flags) {
  if (id === "coordinator" && !flags.registry) throw new Error("Registry is not verified. The coordinator was not prepared.");
  if (id === "controller" && !flags.coordinator) throw new Error("Coordinator is not verified. The controller was not prepared.");
  if (id === "arcade" && !flags.controller) throw new Error("AccessController is not verified. The arcade was not prepared.");
  if (id === "configure" && (!flags.arcade || !flags.controller)) throw new Error("Arcade and controller must be verified before configuration.");
  if ((id === "fundCoordinator" || id === "fundController") && !flags.destination) throw new Error("Destination is not verified. The reserve was not prepared.");
  if (id === "activate" && (!flags.destination || !flags.coordinatorReserve || !flags.controllerReserve)) throw new Error("Both reserves must be verified before activation.");
  if (id === "purchase" && !flags.activated) throw new Error("Subscription intent is not recorded. The purchase was not prepared.");
  if (id === "premium" && !flags.destinationAccess) throw new Error("Destination access is not true. Premium was not prepared.");
}

async function sendReviewed(walletClient: WalletClient, review: Review, progress: Progress, gas: bigint): Promise<Hash> {
  const account = SIGNER;
  if (review.id === "faucet") {
    return walletClient.writeContract({ address: FAUCET, abi: faucetAbi, functionName: "request", args: [SIGNER], value: REDUCED.faucetWei, account, chain: sepolia, gas });
  }
  if (review.id === "registry") {
    return walletClient.deployContract({ abi: registryAbi as Abi, bytecode: creationBytecode.registry as Hex, args: [SIGNER, SIGNER, PRICE, DURATION], account, chain: baseSepolia, gas });
  }
  if (review.id === "coordinator") {
    return walletClient.deployContract({ abi: coordinatorAbi as Abi, bytecode: creationBytecode.coordinator as Hex, args: [progress.registry!.address, SIGNER], account, chain: reactiveLasna, gas });
  }
  if (review.id === "controller") {
    return walletClient.deployContract({ abi: controllerAbi as Abi, bytecode: creationBytecode.controller as Hex, args: [PROXY, progress.coordinator!.address, 84532n, progress.registry!.address, 1n, PERMISSION], account, chain: sepolia, gas });
  }
  if (review.id === "arcade") {
    return walletClient.deployContract({ abi: arcadeAbi as Abi, bytecode: creationBytecode.arcade as Hex, args: [progress.controller!.address, 1n], account, chain: sepolia, gas });
  }
  if (review.id === "configure") {
    return walletClient.writeContract({ address: progress.coordinator!.address, abi: coordinatorAbi as Abi, functionName: "configureDestination", args: [progress.controller!.address, CALLBACK_GAS], account, chain: reactiveLasna, gas });
  }
  if (review.id === "fundCoordinator") {
    return walletClient.writeContract({ address: SYSTEM, abi: depositAbi, functionName: "depositTo", args: [progress.coordinator!.address], value: REDUCED.coordinatorReserveWei, account, chain: reactiveLasna, gas });
  }
  if (review.id === "fundController") {
    return walletClient.writeContract({ address: PROXY, abi: depositAbi, functionName: "depositTo", args: [progress.controller!.address], value: REDUCED.controllerReserveWei, account, chain: sepolia, gas });
  }
  if (review.id === "activate") {
    return walletClient.writeContract({ address: progress.coordinator!.address, abi: coordinatorAbi as Abi, functionName: "activateSubscription", account, chain: reactiveLasna, gas });
  }
  if (review.id === "purchase") {
    return walletClient.writeContract({ address: progress.registry!.address, abi: registryAbi as Abi, functionName: "purchasePass", args: [1n], value: PRICE, account, chain: baseSepolia, gas });
  }
  if (review.id === "premium") {
    return walletClient.writeContract({ address: progress.arcade!.address, abi: arcadeAbi as Abi, functionName: "generatePremium", account, chain: sepolia, gas });
  }
  throw new Error("That step is not a transaction.");
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid gap-1 border-t border-line py-2 sm:grid-cols-[9rem_1fr]">
      <dt className="text-secondary">{label}</dt>
      <dd className="break-all font-mono text-xs">{value}</dd>
    </div>
  );
}

function Step({ title, detail, done, disabled, onReview }: { title: string; detail: string; done?: string; disabled: boolean; onReview: () => void }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line py-3">
      <div className="min-w-0 flex-1">
        <p className="text-sm">{title}</p>
        <p className="text-xs text-secondary break-all">{detail}</p>
        <p className="font-mono text-xs text-secondary break-all">{done || "Not verified."}</p>
      </div>
      <button type="button" className="h-11 rounded-md border border-line px-3 text-sm disabled:opacity-40" disabled={disabled} onClick={onReview}>Review</button>
    </div>
  );
}
