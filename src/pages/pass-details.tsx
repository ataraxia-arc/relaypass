import { Link } from "@tanstack/react-router";
import * as Accordion from "@radix-ui/react-accordion";
import { useEffect, useState } from "react";
import { chainById } from "../domain/config";
import { deriveMembershipStatus, syncView } from "../domain/engine";
import { formatDuration, formatEth, remainingLabel } from "../domain/money";
import { Page, PassArt, SyncRail } from "../components/product";
import { Notice } from "../components/ui";
import { useActor, useNow } from "../hooks/use-app";
import { useLocalService, usePublicService } from "../hooks/use-local-service";
import { useDemoStore } from "../stores/demo-store";

export function PassDetailsPage({ passId }: { passId: string }) {
  const actor = useActor();
  const now = useNow();
  const product = useDemoStore((state) => state.products.find((item) => item.id === passId && item.published));
  const membership = useDemoStore((state) =>
    state.memberships.find((item) => item.passId === passId && item.member === actor.address),
  );
  const local = useLocalService();
  const pub = usePublicService();
  const [chainPrice, setChainPrice] = useState("Reading the registry.");
  useEffect(() => {
    const service = local.service ?? pub.service;
    if (actor.mode !== "live" || passId !== "etherpass-founders" || !service) return;
    let cancelled = false;
    void service.getProduct(passId).then((item) => {
      if (cancelled) return;
      setChainPrice(item ? `${formatEth(item.priceWei)} test ETH for ${formatDuration(item.durationSeconds)} on Base Sepolia.` : "The registry did not return Founders.");
    }).catch(() => {
      if (!cancelled) setChainPrice("The registry price could not be read.");
    });
    return () => {
      cancelled = true;
    };
  }, [actor.mode, local.service, passId, pub.service]);
  if (actor.mode === "live" && local.runtime && passId === "etherpass-founders") {
    return (
      <Page title="RelayPass Founders">
        <p className="text-sm text-secondary">Local integration. Checkout reads the registry price.</p>
        <Link to="/checkout/$passId" params={{ passId }} data-testid="buy-pass" className="mt-4 inline-flex h-11 items-center text-porcelain">
          Continue to checkout
        </Link>
      </Page>
    );
  }
  if (actor.mode === "live" && pub.configured && passId === "etherpass-founders") {
    return (
      <Page title="RelayPass Founders">
        <p className="text-sm text-secondary">Base Sepolia origin. Ethereum Sepolia destination. Relay Arcade checks the entitlement before premium generation.</p>
        <p className="mt-4 text-sm" data-testid="live-price">{chainPrice}</p>
        <p className="mt-2 text-sm text-secondary">New memberships are temporarily unavailable.</p>
        <Link to="/checkout/$passId" params={{ passId }} data-testid="buy-pass" className="mt-4 inline-flex h-11 items-center text-porcelain">
          Review checkout
        </Link>
      </Page>
    );
  }
  if (!product || actor.mode === "live") {
    return (
      <Page title="Membership unavailable">
        <Notice title={actor.mode === "live" ? "This pass is not deployed." : "That membership does not exist."}>
          <Link to="/explore" className="text-porcelain">
            Return to explore
          </Link>
        </Notice>
      </Page>
    );
  }
  const status = membership ? deriveMembershipStatus(membership, now) : null;
  const view = actor.address ? syncView(useDemoStore.getState(), actor.address, passId, now) : null;
  const action =
    status === "active" || status === "expired" ? (
      <Link to="/my-passes/$passId" params={{ passId }} className="inline-flex h-11 items-center rounded-md bg-mint px-4 text-sm font-medium text-obsidian">
        {status === "expired" ? "Renew membership" : "Manage membership"}
      </Link>
    ) : (
      <Link
        to="/checkout/$passId"
        params={{ passId }}
        data-testid="buy-pass"
        className="inline-flex h-11 items-center rounded-md bg-mint px-4 text-sm font-medium text-obsidian"
      >
        Purchase
      </Link>
    );

  return (
    <Page title={product.name} lede={product.description} action={action}>
      <div className="grid gap-8 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <PassArt appearance={product.appearance} name={product.name} />
        </div>
        <dl className="grid gap-4 text-sm lg:col-span-3 sm:grid-cols-2">
          <div>
            <dt className="text-secondary">Price</dt>
            <dd className="text-porcelain">{formatEth(product.priceWei)} test ETH</dd>
          </div>
          <div>
            <dt className="text-secondary">Duration</dt>
            <dd className="text-porcelain">{formatDuration(product.durationSeconds)}</dd>
          </div>
          <div>
            <dt className="text-secondary">Issuer</dt>
            <dd className="break-all font-mono text-porcelain">{product.issuer}</dd>
          </div>
          <div>
            <dt className="text-secondary">Your status</dt>
            <dd className="text-porcelain">{status ?? "Not owned"}{membership && status === "active" ? ` · ${remainingLabel(membership.expiresAt, now)}` : ""}</dd>
          </div>
          <div>
            <dt className="text-secondary">Origin</dt>
            <dd className="text-porcelain">{chainById(product.originChainId)?.name}</dd>
          </div>
          <div>
            <dt className="text-secondary">Destination</dt>
            <dd className="text-porcelain">{chainById(product.permissions[0]?.destinationChainId ?? 0)?.name ?? "—"}</dd>
          </div>
        </dl>
      </div>
      <section className="mt-10">
        <h2 className="font-display text-3xl text-porcelain">Permissions</h2>
        <ul className="mt-4 grid gap-3">
          {product.permissions.map((permission) => (
            <li key={permission.id} className="rounded-md border border-line px-4 py-3">
              <p className="text-porcelain">{permission.name}</p>
              <p className="mt-1 text-sm text-secondary">{permission.description}</p>
              <p className="mt-2 text-sm text-secondary">{permission.simulated ? "Enforced in the demonstration." : "Conceptual — not enforced."}</p>
            </li>
          ))}
        </ul>
      </section>
      <section className="mt-10 grid gap-4 md:grid-cols-2">
        <div>
          <h2 className="font-display text-2xl">Renewal</h2>
          <p className="mt-2 text-sm text-secondary">
            An active membership extends from its current expiration. An expired membership renews from the current time. Renewal is not a
            subscription charge.
          </p>
        </div>
        <div>
          <h2 className="font-display text-2xl">Revocation</h2>
          <p className="mt-2 text-sm text-secondary">
            Only the issuer can revoke. Destination access can remain until that revocation synchronizes. Members cannot revoke their own pass.
          </p>
        </div>
      </section>
      {view ? (
        <section className="mt-10">
          <h2 className="mb-4 font-display text-3xl">Activation</h2>
          <SyncRail view={view} />
        </section>
      ) : null}
      <Accordion.Root type="single" collapsible className="mt-10 border-t border-line">
        <Accordion.Item value="tech">
          <Accordion.Trigger className="flex h-14 w-full items-center justify-between text-left text-porcelain">
            Technical details
          </Accordion.Trigger>
          <Accordion.Content className="pb-4 font-mono text-sm break-all text-secondary">
            <p>Pass id {product.id}</p>
            <p>Origin chain {product.originChainId}</p>
            <p>Contract address: not deployed</p>
            <p>Catalog source: {product.source === "studio" ? "published in the demonstration" : "seeded demonstration product"}</p>
          </Accordion.Content>
        </Accordion.Item>
      </Accordion.Root>
    </Page>
  );
}
