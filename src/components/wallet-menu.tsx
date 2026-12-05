import * as Dialog from "@radix-ui/react-dialog";
import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useAccount, useBalance, useConnect, useDisconnect, useSwitchChain } from "wagmi";
import { baseSepolia, sepolia } from "wagmi/chains";
import { formatEth, shortAddress } from "../domain/money";
import { resolveEnsName } from "../services/ens";
import { Button } from "./ui";
import type { Address } from "../domain/config";

function safeIcon(icon: string | undefined): string | null {
  if (!icon) return null;
  if (icon.startsWith("data:image/") || icon.startsWith("https://")) return icon;
  return null;
}

export function WalletMenu() {
  const account = useAccount();
  const { connect, connectors, isPending, error: connectError } = useConnect();
  const { disconnect } = useDisconnect();
  const { switchChainAsync, isPending: switching } = useSwitchChain();
  const balanceChain = account.chainId === sepolia.id ? sepolia.id : baseSepolia.id;
  const balance = useBalance({
    address: account.address,
    chainId: balanceChain,
    query: { enabled: Boolean(account.address) },
  });
  const [open, setOpen] = useState(false);
  const [ens, setEns] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const network = account.chainId === baseSepolia.id ? "Base Sepolia" : account.chainId === sepolia.id ? "Ethereum Sepolia" : account.address ? "Unsupported network" : null;

  useEffect(() => {
    if (!account.address) {
      setEns(null);
      return;
    }
    let cancelled = false;
    void resolveEnsName(account.address as Address).then((name) => {
      if (!cancelled) setEns(name);
    }).catch(() => {
      if (!cancelled) setEns(null);
    });
    return () => {
      cancelled = true;
    };
  }, [account.address]);

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <button type="button" data-testid="wallet-menu" className="h-10 rounded-full border border-line px-3 text-sm">
          {account.address ? shortAddress(account.address) : "Connect wallet"}
        </button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-obsidian/70" />
        <Dialog.Content className="fixed top-16 right-4 z-50 w-[min(24rem,calc(100vw-2rem))] rounded-2xl border border-line bg-surface p-4" aria-describedby={undefined}>
          <Dialog.Title className="font-display text-xl">{account.address ? ens ?? "Account" : "Connect"}</Dialog.Title>
          {account.address ? (
            <div className="mt-4 grid gap-3 text-sm">
              <p className="break-all font-mono text-xs">{account.address}</p>
              <p>{network}</p>
              <p className="text-secondary">{balance.data ? `${formatEth(balance.data.value)} ${balance.data.symbol}` : "Balance unread"}</p>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="line"
                  onClick={() => {
                    void navigator.clipboard.writeText(account.address ?? "").then(() => {
                      setCopied(true);
                      window.setTimeout(() => setCopied(false), 1200);
                    });
                  }}
                >
                  {copied ? "Copied" : "Copy address"}
                </Button>
                <Button variant="line" onClick={() => disconnect()}>Disconnect</Button>
              </div>
              <div className="flex flex-wrap gap-2">
                {account.chainId !== baseSepolia.id ? (
                  <Button variant="line" disabled={switching} onClick={() => void switchChainAsync({ chainId: baseSepolia.id }).catch((error: unknown) => setLocalError(error instanceof Error ? error.message : "rejected"))}>Switch to Base Sepolia</Button>
                ) : null}
                {account.chainId !== sepolia.id ? (
                  <Button variant="line" disabled={switching} onClick={() => void switchChainAsync({ chainId: sepolia.id }).catch((error: unknown) => setLocalError(error instanceof Error ? error.message : "rejected"))}>Switch to Ethereum Sepolia</Button>
                ) : null}
              </div>
              <Link to="/console/settings" className="text-secondary" onClick={() => setOpen(false)}>Display preferences</Link>
            </div>
          ) : (
            <div className="mt-4 grid gap-2">
              <p className="text-sm text-secondary">Installed wallets appear through EIP-6963. WalletConnect needs a project ID and is not enabled.</p>
              {connectors.length === 0 ? <p className="text-sm">No injected wallet was found. Open this page in the wallet browser on mobile.</p> : null}
              {connectors.map((connector) => {
                const icon = safeIcon(connector.icon);
                return (
                  <button
                    key={connector.uid}
                    type="button"
                    className="flex min-h-11 items-center gap-3 rounded-md border border-line px-3 text-left text-sm"
                    disabled={isPending}
                    onClick={() => {
                      connect({ connector }, { onSuccess: () => setOpen(false), onError: (error) => setLocalError(error.message) });
                    }}
                  >
                    {icon ? <img src={icon} alt="" className="size-6" /> : <span className="grid size-6 place-items-center rounded-sm bg-raised text-xs">{connector.name.slice(0, 1)}</span>}
                    Connect {connector.name}
                  </button>
                );
              })}
            </div>
          )}
          {connectError || localError ? <p className="mt-3 text-sm text-pink">{localError || connectError?.message}</p> : null}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
