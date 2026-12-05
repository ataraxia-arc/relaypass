/**
 * Reactive's documented chains are not RelayPass deployments.
 * Mainnet and testnet routes are never mixed.
 * Source: https://dev.reactive.network/origins-and-destinations (read 5 Dec 2026).
 */

export type EnvironmentKind = "mainnet" | "testnet";
export type RelayPassPresence = "deployed" | "not-deployed";

export interface NetworkDefinition {
  name: string;
  chainId: number;
  environment: EnvironmentKind;
  reactive: true;
  etherpass: RelayPassPresence;
  role: string | null;
  explorer: string | null;
  walletConfigured: boolean;
}

export const NETWORKS: NetworkDefinition[] = [
  { name: "Ethereum", chainId: 1, environment: "mainnet", reactive: true, etherpass: "not-deployed", role: null, explorer: "https://etherscan.io", walletConfigured: true },
  { name: "Base", chainId: 8453, environment: "mainnet", reactive: true, etherpass: "not-deployed", role: null, explorer: "https://basescan.org", walletConfigured: true },
  { name: "Arbitrum", chainId: 42161, environment: "mainnet", reactive: true, etherpass: "not-deployed", role: null, explorer: "https://arbiscan.io", walletConfigured: false },
  { name: "Avalanche", chainId: 43114, environment: "mainnet", reactive: true, etherpass: "not-deployed", role: null, explorer: "https://snowtrace.io", walletConfigured: false },
  { name: "BNB Chain", chainId: 56, environment: "mainnet", reactive: true, etherpass: "not-deployed", role: null, explorer: "https://bscscan.com", walletConfigured: false },
  { name: "HyperEVM", chainId: 999, environment: "mainnet", reactive: true, etherpass: "not-deployed", role: null, explorer: null, walletConfigured: false },
  { name: "Reactive", chainId: 1597, environment: "mainnet", reactive: true, etherpass: "not-deployed", role: null, explorer: null, walletConfigured: false },
  { name: "Robinhood Chain", chainId: 4663, environment: "mainnet", reactive: true, etherpass: "not-deployed", role: null, explorer: null, walletConfigured: false },
  { name: "Unichain", chainId: 130, environment: "mainnet", reactive: true, etherpass: "not-deployed", role: null, explorer: "https://uniscan.xyz", walletConfigured: false },
  { name: "Base Sepolia", chainId: 84532, environment: "testnet", reactive: true, etherpass: "deployed", role: "Origin", explorer: "https://sepolia.basescan.org", walletConfigured: true },
  { name: "Reactive Lasna", chainId: 5318007, environment: "testnet", reactive: true, etherpass: "deployed", role: "Coordination", explorer: "https://lasna.reactscan.net", walletConfigured: true },
  { name: "Ethereum Sepolia", chainId: 11155111, environment: "testnet", reactive: true, etherpass: "deployed", role: "Destination", explorer: "https://sepolia.etherscan.io", walletConfigured: true },
  { name: "Unichain Sepolia", chainId: 1301, environment: "testnet", reactive: true, etherpass: "not-deployed", role: null, explorer: null, walletConfigured: false },
];

export const ACTIVE_ETHERPASS_ROUTE = {
  environment: "testnet" as const,
  originChainId: 84532,
  reactiveChainId: 5318007,
  destinationChainId: 11155111,
};

export function networkById(chainId: number): NetworkDefinition | undefined {
  return NETWORKS.find((item) => item.chainId === chainId);
}
