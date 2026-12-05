import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useAccount, useBalance, useConnect, useSwitchChain } from "wagmi";
import { baseSepolia } from "wagmi/chains";
import { formatDuration, formatEth } from "../domain/money";
import { originStanding } from "../domain/validity";
import { syncView } from "../domain/engine";
import { Page, SpectralPass, SyncRail } from "../components/product";
import { Button, Notice } from "../components/ui";
import { useActor, useNow } from "../hooks/use-app";
import { useDemoStore } from "../stores/demo-store";
import { CANONICAL, assessReadiness, publicDeployment } from "../config/deployment";
import { publicOperationEnabled } from "../config/operations";
import { readLocalRuntime } from "../config/local-runtime";
import { useLocalService, usePublicService } from "../hooks/use-local-service";
import { previewOriginCall } from "../services/live-service";

type Phase = "idle" | "awaiting" | "rejected" | "failed" | "purchased";

function LiveCheckout({ passId }: { passId: string }) {
  const account = useAccount();
  const balance = useBalance({ address: account.address, chainId: baseSepolia.id, query: { enabled: Boolean(account.address) } });
  const { connect, connectors, isPending } = useConnect();
  const { switchChainAsync, isPending: switching } = useSwitchChain();
  const pub = usePublicService();
  const [price, setPrice] = useState<bigint | null>(null);
  const [duration, setDuration] = useState<number | null>(null);
  const [sale, setSale] = useState<boolean | null>(null);
  const [eligibility, setEligibility] = useState("Connect a wallet to read eligibility.");
  const [review, setReview] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);

  useEffect(() => {
    if (passId !== "etherpass-founders" || !pub.service) return;
    let cancelled = false;
    void pub.service.getProduct(passId).then((item) => {
      if (cancelled || !item) return;
      setPrice(item.priceWei);
      setDuration(item.durationSeconds);
      setSale(item.published);
    }).catch(() => {
      if (!cancelled) setNote("The registry price could not be read.");
    });
    return () => {
      cancelled = true;
    };
  }, [pub.service, passId]);

  useEffect(() => {
    if (!pub.service || !account.address || passId !== "etherpass-founders") return;
    let cancelled = false;
    void pub.service.getMembership(account.address, passId).then((item) => {
      if (cancelled) return;
      if (!item) {
        setEligibility("This wallet has no Founders record. A purchase would mint version 1.");
        return;
      }
      const standing = originStanding({ active: item.active, expiresAtMs: item.expiresAt }, Date.now());
      if (standing === "active") setEligibility("This membership is still active. The contract rejects a second purchase.");
      else if (standing === "expired") setEligibility("This membership is expired. The contract requires renewal, not another purchase.");
      else setEligibility("The previous membership was revoked. A new purchase would mint the next version.");
    }).catch(() => {
      if (!cancelled) setEligibility("Eligibility could not be read. A purchase was not prepared.");
    });
    return () => {
      cancelled = true;
    };
  }, [pub.service, account.address, passId]);

  if (passId !== "etherpass-founders") {
    return (
      <Page title="Checkout">
        <Notice title="This membership is not on the public registry.">Only RelayPass Founders is deployed.</Notice>
      </Page>
    );
  }

  const wrongNetwork = Boolean(account.address) && account.chainId !== baseSepolia.id;
  const stage = !account.address ? "Disconnected" : wrongNetwork ? "Incorrect network" : sale === false ? "Sale paused" : "Review only";
  const opened = publicOperationEnabled("purchase");

  return (
    <Page title="Checkout" lede="New memberships are temporarily unavailable. This page will not broadcast a purchase.">
      <div className="grid items-start gap-8 lg:grid-cols-2">
        <SpectralPass label="RelayPass Founders" className="mx-auto h-64 w-full max-w-md" />
        <section>
          <p className="text-sm text-secondary">Status</p>
          <h2 className="mt-1 font-display text-4xl" data-testid="checkout-stage">{stage}</h2>
          <dl className="mt-6 grid gap-3 text-sm">
            <div className="flex justify-between gap-4"><dt className="text-secondary">Price</dt><dd data-testid="checkout-price">{price === null ? "Reading" : `${formatEth(price)} test ETH`}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-secondary">Duration</dt><dd>{duration === null ? "Reading" : formatDuration(duration)}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-secondary">Sale</dt><dd>{sale === null ? "Reading" : sale ? "Enabled on-chain" : "Paused on-chain"}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-secondary">Wallet</dt><dd>{balance.data ? `${formatEth(balance.data.value)} test ETH` : account.address ? "Reading" : "Not connected"}</dd></div>
          </dl>
          <p className="mt-4 text-sm text-secondary">{eligibility}</p>
          <p className="mt-3 text-sm text-secondary">Origin confirmation would not make destination access active. Access stays unread until AccessController says so. The destination reserve covers one conservative callback, and that slot is reserved for recovery.</p>
          <div className="mt-6 flex flex-wrap gap-3">
            {!account.address
              ? connectors.map((connector) => (
                  <Button key={connector.uid} variant="mint" disabled={isPending} onClick={() => connect({ connector })}>
                    Connect {connector.name}
                  </Button>
                ))
              : null}
            {wrongNetwork ? (
              <Button variant="mint" disabled={switching} onClick={() => void switchChainAsync({ chainId: baseSepolia.id }).catch(() => setNote("Base Sepolia could not be selected."))}>
                Switch to Base Sepolia
              </Button>
            ) : null}
            {account.address && !wrongNetwork ? (
              <Button
                variant="line"
                onClick={() => {
                  if (!pub.ports || price === null) return;
                  setReview(null);
                  void previewOriginCall(pub.ports, "purchasePass", [CANONICAL.foundersPassId], price).then((next) => {
                    setReview(`Simulation accepted ${formatEth(next.value)} test ETH. Estimated network fee ${formatEth(next.feeWei)} test ETH. Nothing was submitted.`);
                  }).catch((error: unknown) => {
                    setReview(error instanceof Error ? error.message : "The purchase simulation reverted. Nothing was submitted.");
                  });
                }}
              >
                Review purchase
              </Button>
            ) : null}
            {opened && account.address && !wrongNetwork ? (
              <Button
                variant="mint"
                onClick={() => {
                  if (!pub.service || !account.address) return;
                  setNote("Waiting for wallet approval.");
                  void pub.service.purchasePass(account.address, passId).then((result) => {
                    setNote(result.ok ? `Origin confirmed ${result.data?.operationId ?? ""}. Destination access is not confirmed yet.` : result.message ?? "The purchase was not confirmed.");
                  });
                }}
              >
                Pay on Base Sepolia
              </Button>
            ) : null}
          </div>
          {review ? <p className="mt-4 text-sm text-secondary" role="status">{review}</p> : null}
          {note ? <p className="mt-2 text-sm text-secondary" role="status">{note}</p> : null}
          {!opened ? <p className="mt-4 text-sm text-secondary">Payment stays closed in this application. The chain itself still accepts a direct purchase because the sale flag is on and there is no purchase cap.</p> : null}
        </section>
      </div>
    </Page>
  );
}

export function CheckoutPage({ passId }: { passId: string }) {
  const actor = useActor();
  const now = useNow();
  const navigate = useNavigate();
  const product = useDemoStore((state) => state.products.find((item) => item.id === passId && item.published));
  const membership = useDemoStore((state) => state.memberships.find((item) => item.member === actor.address && item.passId === passId));
  const account = useAccount();
  const balance = useBalance({
    address: account.address,
    chainId: baseSepolia.id,
    query: { enabled: actor.mode === "live" && Boolean(account.address) },
  });
  const { connect, connectors, isPending } = useConnect();
  const { switchChainAsync, isPending: switching } = useSwitchChain();
  const local = useLocalService();
  const pub = usePublicService();
  const [phase, setPhase] = useState<Phase>("idle");
  const [message, setMessage] = useState<string | null>(null);
  const [operationId, setOperationId] = useState<string | null>(null);
  const [chainPrice, setChainPrice] = useState<bigint | null>(null);

  useEffect(() => {
    const service = local.service ?? (actor.mode === "live" ? pub.service : null);
    if (!service || passId !== "etherpass-founders") return;
    void service.getProduct(passId).then((item) => setChainPrice(item?.priceWei ?? null));
  }, [local.service, pub.service, passId, actor.mode]);

  useEffect(() => {
    if (phase !== "awaiting" || !actor.address || actor.mode !== "demo") return;
    const timer = window.setTimeout(() => {
      const result = useDemoStore.getState().purchase(actor.address!, passId);
      if (!result.ok) {
        setPhase(result.code === "REJECTED" ? "rejected" : "failed");
        setMessage(result.message);
        return;
      }
      setOperationId(result.data.operationId);
      setPhase("purchased");
      setMessage("Origin membership recorded. Destination access is still synchronizing.");
    }, 700);
    return () => window.clearTimeout(timer);
  }, [phase, actor.address, actor.mode, passId]);

  if (actor.mode === "live" && !readLocalRuntime()) {
    return <LiveCheckout passId={passId} />;
  }

  if (!product) {
    return (
      <Page title="Checkout">
        <Notice title="This membership is not available." />
      </Page>
    );
  }

  const shownPrice = chainPrice ?? product.priceWei;
  const view = actor.address ? syncView(useDemoStore.getState(), actor.address, passId, now) : null;
  const insufficient =
    actor.mode === "live" && balance.data ? balance.data.value < shownPrice : false;
  const wrongNetwork = actor.mode === "live" && Boolean(account.address) && account.chainId !== baseSepolia.id;
  let stage = "Ready";
  if (actor.mode === "live" && !account.address) stage = "Disconnected";
  else if (actor.mode === "live" && isPending) stage = "Connecting";
  else if (wrongNetwork) stage = "Incorrect network";
  else if (actor.mode === "live" && balance.isLoading) stage = "Checking balance";
  else if (insufficient) stage = "Insufficient funds";
  else if (actor.mode === "live") stage = assessReadiness(publicDeployment).writesEnabled ? "Ready" : "Live writes unavailable";
  else if (phase === "awaiting") stage = "Awaiting approval";
  else if (phase === "rejected") stage = "Transaction rejected";
  else if (phase === "failed") stage = "Transaction failed";
  else if (view?.destination === "confirmed") stage = "Access active";
  else if (view?.destination === "delayed") stage = "Synchronization delayed";
  else if (view?.destination === "failed") stage = "Synchronization failed";
  else if (view?.destination === "pending" || phase === "purchased") stage = "Synchronizing destination permissions";
  else stage = "Ready";

  return (
    <Page title="Checkout" lede={actor.mode === "demo" ? "Demonstration environment. No testnet funds are required." : "New memberships are temporarily unavailable. This page will not broadcast a purchase."}>
      <div className="grid gap-8 lg:grid-cols-2">
        <section className="rounded-lg border border-line bg-surface p-5">
          <h2 className="font-display text-3xl">{product.name}</h2>
          <dl className="mt-4 grid gap-3 text-sm">
            <div className="flex justify-between gap-4"><dt className="text-secondary">Price</dt><dd data-testid="checkout-price">{formatEth(shownPrice)} test ETH</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-secondary">Duration</dt><dd>{formatDuration(product.durationSeconds)}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-secondary">Payment network</dt><dd>Base Sepolia</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-secondary">Permissions</dt><dd className="text-right">{product.permissions.map((item) => item.name).join(", ")}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-secondary">Network fee</dt><dd className="text-right">{actor.mode === "demo" ? "Not estimated. Nothing is broadcast." : "Not estimated. No purchase will be submitted."}</dd></div>
            <div className="flex justify-between gap-4 font-medium"><dt>Total</dt><dd>{formatEth(shownPrice)} test ETH</dd></div>
          </dl>
        </section>
        <section className="rounded-lg border border-line p-5">
          <p className="text-sm text-secondary">Status</p>
          <h2 className="mt-1 font-display text-3xl" data-testid="checkout-stage">{stage}</h2>
          {message ? <p className="mt-3 text-sm text-secondary" role="status">{message}</p> : null}
          {operationId ? <p className="mt-2 font-mono text-xs text-secondary">Demonstration operation {operationId}</p> : null}
          {view && phase === "purchased" ? <div className="mt-5"><SyncRail view={view} /></div> : null}
          <div className="mt-6 flex flex-wrap gap-3">
            {actor.mode === "demo" && stage === "Ready" ? (
              <Button
                variant="mint"
                data-testid="checkout-pay"
                disabled={!actor.address || Boolean(membership && !membership.revoked)}
                onClick={() => {
                  setMessage(null);
                  setPhase("awaiting");
                }}
              >
                Pay in demonstration
              </Button>
            ) : null}
            {actor.mode === "live" && !account.address ? (
              connectors.map((connector) => (
                <Button key={connector.uid} variant="mint" disabled={isPending} onClick={() => connect({ connector })}>
                  Connect {connector.name}
                </Button>
              ))
            ) : null}
            {wrongNetwork ? (
              <Button variant="mint" disabled={switching} onClick={() => switchChainAsync({ chainId: baseSepolia.id }).catch(() => setMessage("Network switch failed."))}>
                Switch to Base Sepolia
              </Button>
            ) : null}
            {readLocalRuntime() && account.address && account.chainId === baseSepolia.id ? (
              <Button
                variant="mint"
                data-testid="checkout-pay-live"
                onClick={() => {
                  if (!local.service || !actor.address) return;
                  setMessage(null);
                  setPhase("awaiting");
                  void local.service.purchasePass(actor.address, passId).then((result) => {
                    if (!result.ok) {
                      setPhase(result.code === "REJECTED" ? "rejected" : "failed");
                      setMessage(result.message ?? "The purchase was not confirmed.");
                      return;
                    }
                    setOperationId(result.data?.operationId ?? null);
                    setPhase("purchased");
                    setMessage("Origin transaction confirmed. Destination access is still separate.");
                  });
                }}
              >
                Pay on Base Sepolia
              </Button>
            ) : null}
            {stage === "Access active" || phase === "purchased" ? (
              <Button variant="line" onClick={() => navigate({ to: "/my-passes/$passId", params: { passId } })}>
                Open membership
              </Button>
            ) : null}
            {phase === "rejected" || phase === "failed" ? (
              <Button variant="line" onClick={() => { setPhase("idle"); setMessage(null); }}>
                Try again
              </Button>
            ) : null}
            {view?.retryable && actor.address ? (
              <Button
                variant="line"
                data-testid="retry-sync"
                onClick={() => {
                  const result = useDemoStore.getState().retrySync(actor.address!, passId);
                  setMessage(result.ok ? "Synchronization retry scheduled." : result.message);
                }}
              >
                Retry synchronization
              </Button>
            ) : null}
          </div>
          {membership && !membership.revoked && phase === "idle" ? (
            <p className="mt-4 text-sm text-secondary">
              You already have this membership. <Link to="/my-passes/$passId" params={{ passId }} className="text-porcelain">Manage it</Link> instead of buying again.
            </p>
          ) : null}
          {actor.mode === "live" && !readLocalRuntime() ? (
            <Notice title="New memberships are temporarily unavailable.">
              No purchase will be submitted from this page.
            </Notice>
          ) : null}
        </section>
      </div>
    </Page>
  );
}
