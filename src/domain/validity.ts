/** Origin `expiresAt` on the wire is Unix seconds. Normalized memberships store milliseconds. */

export type OriginStanding = "none" | "active" | "expired" | "revoked";

export function originStanding(
  membership: { active: boolean; expiresAtMs: number } | null,
  nowMs: number,
): OriginStanding {
  if (!membership) return "none";
  if (!membership.active) return "revoked";
  if (membership.expiresAtMs <= nowMs) return "expired";
  return "active";
}

/** `expiresAtMs` is already milliseconds. Do not multiply by 1000 again. */
export function formatExpiryIso(expiresAtMs: number): string {
  return new Date(expiresAtMs).toISOString();
}
