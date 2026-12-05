import { useEffect, useState } from "react";
import { useAccount, useBlockNumber, useDisconnect, useSwitchChain } from "wagmi";
import { baseSepolia, sepolia } from "wagmi/chains";
import { explorerAddress, publicDeployment } from "../config/deployment";
import { Page } from "../components/product";
import { Button, Notice } from "../components/ui";

export function SettingsPage() {
  const account = useAccount();
  const { disconnect } = useDisconnect();
  const { switchChainAsync, isPending } = useSwitchChain();
  const block = useBlockNumber({ chainId: baseSepolia.id, query: { retry: 1 } });
  const [reduce, setReduce] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  useEffect(() => {
    setReduce(window.localStorage.getItem("etherpass-motion") === "reduce");
  }, []);
  const registry = publicDeployment.registry.address ? explorerAddress(baseSepolia.id, publicDeployment.registry.address) : null;
  return (
    <Page title="Settings" lede="Wallet, network, and display preferences stored on this device. Membership state stays on-chain.">
      <div className="grid max-w-xl gap-4">
        <Notice title="Connected account">
          {account.address ? account.address : "No wallet is connected."} Changing wallets changes the memberships you see. It does not transfer them.
        </Notice>
        <div className="flex flex-wrap gap-2">
          {account.address ? <Button variant="line" onClick={() => disconnect()}>Disconnect</Button> : null}
          <Button variant="line" disabled={isPending} onClick={() => void switchChainAsync({ chainId: baseSepolia.id }).catch(() => setNote("Base Sepolia could not be selected."))}>Base Sepolia</Button>
          <Button variant="line" disabled={isPending} onClick={() => void switchChainAsync({ chainId: sepolia.id }).catch(() => setNote("Ethereum Sepolia could not be selected."))}>Ethereum Sepolia</Button>
          <Button
            variant="line"
            onClick={() => {
              const next = !reduce;
              setReduce(next);
              window.localStorage.setItem("etherpass-motion", next ? "reduce" : "full");
              window.dispatchEvent(new Event("etherpass-motion"));
            }}
          >
            {reduce ? "Motion reduced" : "Reduce motion"}
          </Button>
        </div>
        {registry ? <a className="text-sm text-porcelain" href={registry} target="_blank" rel="noreferrer">Registry on BaseScan</a> : null}
        <Notice title="Base Sepolia">
          {block.data !== undefined
            ? `Latest block ${block.data.toString()}.`
            : block.isError
              ? "The network did not respond."
              : "Checking the network."}
        </Notice>
        {note ? <p className="text-sm text-secondary" role="status">{note}</p> : null}
      </div>
    </Page>
  );
}
