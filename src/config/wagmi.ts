import { createConfig, createStorage, http, noopStorage } from "wagmi";
import { injected } from "wagmi/connectors";
import { base, baseSepolia, mainnet, sepolia } from "wagmi/chains";
import { defineChain } from "viem";

/** Verified against Reactive docs: chain id 5318007, RPC lasna-rpc.rnk.dev. */
export const reactiveLasna = defineChain({
  id: 5318007,
  name: "Reactive Lasna",
  nativeCurrency: { name: "Lasna REACT", symbol: "lREACT", decimals: 18 },
  rpcUrls: { default: { http: ["https://lasna-rpc.rnk.dev/"] } },
  blockExplorers: { default: { name: "Reactscan", url: "https://lasna.reactscan.net" } },
  testnet: true,
});

export const supportedChains = [baseSepolia, sepolia, reactiveLasna, mainnet, base] as const;

export const wagmiConfig = createConfig({
  chains: supportedChains,
  connectors: [injected({ shimDisconnect: true })],
  ssr: true,
  storage: createStorage({
    storage: typeof window !== "undefined" ? window.localStorage : noopStorage,
  }),
  transports: {
    [baseSepolia.id]: http("https://sepolia.base.org"),
    [sepolia.id]: http("https://ethereum-sepolia-rpc.publicnode.com"),
    [reactiveLasna.id]: http("https://lasna-rpc.rnk.dev/"),
    [mainnet.id]: http("https://ethereum-rpc.publicnode.com"),
    [base.id]: http("https://mainnet.base.org"),
  },
});

declare module "wagmi" {
  interface Register {
    config: typeof wagmiConfig;
  }
}
