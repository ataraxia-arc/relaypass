import { useEffect, useMemo, useRef } from "react";
import { createPublicClient, http, type Address, type PublicClient, type WalletClient } from "viem";
import { baseSepolia, sepolia } from "viem/chains";
import { useAccount, useWalletClient } from "wagmi";
import { readLocalRuntime } from "../config/local-runtime";
import { publicDeployment } from "../config/deployment";
import { createLiveService, publicClients, reconcilePending, type LivePorts } from "../services/live-service";
import type { OperationStorage } from "../blockchain/transactions";

function browserStorage(): OperationStorage | undefined {
  if (typeof localStorage === "undefined") return undefined;
  return localStorage;
}

export function useLocalService() {
  const runtime = readLocalRuntime();
  const account = useAccount();
  const wallet = useWalletClient();
  const addressRef = useRef<Address | null>(null);
  addressRef.current = (account.address ?? null) as Address | null;
  const address = addressRef.current;

  const bundle = useMemo(() => {
    if (!runtime || !address) return null;
    const origin = createPublicClient({ chain: baseSepolia, transport: http(runtime.rpc, { timeout: 8_000 }) });
    const destination = createPublicClient({ chain: sepolia, transport: http(runtime.destinationRpc, { timeout: 8_000 }) });
    const ports: LivePorts = {
      deployment: runtime.deployment,
      account: address,
      walletChainId: account.chainId ?? null,
      origin: origin as PublicClient,
      destination: destination as PublicClient,
      wallet: wallet.data as unknown as WalletClient | undefined,
      localAnvil: true,
      confirmAccount: () => addressRef.current,
      storage: browserStorage(),
      deploymentId: "local-anvil",
    };
    return { service: createLiveService(ports), ports };
  }, [runtime, address, account.chainId, wallet.data]);

  useEffect(() => {
    if (!bundle) return;
    void reconcilePending(bundle.ports);
  }, [bundle]);

  return { runtime, service: bundle?.service ?? null, ports: bundle?.ports ?? null, address, chainId: account.chainId ?? null };
}

export function usePublicService() {
  const runtime = readLocalRuntime();
  const account = useAccount();
  const wallet = useWalletClient();
  const addressRef = useRef<Address | null>(null);
  const address = (account.address ?? null) as Address | null;
  addressRef.current = address;
  const configured = !runtime && Boolean(publicDeployment.registry.address && publicDeployment.arcade.address && publicDeployment.controller.address);
  const bundle = useMemo(() => {
    if (!configured) return null;
    const clients = publicClients();
    const ports: LivePorts = {
      deployment: publicDeployment,
      account: address,
      walletChainId: account.chainId ?? null,
      origin: clients.origin as PublicClient,
      destination: clients.destination as PublicClient,
      wallet: wallet.data as unknown as WalletClient | undefined,
      localAnvil: false,
      confirmAccount: () => addressRef.current,
      storage: browserStorage(),
      deploymentId: "public-testnet",
    };
    return { service: createLiveService(ports), ports };
  }, [configured, address, account.chainId, wallet.data]);
  useEffect(() => {
    if (!bundle) return;
    void reconcilePending(bundle.ports);
  }, [bundle]);
  return {
    configured,
    service: bundle?.service ?? null,
    ports: bundle?.ports ?? null,
    address,
    chainId: account.chainId ?? null,
  };
}
