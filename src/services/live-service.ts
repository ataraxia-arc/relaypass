import { createPublicClient, http, type Abi, type Address, type PublicClient, type WalletClient } from "viem";
import { baseSepolia, sepolia } from "wagmi/chains";
import registryAbi from "../contracts/abis/MembershipRegistry.json" with { type: "json" };
import controllerAbi from "../contracts/abis/AccessController.json" with { type: "json" };
import arcadeAbi from "../contracts/abis/EtherArcade.json" with { type: "json" };
import coordinatorAbi from "../contracts/abis/EtherPassCoordinator.json" with { type: "json" };
import { reactiveLasna } from "../config/wagmi.ts";
import {
  CANONICAL,
  requiredChain,
  type DeploymentSnapshot,
} from "../config/deployment.ts";
import { publicOperationEnabled, type PublicOperation } from "../config/operations.ts";
import { FOUNDERS_ID } from "../domain/config.ts";
import { normalizeEntitlement, normalizeMembership, permissionMatches } from "../domain/normalization.ts";
import type { Entitlement, Membership } from "../domain/engine.ts";
import type { EtherPassService, OperationResult } from "./etherpass.interface.ts";
import { translateChainError } from "../blockchain/errors.ts";
import { settleReceipt } from "../blockchain/replacement.ts";
import { saveOperation, loadOperations, type OperationStorage } from "../blockchain/transactions.ts";

const registry = registryAbi as Abi;
const controller = controllerAbi as Abi;
const arcade = arcadeAbi as Abi;
const coordinator = coordinatorAbi as Abi;

export class ChainReadError extends Error {
  readonly code = "UNAVAILABLE" as const;
  constructor(message: string) {
    super(message);
    this.name = "ChainReadError";
  }
}

export interface LivePorts {
  deployment: DeploymentSnapshot;
  account: Address | null;
  walletChainId: number | null;
  origin: PublicClient;
  destination: PublicClient;
  wallet?: WalletClient;
  /** Local Anvil only. Public testnet writes stay off unless the snapshot itself is authorized. */
  localAnvil?: boolean;
  /** Called immediately before simulation and again before submission. */
  confirmAccount?: () => Address | null;
  storage?: OperationStorage;
  deploymentId?: string;
}

export function publicClients() {
  return {
    origin: createPublicClient({ chain: baseSepolia, transport: http("https://sepolia.base.org", { timeout: 8_000 }) }),
    destination: createPublicClient({
      chain: sepolia,
      transport: http("https://ethereum-sepolia-rpc.publicnode.com", { timeout: 8_000 }),
    }),
    lasna: createPublicClient({ chain: reactiveLasna, transport: http("https://lasna-rpc.rnk.dev/", { timeout: 8_000 }) }),
  };
}

function locked(message: string): OperationResult {
  return { ok: false, code: "NOT_CONFIGURED", message };
}

function writesEnabled(ports: LivePorts, action: PublicOperation): boolean {
  if (ports.localAnvil) {
    return ports.deployment.environment === "local-anvil" && Boolean(ports.deployment.registry.address);
  }
  return publicOperationEnabled(action);
}

function sameKindPending(ports: LivePorts, action: PublicOperation): boolean {
  if (!ports.storage || !ports.account) return false;
  const deploymentId = ports.deploymentId ?? ports.deployment.environment;
  return loadOperations(ports.storage, ports.account, deploymentId).some(
    (item) => item.kind === action && (item.phase === "pending-confirmation" || item.phase === "confirmation-delayed" || item.phase === "result-unknown"),
  );
}

async function readOrThrow<T>(work: () => Promise<T>): Promise<T> {
  try {
    return await work();
  } catch (error) {
    if (error instanceof ChainReadError) throw error;
    throw new ChainReadError(translateChainError(error).message);
  }
}

export function createLiveService(ports: LivePorts): EtherPassService {
  const registryAddress = ports.deployment.registry.address;
  const controllerAddress = ports.deployment.controller.address;
  const arcadeAddress = ports.deployment.arcade.address;

  return {
    mode: "live",
    async listProducts() {
      const product = await this.getProduct(FOUNDERS_ID);
      return product ? [product] : [];
    },
    async getProduct(passId) {
      if (passId !== FOUNDERS_ID || !registryAddress) return null;
      const config = await readOrThrow(() =>
        ports.origin.readContract({
          address: registryAddress,
          abi: registry,
          functionName: "getPass",
          args: [CANONICAL.foundersPassId],
        }),
      );
      const pass = config as {
        issuer: Address;
        priceWei: bigint;
        duration: bigint;
        permissionId: `0x${string}`;
        exists: boolean;
        saleEnabled: boolean;
      };
      if (!pass.exists || !permissionMatches(pass.permissionId)) return null;
      return {
        id: FOUNDERS_ID,
        issuer: pass.issuer,
        name: "RelayPass Founders",
        description: "Origin membership on Base Sepolia.",
        category: "Applications" as const,
        priceWei: pass.priceWei,
        durationSeconds: Number(pass.duration),
        originChainId: ports.deployment.registry.chainId,
        permissions: [],
        published: pass.saleEnabled,
        appearance: "spectral" as const,
        source: "seed" as const,
      };
    },
    async getMemberships(member) {
      const membership = await this.getMembership(member, FOUNDERS_ID);
      return membership ? [membership] : [];
    },
    async getMembership(member, passId): Promise<Membership | null> {
      if (!registryAddress) throw new ChainReadError("Membership registry is not deployed.");
      if (passId !== FOUNDERS_ID) return null;
      const raw = await readOrThrow(() =>
        ports.origin.readContract({
          address: registryAddress,
          abi: registry,
          functionName: "getMembership",
          args: [member, CANONICAL.foundersPassId],
        }),
      );
      const pass = await readOrThrow(() =>
        ports.origin.readContract({
          address: registryAddress,
          abi: registry,
          functionName: "getPass",
          args: [CANONICAL.foundersPassId],
        }),
      );
      const issuer = (pass as { issuer: Address }).issuer;
      return normalizeMembership(member, issuer, passId, raw as {
        purchasedAt: bigint;
        expiresAt: bigint;
        version: bigint;
        active: boolean;
      });
    },
    async getEntitlements(member, passId): Promise<Entitlement[]> {
      if (!controllerAddress) throw new ChainReadError("Access controller is not deployed.");
      const raw = await readOrThrow(() =>
        ports.destination.readContract({
          address: controllerAddress,
          abi: controller,
          functionName: "getEntitlement",
          args: [member, CANONICAL.foundersPassId, CANONICAL.permissionId],
        }),
      );
      const access = await readOrThrow(() =>
        ports.destination.readContract({
          address: controllerAddress,
          abi: controller,
          functionName: "hasAccess",
          args: [member, CANONICAL.foundersPassId, CANONICAL.permissionId],
        }),
      );
      const entitlement = normalizeEntitlement(
        member,
        ports.deployment.registry.address ?? member,
        passId,
        raw as { expiresAt: bigint; version: bigint; active: boolean },
        Boolean(access),
      );
      return entitlement ? [entitlement] : [];
    },
    async hasAccess(member, passId) {
      if (passId !== FOUNDERS_ID || !controllerAddress) return false;
      try {
        const access = await ports.destination.readContract({
          address: controllerAddress,
          abi: controller,
          functionName: "hasAccess",
          args: [member, CANONICAL.foundersPassId, CANONICAL.permissionId],
        });
        return Boolean(access);
      } catch {
        throw new ChainReadError("Destination access could not be read.");
      }
    },
    async purchasePass(member, passId) {
      return send(ports, "purchase", member, passId, registryAddress, "purchasePass", [CANONICAL.foundersPassId], true);
    },
    async renewPass(member, passId) {
      return send(ports, "renew", member, passId, registryAddress, "renewPass", [CANONICAL.foundersPassId], true);
    },
    async revokePass(_actor, member, passId) {
      return send(ports, "revoke", member, passId, registryAddress, "revokePass", [member, CANONICAL.foundersPassId], false);
    },
    async resyncMembership(_actor, member, passId) {
      return send(ports, "resync", member, passId, registryAddress, "resyncMembership", [member, CANONICAL.foundersPassId], false);
    },
    async generateResources(member, mode) {
      const method = mode === "premium" ? "generatePremium" : "generateStandard";
      const action = mode === "premium" ? "premium" : "standard";
      const result = await send(ports, action, member, FOUNDERS_ID, arcadeAddress, method, [], false);
      if (!result.ok) return { ok: false as const, code: result.code, message: result.message };
      if (!arcadeAddress) return { ok: false as const, code: "NOT_CONFIGURED" as const, message: "Relay Arcade is not deployed." };
      const balance = await ports.destination.readContract({
        address: arcadeAddress,
        abi: arcade,
        functionName: "getResourceBalance",
        args: [member],
      });
      return { ok: true, data: { balance: Number(balance), operationId: result.data?.operationId } };
    },
    async history() {
      return [];
    },
  };
}

async function send(
  ports: LivePorts,
  action: "purchase" | "renew" | "revoke" | "resync" | "withdraw" | "standard" | "premium" | "price" | "sale",
  member: Address,
  _passId: string,
  contractAddress: Address | null,
  functionName: string,
  args: readonly unknown[],
  payable: boolean,
): Promise<OperationResult> {
  if (!writesEnabled(ports, action) || !contractAddress) {
    const callback = action === "purchase" || action === "renew" || action === "revoke" || action === "resync";
    return locked(
      callback
        ? "This action asks Reactive to update Ethereum. It stays off until that callback is authorized."
        : "This action is not activated.",
    );
  }
  if (sameKindPending(ports, action)) {
    return { ok: false, code: "UNAVAILABLE", message: "A transaction of this kind is already waiting for its receipt. Do not send another." };
  }
  if (!ports.account) {
    return { ok: false, code: "UNAUTHORIZED", message: "Connect the wallet that will sign this action." };
  }
  const signerIsSubject = ports.account.toLowerCase() === member.toLowerCase();
  if (action !== "revoke" && action !== "resync" && action !== "withdraw" && action !== "price" && action !== "sale" && !signerIsSubject) {
    return { ok: false, code: "UNAUTHORIZED", message: "The connected wallet is not the account for this action." };
  }
  if (!ports.localAnvil && ports.walletChainId !== requiredChain(action)) {
    return { ok: false, code: "UNAVAILABLE", message: "Switch to the network this action requires before signing." };
  }
  if (ports.localAnvil && ports.walletChainId !== 31337 && ports.walletChainId !== requiredChain(action)) {
    return { ok: false, code: "UNAVAILABLE", message: "Switch to the network this action requires before signing." };
  }
  if (!ports.wallet) {
    return { ok: false, code: "UNAVAILABLE", message: "No wallet client is available." };
  }
  if (ports.confirmAccount && ports.confirmAccount()?.toLowerCase() !== ports.account.toLowerCase()) {
    return { ok: false, code: "UNAUTHORIZED", message: "The account changed before signing. Submit the action again." };
  }
  const client = action === "standard" || action === "premium" ? ports.destination : ports.origin;
  const abi = action === "standard" || action === "premium" ? arcade : registry;
  try {
    const price = payable
      ? ((await client.readContract({
          address: contractAddress,
          abi: registry,
          functionName: "getPass",
          args: [CANONICAL.foundersPassId],
        })) as { priceWei: bigint }).priceWei
      : 0n;
    await client.simulateContract({
      address: contractAddress,
      abi,
      functionName,
      args,
      account: ports.account,
      value: price,
    });
    if (ports.confirmAccount && ports.confirmAccount()?.toLowerCase() !== ports.account.toLowerCase()) {
      return { ok: false, code: "UNAUTHORIZED", message: "The account changed before signing. Submit the action again." };
    }
    const hash = await ports.wallet.writeContract({
      address: contractAddress,
      abi,
      functionName,
      args,
      account: ports.account,
      chain: client.chain,
      value: price,
    });
    const sent = await client.getTransaction({ hash });
    if (ports.storage) {
      saveOperation(ports.storage, {
        id: hash,
        kind: action,
        chainId: Number(client.chain?.id ?? ports.walletChainId ?? 0),
        account: ports.account,
        contractAddress,
        deploymentId: ports.deploymentId ?? ports.deployment.environment,
        passId: "etherpass-founders",
        hash,
        submittedAt: Date.now(),
        phase: "pending-confirmation",
      });
    }
    const settled = await settleReceipt(client, hash, {
      from: sent.from,
      to: sent.to ?? contractAddress,
      input: sent.input,
      value: sent.value,
      nonce: sent.nonce,
    });
    if (ports.storage) {
      saveOperation(ports.storage, {
        id: hash,
        kind: action,
        chainId: Number(client.chain?.id ?? ports.walletChainId ?? 0),
        account: ports.account,
        contractAddress,
        deploymentId: ports.deploymentId ?? ports.deployment.environment,
        passId: "etherpass-founders",
        hash,
        submittedAt: Date.now(),
        phase: settled.ok ? "confirmed" : settled.phase,
      });
    }
    if (!settled.ok) {
      return { ok: false, code: settled.phase === "cancelled" ? "REJECTED" : "FAILED", message: settled.message, data: { operationId: settled.hash } };
    }
    return { ok: true, data: { operationId: settled.hash } };
  } catch (error) {
    const translated = translateChainError(error);
    return { ok: false, code: translated.code === "REJECTED" ? "REJECTED" : "FAILED", message: translated.message };
  }
}

export async function setPassPrice(ports: LivePorts, priceWei: bigint): Promise<OperationResult> {
  if (!ports.account || !ports.deployment.registry.address) {
    return { ok: false, code: "NOT_CONFIGURED", message: "Price changes are not available." };
  }
  return send(ports, "price", ports.account, "etherpass-founders", ports.deployment.registry.address, "setPrice", [CANONICAL.foundersPassId, priceWei], false);
}

export async function setPassSale(ports: LivePorts, enabled: boolean): Promise<OperationResult> {
  if (!ports.account || !ports.deployment.registry.address) {
    return { ok: false, code: "NOT_CONFIGURED", message: "Sale changes are not available." };
  }
  return send(ports, "sale", ports.account, "etherpass-founders", ports.deployment.registry.address, "setSaleEnabled", [CANONICAL.foundersPassId, enabled], false);
}

export async function previewOriginCall(
  ports: LivePorts,
  functionName: "purchasePass" | "renewPass" | "revokePass" | "resyncMembership" | "setPrice" | "setSaleEnabled",
  args: readonly unknown[],
  value: bigint,
): Promise<{ gas: bigint; feeWei: bigint; value: bigint }> {
  if (!ports.account || !ports.deployment.registry.address) {
    throw new ChainReadError("Connect a wallet before reviewing this action.");
  }
  const address = ports.deployment.registry.address;
  await ports.origin.simulateContract({ address, abi: registry, functionName, args, account: ports.account, value });
  const gas = await ports.origin.estimateContractGas({ address, abi: registry, functionName, args, account: ports.account, value });
  const gasPrice = await ports.origin.getGasPrice();
  return { gas, feeWei: gas * gasPrice, value };
}

export async function withdrawProceeds(ports: LivePorts, amount: bigint): Promise<OperationResult> {
  if (!ports.account || !ports.deployment.registry.address) {
    return { ok: false, code: "NOT_CONFIGURED", message: "Issuer withdrawal is not available." };
  }
  return send(ports, "withdraw", ports.account, "etherpass-founders", ports.deployment.registry.address, "withdraw", [amount], false);
}

export async function readProceeds(ports: LivePorts, issuer: Address): Promise<bigint> {
  if (!ports.deployment.registry.address) throw new ChainReadError("Membership registry is not deployed.");
  return ports.origin.readContract({
    address: ports.deployment.registry.address,
    abi: registry,
    functionName: "proceedsOf",
    args: [issuer],
  }) as Promise<bigint>;
}

export async function reconcilePending(ports: LivePorts): Promise<void> {
  if (!ports.storage || !ports.account) return;
  const deploymentId = ports.deploymentId ?? ports.deployment.environment;
  const pending = loadOperations(ports.storage, ports.account, deploymentId).filter(
    (item) => item.phase === "pending-confirmation" || item.phase === "confirmation-delayed" || item.phase === "result-unknown",
  );
  for (const item of pending) {
    const client = item.chainId === ports.destination.chain?.id ? ports.destination : ports.origin;
    try {
      const receipt = await client.getTransactionReceipt({ hash: item.hash });
      saveOperation(ports.storage, { ...item, phase: receipt.status === "success" ? "confirmed" : "reverted" });
    } catch {
      // A missing receipt stays unresolved. Reconciliation never submits a replacement.
    }
  }
}

export async function readCoordinator(client: PublicClient, address: Address) {
  try {
    const originChainId = await client.readContract({
      address,
      abi: coordinator,
      functionName: "originChainId",
    });
    const destinationChainId = await client.readContract({
      address,
      abi: coordinator,
      functionName: "destinationChainId",
    });
    const operational = await client.readContract({
      address,
      abi: coordinator,
      functionName: "isOperational",
    });
    return {
      originChainId: originChainId as bigint,
      destinationChainId: destinationChainId as bigint,
      operational: Boolean(operational),
    };
  } catch (error) {
    if (error instanceof ChainReadError) throw error;
    throw new ChainReadError(translateChainError(error).message);
  }
}

export async function readOriginActive(ports: LivePorts, member: Address): Promise<boolean> {
  if (!ports.deployment.registry.address) throw new ChainReadError("Membership registry is not deployed.");
  const active = await ports.origin.readContract({
    address: ports.deployment.registry.address,
    abi: registry,
    functionName: "isMembershipActive",
    args: [member, CANONICAL.foundersPassId],
  });
  return Boolean(active);
}

export async function getResourceBalance(ports: LivePorts, member: Address): Promise<bigint> {
  if (!ports.deployment.arcade.address) throw new ChainReadError("Relay Arcade is not deployed.");
  return ports.destination.readContract({
    address: ports.deployment.arcade.address,
    abi: arcade,
    functionName: "getResourceBalance",
    args: [member],
  }) as Promise<bigint>;
}

export interface PremiumPreview {
  access: boolean;
  before: bigint;
  amount: bigint;
  gas: bigint;
  gasPrice: bigint;
  feeWei: bigint;
  walletWei: bigint;
  expectedAfter: bigint;
}

/** Simulation only. Does not submit generatePremium. */
export async function previewPremium(ports: LivePorts): Promise<PremiumPreview> {
  if (!ports.account || !ports.deployment.arcade.address || !ports.deployment.controller.address) {
    throw new ChainReadError("Connect the member wallet before reviewing premium generation.");
  }
  const member = ports.account;
  const arcadeAddress = ports.deployment.arcade.address;
  const access = await ports.destination.readContract({
    address: ports.deployment.controller.address,
    abi: controller,
    functionName: "hasAccess",
    args: [member, CANONICAL.foundersPassId, CANONICAL.permissionId],
  });
  if (access !== true) throw new ChainReadError("Destination access is not active. Premium was not prepared.");
  const before = (await ports.destination.readContract({
    address: arcadeAddress,
    abi: arcade,
    functionName: "getResourceBalance",
    args: [member],
  })) as bigint;
  const amount = (await ports.destination.readContract({
    address: arcadeAddress,
    abi: arcade,
    functionName: "PREMIUM_AMOUNT",
  })) as bigint;
  await ports.destination.simulateContract({
    address: arcadeAddress,
    abi: arcade,
    functionName: "generatePremium",
    account: member,
  });
  const gas = await ports.destination.estimateContractGas({
    address: arcadeAddress,
    abi: arcade,
    functionName: "generatePremium",
    account: member,
  });
  const gasPrice = await ports.destination.getGasPrice();
  const walletWei = await ports.destination.getBalance({ address: member });
  return { access: true, before, amount, gas, gasPrice, feeWei: gas * gasPrice, walletWei, expectedAfter: before + amount };
}

/** Simulation only. Standard generation does not check a membership. */
export async function previewStandard(ports: LivePorts): Promise<PremiumPreview> {
  if (!ports.account || !ports.deployment.arcade.address) {
    throw new ChainReadError("Connect a wallet before reviewing standard generation.");
  }
  const member = ports.account;
  const arcadeAddress = ports.deployment.arcade.address;
  const before = (await ports.destination.readContract({
    address: arcadeAddress,
    abi: arcade,
    functionName: "getResourceBalance",
    args: [member],
  })) as bigint;
  const amount = (await ports.destination.readContract({
    address: arcadeAddress,
    abi: arcade,
    functionName: "STANDARD_AMOUNT",
  })) as bigint;
  await ports.destination.simulateContract({
    address: arcadeAddress,
    abi: arcade,
    functionName: "generateStandard",
    account: member,
  });
  const gas = await ports.destination.estimateContractGas({
    address: arcadeAddress,
    abi: arcade,
    functionName: "generateStandard",
    account: member,
  });
  const gasPrice = await ports.destination.getGasPrice();
  const walletWei = await ports.destination.getBalance({ address: member });
  return { access: true, before, amount, gas, gasPrice, feeWei: gas * gasPrice, walletWei, expectedAfter: before + amount };
}

export async function previewWithdraw(ports: LivePorts): Promise<{ amount: bigint; gas: bigint; feeWei: bigint }> {
  if (!ports.account || !ports.deployment.registry.address) {
    throw new ChainReadError("Connect the issuer wallet before reviewing a withdrawal.");
  }
  const amount = await readProceeds(ports, ports.account);
  if (amount === 0n) throw new ChainReadError("This wallet has no issuer proceeds.");
  await ports.origin.simulateContract({
    address: ports.deployment.registry.address,
    abi: registry,
    functionName: "withdraw",
    args: [amount],
    account: ports.account,
  });
  const gas = await ports.origin.estimateContractGas({
    address: ports.deployment.registry.address,
    abi: registry,
    functionName: "withdraw",
    args: [amount],
    account: ports.account,
  });
  const gasPrice = await ports.origin.getGasPrice();
  return { amount, gas, feeWei: gas * gasPrice };
}

