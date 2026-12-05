import { createPublicClient, http } from "viem";
import { mainnet } from "viem/chains";
import type { Address } from "../domain/config";

const mainnetClient = createPublicClient({
  chain: mainnet,
  transport: http("https://ethereum-rpc.publicnode.com"),
});

/** Reverse name, accepted only when forward resolution returns the same address. */
export async function resolveEnsName(address: Address): Promise<string | null> {
  const name = await mainnetClient.getEnsName({ address });
  if (!name) return null;
  const forward = await mainnetClient.getEnsAddress({ name });
  if (forward?.toLowerCase() !== address.toLowerCase()) return null;
  return name;
}
