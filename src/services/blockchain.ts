import { publicDeployment, assessReadiness } from "../config/deployment.ts";
import { BASE_SEPOLIA_ID, ETH_SEPOLIA_ID, LASNA_ID, type Address } from "../domain/config.ts";

/**
 * Public deployment snapshot. Null addresses mean live writes stay unavailable.
 * Do not invent addresses. A local Anvil simulation is not this configuration.
 */
export const contractConfig = {
  schema: publicDeployment.status,
  membershipOrigin: {
    chainId: BASE_SEPOLIA_ID,
    address: publicDeployment.registry.address as Address | null,
  },
  reactiveCoordinator: {
    chainId: LASNA_ID,
    address: publicDeployment.coordinator.address as Address | null,
  },
  destinationEntitlement: {
    chainId: ETH_SEPOLIA_ID,
    address: publicDeployment.controller.address as Address | null,
  },
  arcade: {
    chainId: ETH_SEPOLIA_ID,
    address: publicDeployment.arcade.address as Address | null,
  },
  readiness: assessReadiness(publicDeployment),
};

export function contractsConfigured(): boolean {
  return contractConfig.readiness.writesEnabled;
}

export interface LiveFailure {
  ok: false;
  code: "NOT_CONFIGURED";
  message: string;
}

const NOT_CONFIGURED: LiveFailure = {
  ok: false,
  code: "NOT_CONFIGURED",
  message:
    "Live writes are not authorized. Purchases, renewals, and revocations stay off.",
};

export async function livePurchase(): Promise<LiveFailure> {
  return NOT_CONFIGURED;
}

export async function liveRenew(): Promise<LiveFailure> {
  return NOT_CONFIGURED;
}

export async function liveRevoke(): Promise<LiveFailure> {
  return NOT_CONFIGURED;
}

export async function liveHasAccess(): Promise<LiveFailure> {
  return NOT_CONFIGURED;
}

export async function liveGeneratePremium(): Promise<LiveFailure> {
  return NOT_CONFIGURED;
}
