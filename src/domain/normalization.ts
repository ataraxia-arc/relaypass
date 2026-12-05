import type { Address } from "./config.ts";
import { PREMIUM_GENERATION_ID } from "../contracts/ids.ts";
import type { Entitlement, Membership } from "./engine.ts";

export function secondsToMs(seconds: bigint): number {
  if (seconds > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new Error("Timestamp exceeds safe conversion.");
  }
  return Number(seconds) * 1000;
}

export function isEmptyMembership(version: bigint): boolean {
  return version === 0n;
}

export function isEmptyEntitlement(version: bigint): boolean {
  return version === 0n;
}

export interface RawMembership {
  purchasedAt: bigint;
  expiresAt: bigint;
  version: bigint;
  active: boolean;
}

export function normalizeMembership(
  member: Address,
  issuer: Address,
  passId: string,
  raw: RawMembership,
): Membership | null {
  if (isEmptyMembership(raw.version)) return null;
  if (raw.version > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new Error("Membership version exceeds safe conversion.");
  }
  return {
    member,
    issuer,
    passId,
    originChainId: 84532,
    purchasedAt: secondsToMs(raw.purchasedAt),
    expiresAt: secondsToMs(raw.expiresAt),
    active: raw.active,
    revoked: !raw.active,
    version: Number(raw.version),
  };
}

export function normalizeEntitlement(
  member: Address,
  issuer: Address,
  passId: string,
  raw: { expiresAt: bigint; version: bigint; active: boolean },
  destinationActive: boolean,
): Entitlement | null {
  if (isEmptyEntitlement(raw.version)) return null;
  return {
    member,
    issuer,
    passId,
    permissionId: "resource-generation",
    destinationChainId: 11155111,
    expiresAt: secondsToMs(raw.expiresAt),
    active: raw.active && destinationActive,
    version: Number(raw.version),
    syncStatus: destinationActive ? "confirmed" : raw.active ? "unknown" : "confirmed",
  };
}

export function permissionMatches(onChain: `0x${string}`): boolean {
  return onChain.toLowerCase() === PREMIUM_GENERATION_ID;
}

/** Exact wei. Never pass this through a float. */
export function exactWei(value: bigint): bigint {
  return value;
}
