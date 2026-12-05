import { useEffect, useState } from "react";
import { createPublicClient, http, parseAbiItem } from "viem";
import { baseSepolia, sepolia } from "wagmi/chains";
import { publicDeployment } from "../config/deployment";
import { loadOperations } from "../blockchain/transactions";
import { Page } from "../components/product";
import { useActor } from "../hooks/use-app";
import type { Address } from "../domain/config";

const membershipEvent = parseAbiItem("event MembershipUpdated(address indexed member, uint256 indexed passId, uint256 expiresAt, bool active, uint256 version)");
const entitlementEvent = parseAbiItem("event EntitlementUpdated(address indexed member, uint256 indexed passId, bytes32 indexed permissionId, uint256 expiresAt, bool active, uint256 version)");
const resourceEvent = parseAbiItem("event ResourcesGenerated(address indexed member, uint256 amount, bool premium)");
const callbackEvent = parseAbiItem("event MembershipCallbackRequested(bytes32 indexed originLogId, address indexed member, uint256 indexed passId, uint256 version, bool active, uint256 expiresAt)");

interface Row {
  id: string;
  title: string;
  detail: string;
  href: string | null;
}

export function ActivityPage() {
  const actor = useActor();
  const [rows, setRows] = useState<Row[]>([]);
  const [note, setNote] = useState("Connect a wallet to read its activity.");

  useEffect(() => {
    if (!actor.address || !publicDeployment.registry.address) return;
    let cancelled = false;
    const stored = typeof localStorage === "undefined"
      ? []
      : loadOperations(
          { getItem: (key) => localStorage.getItem(key), setItem: () => undefined },
          actor.address,
          "public-testnet",
        );
    const localRows: Row[] = stored.map((item) => ({
      id: item.hash,
      title: item.kind,
      detail: `${item.phase} on chain ${item.chainId}`,
      href: item.chainId === 11155111
        ? `https://sepolia.etherscan.io/tx/${item.hash}`
        : item.chainId === 84532
          ? `https://sepolia.basescan.org/tx/${item.hash}`
          : null,
    }));
    setRows(localRows);
    setNote("Reading bounded event ranges for this wallet.");
    const member = actor.address as Address;
    const origin = createPublicClient({ chain: baseSepolia, transport: http("https://sepolia.base.org") });
    const destination = createPublicClient({ chain: sepolia, transport: http("https://ethereum-sepolia-rpc.publicnode.com") });
    const lasna = createPublicClient({ transport: http("https://lasna-rpc.rnk.dev/") });
    const limits: string[] = [];
    void Promise.allSettled([
      publicDeployment.registry.address
        ? origin.getLogs({ address: publicDeployment.registry.address, event: membershipEvent, args: { member }, fromBlock: 67565766n, toBlock: "latest" })
        : Promise.resolve([]),
      publicDeployment.controller.address
        ? destination.getLogs({ address: publicDeployment.controller.address, event: entitlementEvent, args: { member }, fromBlock: 9_000_000n, toBlock: "latest" })
        : Promise.resolve([]),
      publicDeployment.arcade.address
        ? destination.getLogs({ address: publicDeployment.arcade.address, event: resourceEvent, args: { member }, fromBlock: 9_000_000n, toBlock: "latest" })
        : Promise.resolve([]),
      publicDeployment.coordinator.address
        ? lasna.getLogs({ address: publicDeployment.coordinator.address, event: callbackEvent, args: { member }, fromBlock: 9_800_000n, toBlock: "latest" })
        : Promise.resolve([]),
    ]).then((results) => {
      if (cancelled) return;
      const chainRows: Row[] = [];
      const [originLogs, destinationLogs, arcadeLogs, reactiveLogs] = results;
      if (originLogs.status === "fulfilled") {
        for (const log of originLogs.value) {
          chainRows.push({
            id: `${log.transactionHash}-${log.logIndex}`,
            title: log.args.active ? "Origin membership updated" : "Origin membership inactive",
            detail: `Version ${log.args.version?.toString() ?? "unknown"} · Base Sepolia block ${log.blockNumber?.toString() ?? "unknown"}`,
            href: `https://sepolia.basescan.org/tx/${log.transactionHash}`,
          });
        }
      } else limits.push("origin logs");
      if (destinationLogs.status === "fulfilled") {
        for (const log of destinationLogs.value) {
          chainRows.push({
            id: `dest-${log.transactionHash}-${log.logIndex}`,
            title: log.args.active ? "Destination entitlement updated" : "Destination entitlement inactive",
            detail: `Version ${log.args.version?.toString() ?? "unknown"} · Ethereum Sepolia`,
            href: `https://sepolia.etherscan.io/tx/${log.transactionHash}`,
          });
        }
      } else limits.push("destination entitlement logs");
      if (arcadeLogs.status === "fulfilled") {
        for (const log of arcadeLogs.value) {
          chainRows.push({
            id: `arcade-${log.transactionHash}-${log.logIndex}`,
            title: log.args.premium ? "Premium generation" : "Standard generation",
            detail: `${log.args.amount?.toString() ?? "unknown"} crystals · Ethereum Sepolia`,
            href: `https://sepolia.etherscan.io/tx/${log.transactionHash}`,
          });
        }
      } else limits.push("arcade logs");
      if (reactiveLogs.status === "fulfilled") {
        for (const log of reactiveLogs.value) {
          chainRows.push({
            id: `reactive-${log.transactionHash}-${log.logIndex}`,
            title: "Reactive callback requested",
            detail: `Version ${log.args.version?.toString() ?? "unknown"} · Lasna`,
            href: log.transactionHash ? `https://lasna.reactscan.net/tx/${log.transactionHash}` : null,
          });
        }
      } else limits.push("Reactive execution logs");
      setRows([...chainRows, ...localRows]);
      setNote(
        limits.length > 0
          ? `Some histories were unavailable: ${limits.join(", ")}. Shown rows are the logs that returned. Nothing was invented.`
          : "Shown rows are origin updates, destination entitlements, arcade generation, and Reactive callback requests for this wallet.",
      );
    });
    return () => {
      cancelled = true;
    };
  }, [actor.address]);

  return (
    <Page title="Activity" lede={note}>
      {!actor.address ? null : rows.length === 0 ? (
        <p className="text-secondary">No activity yet for this account.</p>
      ) : (
        <ul className="divide-y divide-line">
          {rows.map((row) => (
            <li key={row.id} className="flex flex-wrap items-baseline justify-between gap-3 py-3">
              <div>
                <p>{row.title}</p>
                <p className="text-sm text-secondary">{row.detail}</p>
              </div>
              {row.href ? <a className="text-sm text-porcelain" href={row.href} target="_blank" rel="noreferrer">Explorer</a> : null}
            </li>
          ))}
        </ul>
      )}
    </Page>
  );
}
