import { createPublicClient, decodeFunctionResult, encodeFunctionData, http, type Address, type Chain } from "viem";
import { sepolia } from "viem/chains";
import { SYSTEM_CONTRACT, ETHEREUM_SEPOLIA_CALLBACK_PROXY } from "../config/deployment";

const abi = [
  {
    type: "function",
    name: "reserves",
    stateMutability: "view",
    inputs: [{ name: "beneficiary", type: "address" }],
    outputs: [{ type: "uint256" }],
  },
  {
    type: "function",
    name: "debt",
    stateMutability: "view",
    inputs: [{ name: "beneficiary", type: "address" }],
    outputs: [{ type: "uint256" }],
  },
] as const;

export interface ReserveRead {
  label: string;
  target: Address;
  beneficiary: Address;
  reserves: bigint;
  debt: bigint;
}

async function readPair(url: string, chain: Chain | undefined, target: Address, beneficiary: Address, label: string): Promise<ReserveRead> {
  const client = createPublicClient({
    chain,
    transport: http(url),
  });
  const call = async (name: "reserves" | "debt") => {
    const data = encodeFunctionData({ abi, functionName: name, args: [beneficiary] });
    const raw = await client.call({ to: target, data });
    if (!raw.data || raw.data === "0x") throw new Error(`${label} ${name} returned no data.`);
    return decodeFunctionResult({ abi, functionName: name, data: raw.data });
  };
  const [reserves, debt] = await Promise.all([call("reserves"), call("debt")]);
  return { label, target, beneficiary, reserves, debt };
}

export async function readOperationalReserves(coordinator: Address, controller: Address): Promise<{ lasna: ReserveRead; destination: ReserveRead }> {
  const [lasna, destination] = await Promise.all([
    readPair("https://lasna-rpc.rnk.dev/", undefined, SYSTEM_CONTRACT, coordinator, "Reactive reserve"),
    readPair("https://ethereum-sepolia-rpc.publicnode.com", sepolia, ETHEREUM_SEPOLIA_CALLBACK_PROXY, controller, "Callback reserve"),
  ]);
  return { lasna, destination };
}
