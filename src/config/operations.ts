export const PUBLIC_OPERATION_ACTIVATION = {
  purchase: false,
  renew: false,
  revoke: false,
  resync: false,
  withdraw: true,
  standard: true,
  premium: true,
  price: true,
  sale: true,
} as const;

export type PublicOperation = keyof typeof PUBLIC_OPERATION_ACTIVATION;

export function publicOperationEnabled(action: PublicOperation): boolean {
  return PUBLIC_OPERATION_ACTIVATION[action];
}

export const OPERATION_POLICY = [
  {
    action: "purchase",
    chain: "Base Sepolia",
    enabled: false,
    reserve: "callback",
    note: "Pays the registry and needs one callback. One conservative callback is reserved for recovery, so this broadcast stays off. Review does not submit.",
  },
  {
    action: "renew",
    chain: "Base Sepolia",
    enabled: false,
    reserve: "callback",
    note: "Extends an unrevoked membership and needs another callback. Broadcast stays off. Sale state does not block renewal.",
  },
  {
    action: "revoke",
    chain: "Base Sepolia",
    enabled: false,
    reserve: "callback",
    note: "Issuer only. Clears origin validity and needs a callback. Not submitted from this release.",
  },
  {
    action: "resync",
    chain: "Base Sepolia",
    enabled: false,
    reserve: "callback",
    note: "Member or issuer. Re-emits the same version, so it only helps when destination version is older. One-hour cooldown. Broadcast stays off.",
  },
  {
    action: "withdraw",
    chain: "Base Sepolia",
    enabled: true,
    reserve: "none",
    note: "Pays accrued proceeds to the issuer. The contract rejects every other caller. No callback.",
  },
  {
    action: "standard",
    chain: "Ethereum Sepolia",
    enabled: true,
    reserve: "none",
    note: "EtherArcade credits 10 crystals. The contract does not check a membership. No callback.",
  },
  {
    action: "premium",
    chain: "Ethereum Sepolia",
    enabled: true,
    reserve: "none",
    note: "EtherArcade credits 50 crystals only when AccessController.hasAccess is true. No callback.",
  },
  {
    action: "price",
    chain: "Base Sepolia",
    enabled: true,
    reserve: "none",
    note: "Issuer only. Changes the next purchase or renewal price. It does not emit MembershipUpdated.",
  },
  {
    action: "sale",
    chain: "Base Sepolia",
    enabled: true,
    reserve: "none",
    note: "Issuer only. Opens or pauses new purchases. Renewal of an existing membership does not check this flag.",
  },
] as const;
