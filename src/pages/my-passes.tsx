import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { chainById } from "../domain/config";
import { deriveMembershipStatus, entitlementUsable, syncView } from "../domain/engine";
import { formatExpiryIso, originStanding } from "../domain/validity";
import { formatEth, remainingLabel } from "../domain/money";
import { Page, SpectralPass, SyncRail } from "../components/product";
import { Button, Notice } from "../components/ui";
import { CANONICAL } from "../config/deployment";
import { publicOperationEnabled } from "../config/operations";
import { previewOriginCall } from "../services/live-service";
import { useActor, useNow } from "../hooks/use-app";
import { useLocalService, usePublicService } from "../hooks/use-local-service";
import { useDemoStore } from "../stores/demo-store";

export function MyPassesPage() {
  const actor = useActor();
  const now = useNow();
  const products = useDemoStore((state) => state.products);
  const allMemberships = useDemoStore((state) => state.memberships);
  const entitlements = useDemoStore((state) => state.entitlements);
  const syncOps = useDemoStore((state) => state.syncOps);
  void syncOps;
  const memberships = allMemberships.filter((item) => item.member === actor.address);
  const local = useLocalService();
  const pub = usePublicService();
  const [liveVersion, setLiveVersion] = useState<string>("reading");
  const [liveAccess, setLiveAccess] = useState("reading");
  const [liveNote, setLiveNote] = useState<string | null>(null);
  const [originVersion, setOriginVersion] = useState<number | null>(null);
  const [destinationVersion, setDestinationVersion] = useState<number | null>(null);
  const [price, setPrice] = useState<bigint | null>(null);

  useEffect(() => {
    const service = local.service ?? pub.service;
    const address = local.address ?? pub.address;
    if (!service || !address) return;
    let cancelled = false;
    void (async () => {
      try {
        const item = await service.getMembership(address, "etherpass-founders");
        if (cancelled) return;
        setLiveVersion(
          item
            ? `Founders · ${originStanding({ active: item.active, expiresAtMs: item.expiresAt }, Date.now())} · version ${item.version} · ${formatExpiryIso(item.expiresAt)} · ${item.expiresAt > Date.now() && item.active ? remainingLabel(item.expiresAt, Date.now()) : "not active"}`
            : "This wallet has no Founders membership.",
        );
        if (!item) {
          setOriginVersion(0);
          setLiveAccess("No origin membership. Destination access was not treated as pending.");
          return;
        }
        setOriginVersion(item.version);
        try {
          const [allowed, entitlements] = await Promise.all([
            service.hasAccess(address, "etherpass-founders", "resource-generation"),
            service.getEntitlements(address, "etherpass-founders"),
          ]);
          if (cancelled) return;
          setDestinationVersion(entitlements[0]?.version ?? 0);
          const behind = item.version > (entitlements[0]?.version ?? 0);
          setLiveAccess(allowed ? "Destination access is active." : behind ? "Destination access is not active. The destination version is older than origin." : "Destination access is not active. Origin validity is not proof of access.");
        } catch {
          if (!cancelled) setLiveAccess("Destination access could not be read.");
        }
      } catch {
        if (!cancelled) {
          setLiveVersion("unverified");
          setLiveAccess("destination access is unverified");
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [local.service, local.address, pub.service, pub.address, liveNote]);

  if (!actor.ready) return <Page title="My Passes" lede="Reading the registry.">{null}</Page>;
  if (actor.mode === "live" && local.runtime && local.address) {
    return (
      <Page title="My Passes" lede="Local integration. This is the origin membership, not a destination entitlement.">
        <p data-testid="live-membership">{liveVersion}</p>
        <p className="mt-2 text-sm text-secondary" data-testid="live-destination">{liveAccess}</p>
        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="button"
            className="text-sm text-porcelain"
            data-testid="live-resync"
            onClick={() => {
              if (!local.service || !local.address) return;
              void local.service.resyncMembership(local.address, local.address, "etherpass-founders").then((result) => {
                setLiveNote(result.ok ? "Resync submitted. Version and expiration were not changed by this action." : result.message ?? "resync failed");
              });
            }}
          >
            Resync membership
          </button>
          <button
            type="button"
            className="text-sm text-porcelain"
            data-testid="live-renew"
            onClick={() => {
              if (!local.service || !local.address) return;
              void local.service.renewPass(local.address, "etherpass-founders").then((result) => {
                setLiveNote(result.ok ? "Renewal confirmed on origin. Destination expiration follows the callback." : result.message ?? "renewal failed");
              });
            }}
          >
            Renew membership
          </button>
        </div>
        {liveNote ? <p className="mt-4 text-sm text-secondary" role="status" data-testid="live-note">{liveNote}</p> : null}
      </Page>
    );
  }
  if (actor.mode === "live" && pub.configured && actor.address) {
    const behind = originVersion !== null && destinationVersion !== null && originVersion > destinationVersion;
    const reviewAction = (kind: "renewPass" | "resyncMembership") => {
      if (!pub.ports || !actor.address) return;
      const value = kind === "renewPass" ? price ?? 0n : 0n;
      if (kind === "renewPass" && price === null) {
        setLiveNote("The renewal price is still loading.");
        return;
      }
      void previewOriginCall(pub.ports, kind, kind === "renewPass" ? [CANONICAL.foundersPassId] : [actor.address, CANONICAL.foundersPassId], value).then((next) => {
        setLiveNote(`Simulation accepted. Estimated fee ${formatEth(next.feeWei)} test ETH${kind === "renewPass" ? ` plus ${formatEth(next.value)} test ETH` : ""}. This broadcast stays off because it needs a callback.`);
      }).catch((error: unknown) => {
        setLiveNote(error instanceof Error ? error.message : "The simulation reverted. Nothing was submitted.");
      });
    };
    return (
      <Page title="My Passes" lede="The membership on this wallet. Origin validity and destination access are separate.">
        <article className="grid items-center gap-8 rounded-lg border border-line bg-surface p-5 md:grid-cols-[16rem_1fr]">
          <SpectralPass label="Founders" quiet={liveVersion.includes("expired") || liveVersion.includes("revoked")} className="h-52" />
          <div>
            <p className="text-sm text-secondary">RelayPass Founders</p>
            <h2 className="mt-1 font-display text-3xl" data-testid="live-membership">{liveVersion}</h2>
            <p className="mt-3 text-sm text-secondary" data-testid="live-destination">{liveAccess}</p>
            <p className="mt-2 text-sm text-secondary">
              Origin version {originVersion ?? "unread"}. Destination version {destinationVersion ?? "unread"}.
              {behind ? " A resync can deliver the newer origin version." : " A resync of the same version does not change destination access."}
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Button variant="line" onClick={() => {
                if (!pub.service || !pub.ports) return;
                void pub.service.getProduct("etherpass-founders").then((item) => {
                  const next = item?.priceWei ?? null;
                  setPrice(next);
                  if (next === null) {
                    setLiveNote("The renewal price could not be read. Nothing was submitted.");
                    return;
                  }
                  return previewOriginCall(pub.ports!, "renewPass", [CANONICAL.foundersPassId], next);
                }).then((next) => {
                  if (!next || typeof next === "string") return;
                  setLiveNote(`Simulation accepted. Estimated fee ${formatEth(next.feeWei)} test ETH plus ${formatEth(next.value)} test ETH. Renewal stays unsigned because it needs a callback.`);
                }).catch((error: unknown) => {
                  setLiveNote(error instanceof Error ? error.message : "The renewal simulation reverted. Nothing was submitted.");
                });
              }}>Review renewal</Button>
              <Button variant="line" disabled={!behind} onClick={() => reviewAction("resyncMembership")}>Review resync</Button>
              <Link to="/apps/arcade" className="cta-secondary inline-flex h-11 items-center px-4 text-sm">Open Relay Arcade</Link>
            </div>
            {!publicOperationEnabled("renew") ? <p className="mt-4 text-sm text-secondary">Renewal and resync are reviewed here and are not submitted. Each one spends the callback reserve.</p> : null}
            {liveNote ? <p className="mt-3 text-sm text-secondary" role="status">{liveNote}</p> : null}
          </div>
        </article>
      </Page>
    );
  }
  if (actor.mode === "live" && !actor.address) {
    return (
      <Page title="My Passes">
        <Notice title="Connect a wallet to see your memberships.">
          Memberships are read for the connected account only.
        </Notice>
      </Page>
    );
  }
  if (actor.mode === "live") {
    return (
      <Page title="My Passes">
        <Notice title="No on-chain membership can be shown.">
          The MembershipRegistry address is unset, so this page will not display demonstration ownership as a Base Sepolia membership.
          A failed RPC read would stay unknown rather than become an empty pass.
        </Notice>
      </Page>
    );
  }
  if (!actor.address || memberships.length === 0) {
    return (
      <Page title="My Passes" lede={`Nothing is recorded for ${actor.label}.`}>
        <Notice title="No memberships yet.">
          <Link to="/explore" className="text-porcelain">
            Explore memberships
          </Link>
        </Notice>
      </Page>
    );
  }

  return (
    <Page title="My Passes" lede="Ownership stays with this demonstration identity. Switching identity hides these records.">
      <div className="grid gap-4">
        {memberships.map((membership) => {
          const product = products.find((item) => item.id === membership.passId);
          const status = deriveMembershipStatus(membership, now);
          const perms = entitlements.filter((item) => item.member === membership.member && item.passId === membership.passId);
          const view = syncView(useDemoStore.getState(), membership.member, membership.passId, now);
          return (
            <article key={membership.passId} className="rounded-lg border border-line bg-surface p-5" data-testid={`owned-${membership.passId}`}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-3xl">{product?.name ?? membership.passId}</h2>
                  <p className="mt-1 text-sm text-porcelain">
                    {status} · {status === "active" ? remainingLabel(membership.expiresAt, now) : "not active"}
                  </p>
                </div>
                <p className="font-mono text-sm">{product ? `${formatEth(product.priceWei)} ETH` : ""}</p>
              </div>
              <p className="mt-3 text-sm text-secondary">
                Origin {chainById(membership.originChainId)?.name} · Destination {view.destination} · Version {membership.version}
              </p>
              <ul className="mt-3 text-sm text-secondary">
                {perms.length === 0 ? (
                  <li>No destination entitlement yet.</li>
                ) : (
                  perms.map((item) => (
                    <li key={item.permissionId}>
                      {item.permissionId}: {entitlementUsable(item, now) ? "usable" : item.active ? "recorded, not usable" : "inactive"}
                    </li>
                  ))
                )}
              </ul>
              <div className="mt-4 flex flex-wrap gap-3">
                <Link
                  to="/my-passes/$passId"
                  params={{ passId: membership.passId }}
                  className="inline-flex h-11 items-center rounded-md bg-porcelain px-4 text-sm font-medium text-obsidian"
                >
                  Details
                </Link>
                <Link to="/apps/arcade" data-testid="open-arcade" className="inline-flex h-11 items-center rounded-md border border-line px-4 text-sm">
                  Relay Arcade
                </Link>
              </div>
            </article>
          );
        })}
      </div>
    </Page>
  );
}

export function ManagePassPage({ passId }: { passId: string }) {
  const actor = useActor();
  const now = useNow();
  const local = useLocalService();
  const product = useDemoStore((state) => state.products.find((item) => item.id === passId));
  const membership = useDemoStore((state) => state.memberships.find((item) => item.member === actor.address && item.passId === passId));
  const allOperations = useDemoStore((state) => state.operations);
  const syncOps = useDemoStore((state) => state.syncOps);
  const operations = allOperations.filter((item) => item.member === actor.address && item.passId === passId);
  const [note, setNote] = useState("");
  void syncOps;

  if (actor.mode === "live" && local.runtime) {
    return (
      <Page title="Membership" lede="Local integration. Origin renewal and resync are on My Passes. They call the registry. They do not grant destination access by themselves.">
        <Link to="/my-passes" className="text-porcelain">My Passes</Link>
      </Page>
    );
  }
  if (actor.mode === "live") {
    return (
      <Page title="Membership">
        <Notice title="Renewal and revocation stay off.">
          Live writes are not authorized. Origin and destination reads are on My Passes. This page will not submit a transaction.
        </Notice>
      </Page>
    );
  }
  if (!membership || !actor.address) {
    return (
      <Page title="Membership">
        <Notice title="This identity does not hold that membership.">
          <Link to="/explore">Explore memberships</Link>
        </Notice>
      </Page>
    );
  }
  const status = deriveMembershipStatus(membership, now);
  const view = syncView(useDemoStore.getState(), actor.address, passId, now);
  return (
    <Page
      title={product?.name ?? passId}
      lede={status === "active" ? `Active · ${remainingLabel(membership.expiresAt, now)}` : status}
      action={
        <button
          type="button"
          data-testid="renew-pass"
          className="inline-flex h-11 items-center rounded-md bg-mint px-4 text-sm font-medium text-obsidian disabled:opacity-40"
          disabled={status === "revoked"}
          onClick={() => {
            const result = useDemoStore.getState().renew(actor.address!, passId);
            setNote(result.ok ? "Renewal recorded on origin. Destination expiration updates after synchronization." : result.message);
          }}
        >
          Renew
        </button>
      }
    >
      {note ? (
        <p className="mb-4 text-sm text-secondary" role="status">
          {note}
        </p>
      ) : null}
      <SyncRail view={view} />
      {view.retryable ? (
        <div className="mt-4">
          {view.destination !== "failed" ? (
            <p className="text-sm text-secondary">
              The latest synchronization failed. Destination access still follows the last confirmed state until a retry succeeds.
            </p>
          ) : (
            <p className="text-sm text-secondary">Destination synchronization failed. Origin state was kept. Retry does not create another membership.</p>
          )}
          <button
            type="button"
            data-testid="retry-sync"
            className="mt-4 h-11 rounded-md border border-line px-4 text-sm"
            onClick={() => {
              const result = useDemoStore.getState().retrySync(actor.address!, passId);
              setNote(result.ok ? "Retry scheduled." : result.message);
            }}
          >
            Retry synchronization
          </button>
        </div>
      ) : null}
      <h2 className="mt-10 font-display text-2xl">Operations</h2>
      <ul className="mt-3 divide-y divide-line">
        {operations.length === 0 ? (
          <li className="py-3 text-sm text-secondary">No operations yet.</li>
        ) : (
          operations.map((item) => (
            <li key={item.id} className="py-3 text-sm">
              <span className="text-porcelain">{item.detail}</span>
              <span className="mt-1 block font-mono text-xs text-secondary">
                {item.id} · {item.status}
              </span>
            </li>
          ))
        )}
      </ul>
    </Page>
  );
}

