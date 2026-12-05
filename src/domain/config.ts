export type Address = `0x${string}`;

export type AppMode = "demo" | "live";

export type MembershipStatus = "active" | "expired" | "revoked";

export type SyncStatus = "pending" | "confirmed" | "delayed" | "failed" | "unknown";

export type Category = "Gaming" | "Creators" | "Applications" | "Ecosystems";

export type Appearance = "spectral" | "graphite" | "mint";

export type CheckoutIntent = "ok" | "reject" | "fail";

export type SyncIntent = "normal" | "delay" | "fail";

export const SCHEMA_VERSION = 1;

export const BASE_SEPOLIA_ID = 84532;
export const LASNA_ID = 5318007;
export const ETH_SEPOLIA_ID = 11155111;

export const SYNC_DELAY_MS = 4_000;
export const DELAYED_SYNC_MS = 18_000;

export const STANDARD_YIELD = 10;
export const PREMIUM_YIELD = 50;

export const RESOURCE_PERMISSION_ID = "resource-generation";
export const ARCADE_APP_ID = "ether-arcade";
export const FOUNDERS_ID = "etherpass-founders";
export const NIGHT_ID = "night-circuit";

export const DEMO_MEMBER: Address = "0x1111111111111111111111111111111111111111";
export const DEMO_ISSUER: Address = "0x2222222222222222222222222222222222222222";
export const DEMO_OTHER: Address = "0x3333333333333333333333333333333333333333";

export interface ChainInfo {
  id: number;
  name: string;
  short: string;
  role: string;
  currency: string;
  rpc: string;
  explorer: string | null;
  note: string;
}

export const CHAINS: ChainInfo[] = [
  {
    id: BASE_SEPOLIA_ID,
    name: "Base Sepolia",
    short: "Base Sepolia",
    role: "Origin",
    currency: "ETH",
    rpc: "https://sepolia.base.org",
    explorer: "https://sepolia.basescan.org",
    note: "Records the membership purchase.",
  },
  {
    id: LASNA_ID,
    name: "Reactive Lasna",
    short: "Reactive Lasna",
    role: "Coordination",
    currency: "lREACT",
    rpc: "https://lasna-rpc.rnk.dev/",
    explorer: "https://lasna.reactscan.net",
    note: "Reactive Omni is intended to observe the origin event and coordinate the destination update.",
  },
  {
    id: ETH_SEPOLIA_ID,
    name: "Ethereum Sepolia",
    short: "Ethereum Sepolia",
    role: "Destination",
    currency: "ETH",
    rpc: "https://ethereum-sepolia-rpc.publicnode.com",
    explorer: "https://sepolia.etherscan.io",
    note: "Destination applications enforce access locally.",
  },
];

export function chainById(id: number): ChainInfo | undefined {
  return CHAINS.find((chain) => chain.id === id);
}

export interface PermissionDefinition {
  id: string;
  applicationId: string;
  destinationChainId: number;
  name: string;
  description: string;
  /** Only simulated permissions can unlock demonstration features. */
  simulated: boolean;
}

export const PERMISSIONS: PermissionDefinition[] = [
  {
    id: RESOURCE_PERMISSION_ID,
    applicationId: ARCADE_APP_ID,
    destinationChainId: ETH_SEPOLIA_ID,
    name: "Resource generation",
    description: "Premium energy crystal generation inside Relay Arcade.",
    simulated: true,
  },
  {
    id: "creator-library",
    applicationId: "creator-desk",
    destinationChainId: ETH_SEPOLIA_ID,
    name: "Creator library",
    description: "Reserved for a future creator-tools integration. Not enforced in this demonstration.",
    simulated: false,
  },
  {
    id: "ecosystem-bundle",
    applicationId: "ecosystem-gate",
    destinationChainId: ETH_SEPOLIA_ID,
    name: "Ecosystem bundle",
    description: "Reserved for coordinated entitlement bundles. Not enforced in this demonstration.",
    simulated: false,
  },
];

export function permissionById(id: string): PermissionDefinition | undefined {
  return PERMISSIONS.find((permission) => permission.id === id);
}

export interface MembershipProduct {
  id: string;
  issuer: Address;
  name: string;
  description: string;
  category: Category;
  priceWei: bigint;
  durationSeconds: number;
  originChainId: number;
  permissions: PermissionDefinition[];
  published: boolean;
  appearance: Appearance;
  source: "seed" | "studio";
}

export const DAY_SECONDS = 86_400;

export function seedProducts(): MembershipProduct[] {
  const resource = permissionById(RESOURCE_PERMISSION_ID)!;
  return [
    {
      id: FOUNDERS_ID,
      issuer: DEMO_ISSUER,
      name: "RelayPass Founders",
      description:
        "A thirty-day membership that records on Base Sepolia and authorizes premium resource generation in Relay Arcade after destination confirmation.",
      category: "Ecosystems",
      priceWei: 1_000_000_000_000_000n,
      durationSeconds: 30 * DAY_SECONDS,
      originChainId: BASE_SEPOLIA_ID,
      permissions: [resource],
      published: true,
      appearance: "spectral",
      source: "seed",
    },
    {
      id: NIGHT_ID,
      issuer: DEMO_ISSUER,
      name: "Night Circuit",
      description:
        "A seven-day gaming membership with the same premium arcade permission and a shorter cycle, so renewal and expiration are easy to inspect.",
      category: "Gaming",
      priceWei: 2_000_000_000_000_000n,
      durationSeconds: 7 * DAY_SECONDS,
      originChainId: BASE_SEPOLIA_ID,
      permissions: [resource],
      published: true,
      appearance: "mint",
      source: "seed",
    },
  ];
}

export interface DemoIdentity {
  id: "member" | "issuer" | "other";
  address: Address;
  label: string;
  role: string;
}

export const DEMO_IDENTITIES: DemoIdentity[] = [
  { id: "member", address: DEMO_MEMBER, label: "Demo member", role: "Member" },
  { id: "issuer", address: DEMO_ISSUER, label: "Demo issuer", role: "Issuer" },
  { id: "other", address: DEMO_OTHER, label: "Demo guest", role: "Visitor" },
];
