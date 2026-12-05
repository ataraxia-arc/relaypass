import type { Address } from "../domain/config.ts";
import { isAddress, type DeploymentSnapshot } from "./deployment.ts";

/**
 * Present only when a test process sets VITE_ETHERPASS_LOCAL_RPC before Vite starts.
 * Production builds do not set it. It is not a URL parameter and it is not stored
 * in the public manifest.
 */
export interface LocalRuntime {
  rpc: string;
  destinationRpc: string;
  lasnaRpc: string;
  deployment: DeploymentSnapshot;
  issuer: Address;
}

interface LocalFile {
  registry: string;
  controller: string;
  arcade: string;
  coordinator: string;
  issuer: string;
}

export function readLocalRuntime(env: Record<string, string | undefined> = import.meta.env): LocalRuntime | null {
  const rpc = env.VITE_ETHERPASS_LOCAL_RPC;
  const raw = env.VITE_ETHERPASS_LOCAL_DEPLOYMENT;
  if (!rpc || !raw) return null;
  let parsed: LocalFile;
  try {
    parsed = JSON.parse(raw) as LocalFile;
  } catch {
    return null;
  }
  if (![parsed.registry, parsed.controller, parsed.arcade, parsed.coordinator, parsed.issuer].every((item) => isAddress(item))) {
    return null;
  }
  return {
    rpc,
    destinationRpc: env.VITE_ETHERPASS_LOCAL_DESTINATION_RPC || rpc,
    lasnaRpc: env.VITE_ETHERPASS_LOCAL_LASNA_RPC || rpc,
    issuer: parsed.issuer as Address,
    deployment: {
      environment: "local-anvil",
      status: "local",
      registry: { name: "MembershipRegistry", chainId: 84532, address: parsed.registry as Address },
      coordinator: { name: "EtherPassCoordinator", chainId: 5318007, address: parsed.coordinator as Address },
      controller: { name: "AccessController", chainId: 11155111, address: parsed.controller as Address },
      arcade: { name: "EtherArcade", chainId: 11155111, address: parsed.arcade as Address },
      subscriptionStatus: "local-mock",
      lifecycleVerified: false,
      fundingVerified: false,
      writesAuthorized: false,
    },
  };
}
