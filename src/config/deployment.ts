import manifestJson from "../../deployments/manifest.json" with { type: "json" };
import {
  APPLY_MEMBERSHIP_UPDATE_SELECTOR,
  FOUNDERS_PASS_ID,
  MEMBERSHIP_UPDATED_TOPIC,
  PREMIUM_GENERATION_ID,
} from "../contracts/ids.ts";
import { BASE_SEPOLIA_ID, ETH_SEPOLIA_ID, LASNA_ID, type Address } from "../domain/config.ts";

/**
 * Phase 4B must flip this only after a verified public lifecycle.
 * A manifest full of addresses is not enough.
 */
export const LIVE_WRITES_AUTHORIZED = false;

export const SYSTEM_CONTRACT = "0x8888888888888888888888888888888888888888" as const;
export const ETHEREUM_SEPOLIA_CALLBACK_PROXY = "0xAa14d9Cd0f788Ca23d11805986C1d8bd035D23b4" as const;
export const BASE_SEPOLIA_CALLBACK_PROXY = "0x476F44b11F5C942c58f4c8E3d0300E5710743585" as const;

export type ReadinessStatus =
  | "not-deployed"
  | "configuration-incomplete"
  | "rpc-unavailable"
  | "verification-pending"
  | "subscription-unverified"
  | "funding-unverified"
  | "live-verification-incomplete"
  | "ready"
  | "degraded";

export interface ContractSlot {
  name: string;
  chainId: number;
  address: Address | null;
}

export interface DeploymentSnapshot {
  environment: string;
  status: string;
  registry: ContractSlot;
  coordinator: ContractSlot;
  controller: ContractSlot;
  arcade: ContractSlot;
  subscriptionStatus: string;
  lifecycleVerified: boolean;
  fundingVerified: boolean;
  writesAuthorized: boolean;
}

export interface ReadinessReport {
  status: ReadinessStatus;
  writesEnabled: boolean;
  reasons: string[];
}

interface ManifestContract {
  name: string;
  chainId: number;
  address: string | null;
}

interface ManifestFile {
  status: string;
  environment: string;
  contracts: ManifestContract[];
  subscription?: { status?: string };
  lifecycleVerified?: boolean;
  fundingVerified?: boolean;
}

const ZERO = "0x0000000000000000000000000000000000000000";

export function isAddress(value: string | null | undefined): value is Address {
  return typeof value === "string" && /^0x[0-9a-fA-F]{40}$/.test(value) && value.toLowerCase() !== ZERO;
}

function slot(contracts: ManifestContract[], name: string, chainId: number): ContractSlot {
  const found = contracts.find((item) => item.name === name);
  const raw = found?.address ?? null;
  return {
    name,
    chainId: found?.chainId ?? chainId,
    address: isAddress(raw) ? raw : null,
  };
}

export function snapshotFromManifest(raw: ManifestFile, writesAuthorized = LIVE_WRITES_AUTHORIZED): DeploymentSnapshot {
  return {
    environment: raw.environment,
    status: raw.status,
    registry: slot(raw.contracts, "MembershipRegistry", BASE_SEPOLIA_ID),
    coordinator: slot(raw.contracts, "EtherPassCoordinator", LASNA_ID),
    controller: slot(raw.contracts, "AccessController", ETH_SEPOLIA_ID),
    arcade: slot(raw.contracts, "EtherArcade", ETH_SEPOLIA_ID),
    subscriptionStatus: raw.subscription?.status ?? "unknown",
    lifecycleVerified: raw.lifecycleVerified === true,
    fundingVerified: raw.fundingVerified === true,
    writesAuthorized,
  };
}

export const publicDeployment = snapshotFromManifest(manifestJson as ManifestFile);

export function assessReadiness(
  snapshot: DeploymentSnapshot,
  probe?: { rpcOk?: boolean; configOk?: boolean },
): ReadinessReport {
  const reasons: string[] = [];
  const addresses = [snapshot.registry, snapshot.coordinator, snapshot.controller, snapshot.arcade];
  if (addresses.some((item) => !item.address)) {
    reasons.push("One or more contract addresses are unset. Null is not a deployment.");
    return { status: "not-deployed", writesEnabled: false, reasons };
  }
  if (probe?.rpcOk === false) {
    reasons.push("A required RPC did not return bytecode for a configured address.");
    return { status: "rpc-unavailable", writesEnabled: false, reasons };
  }
  if (probe?.configOk === false) {
    reasons.push("A public getter did not match the expected origin, destination, or arcade wiring.");
    return { status: "configuration-incomplete", writesEnabled: false, reasons };
  }
  if (snapshot.subscriptionStatus !== "verified") {
    reasons.push("Subscription readiness is not externally verified. subscriptionIntended is not that evidence.");
    return { status: "subscription-unverified", writesEnabled: false, reasons };
  }
  if (!snapshot.fundingVerified) {
    reasons.push("Callback and reactive execution funding have not been verified.");
    return { status: "funding-unverified", writesEnabled: false, reasons };
  }
  if (!snapshot.lifecycleVerified) {
    reasons.push("No verified public purchase-to-premium lifecycle is recorded.");
    return { status: "live-verification-incomplete", writesEnabled: false, reasons };
  }
  if (!snapshot.writesAuthorized) {
    reasons.push("Live writes are not explicitly authorized.");
    return { status: "live-verification-incomplete", writesEnabled: false, reasons };
  }
  return { status: "ready", writesEnabled: true, reasons: [] };
}

export const LIVE_OPERATIONS = [
  { action: "Read Founders product", network: "Base Sepolia", chainId: BASE_SEPOLIA_ID, method: "getPass" },
  { action: "Read membership", network: "Base Sepolia", chainId: BASE_SEPOLIA_ID, method: "getMembership" },
  { action: "Check origin validity", network: "Base Sepolia", chainId: BASE_SEPOLIA_ID, method: "isMembershipActive" },
  { action: "Purchase", network: "Base Sepolia", chainId: BASE_SEPOLIA_ID, method: "purchasePass" },
  { action: "Renewal", network: "Base Sepolia", chainId: BASE_SEPOLIA_ID, method: "renewPass" },
  { action: "Revocation", network: "Base Sepolia", chainId: BASE_SEPOLIA_ID, method: "revokePass" },
  { action: "Resynchronization", network: "Base Sepolia", chainId: BASE_SEPOLIA_ID, method: "resyncMembership" },
  { action: "Destination entitlement", network: "Ethereum Sepolia", chainId: ETH_SEPOLIA_ID, method: "getEntitlement" },
  { action: "Check premium access", network: "Ethereum Sepolia", chainId: ETH_SEPOLIA_ID, method: "hasAccess" },
  { action: "Standard generation", network: "Ethereum Sepolia", chainId: ETH_SEPOLIA_ID, method: "generateStandard" },
  { action: "Premium generation", network: "Ethereum Sepolia", chainId: ETH_SEPOLIA_ID, method: "generatePremium" },
  { action: "Resource balance", network: "Ethereum Sepolia", chainId: ETH_SEPOLIA_ID, method: "getResourceBalance" },
] as const;

export const CANONICAL = {
  foundersPassId: FOUNDERS_PASS_ID,
  permissionId: PREMIUM_GENERATION_ID,
  topic: MEMBERSHIP_UPDATED_TOPIC,
  selector: APPLY_MEMBERSHIP_UPDATE_SELECTOR,
};

export function requiredChain(action: "purchase" | "renew" | "revoke" | "resync" | "withdraw" | "standard" | "premium" | "price" | "sale"): number {
  if (action === "standard" || action === "premium") return ETH_SEPOLIA_ID;
  return BASE_SEPOLIA_ID;
}

export function explorerTx(chainId: number, hash: string): string | null {
  if (!/^0x[0-9a-fA-F]{64}$/.test(hash)) return null;
  if (chainId === BASE_SEPOLIA_ID) return `https://sepolia.basescan.org/tx/${hash}`;
  if (chainId === ETH_SEPOLIA_ID) return `https://sepolia.etherscan.io/tx/${hash}`;
  if (chainId === LASNA_ID) return `https://lasna.reactscan.net/tx/${hash}`;
  return null;
}

export function explorerAddress(chainId: number, address: string): string | null {
  if (!isAddress(address)) return null;
  if (chainId === BASE_SEPOLIA_ID) return `https://sepolia.basescan.org/address/${address}`;
  if (chainId === ETH_SEPOLIA_ID) return `https://sepolia.etherscan.io/address/${address}`;
  if (chainId === LASNA_ID) return `https://lasna.reactscan.net/address/${address}`;
  return null;
}
