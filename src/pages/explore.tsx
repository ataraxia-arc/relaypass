import { useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { BASE_SEPOLIA_ID, ETH_SEPOLIA_ID, type Category } from "../domain/config";
import { deriveMembershipStatus } from "../domain/engine";
import { formatEth } from "../domain/money";
import { Page, PassCard, SpectralPass } from "../components/product";
import { Select, TextInput, Notice } from "../components/ui";
import { useActor, useNow } from "../hooks/use-app";
import { useDemoStore } from "../stores/demo-store";
import { readLocalRuntime } from "../config/local-runtime";
import { useLocalService, usePublicService } from "../hooks/use-local-service";

const categories: Array<Category | "All"> = ["All", "Gaming", "Creators", "Applications", "Ecosystems"];

export function ExplorePage() {
  const actor = useActor();
  const now = useNow();
  const mode = actor.mode;
  const products = useDemoStore((state) => state.products);
  const memberships = useDemoStore((state) => state.memberships);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<(typeof categories)[number]>("All");
  const [network, setNetwork] = useState("all");
  const local = useLocalService();
  const pub = usePublicService();
  const [livePrice, setLivePrice] = useState<string | null>(null);
  useEffect(() => {
    const service = local.service ?? pub.service;
    if (!service) return;
    void service.getProduct("etherpass-founders").then((product) => {
      setLivePrice(product ? formatEth(product.priceWei) : null);
    });
  }, [local.service, pub.service]);

  const visible = useMemo(() => {
    return products.filter((product) => {
      if (!product.published) return false;
      if (category !== "All" && product.category !== category) return false;
      if (network === "base" && product.originChainId !== BASE_SEPOLIA_ID) return false;
      if (network === "sepolia" && product.originChainId !== ETH_SEPOLIA_ID) return false;
      const haystack = `${product.name} ${product.description} ${product.category}`.toLowerCase();
      return haystack.includes(query.trim().toLowerCase());
    });
  }, [products, query, category, network]);

  if (mode === "live" && readLocalRuntime()) {
    return (
      <Page title="Explore" lede="Local integration. This price is read from MembershipRegistry.">
        <Link to="/passes/$passId" params={{ passId: "etherpass-founders" }} data-testid="pass-etherpass-founders" className="text-porcelain">
          EtherPass Founders
        </Link>
        <p className="mt-3 text-sm text-secondary" data-testid="live-price">{livePrice ? `${livePrice} test ETH` : "Reading the registry."}</p>
      </Page>
    );
  }

  if (mode === "live" && pub.configured) {
    return (
      <Page title="Explore" lede="One membership is deployed. This is the pass the registry actually sells.">
        <Link
          to="/passes/$passId"
          params={{ passId: "etherpass-founders" }}
          data-testid="pass-etherpass-founders"
          className="stage-panel grid max-w-5xl overflow-hidden md:grid-cols-[18rem_1fr]"
        >
          <div className="min-h-64 bg-gradient-to-br from-mint/20 via-cobalt/30 to-pink/20 p-4">
            <SpectralPass label="Founders" />
          </div>
          <div className="p-6 sm:p-8">
            <p className="text-sm text-secondary">Featured membership · Base Sepolia</p>
            <h2 className="mt-2 font-display text-4xl">EtherPass Founders</h2>
            <p className="mt-3 max-w-md text-lg text-secondary">Thirty days of destination access for Ether Arcade on Ethereum Sepolia.</p>
            <p className="mt-4 font-mono text-sm" data-testid="live-price">{livePrice ? `${livePrice} ETH` : "Reading the registry."}</p>
            <p className="mt-2 text-sm text-secondary">New memberships are temporarily unavailable. Existing members can inspect access from My Passes.</p>
          </div>
        </Link>
      </Page>
    );
  }

  if (mode === "live") {
    return (
      <Page title="Explore" lede="Live mode does not list undeployed memberships.">
        <Notice title="No membership contracts are configured.">
          Live mode will not invent a catalog.
        </Notice>
      </Page>
    );
  }

  return (
    <Page title="Explore" lede="Memberships are organized by the access they grant, not by a token price chart.">
      <div className="mb-6 grid gap-3 md:grid-cols-3">
        <label className="grid gap-1 text-sm text-secondary">
          Search
          <TextInput data-testid="search-passes" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search memberships" />
        </label>
        <label className="grid gap-1 text-sm text-secondary">
          Category
          <Select data-testid="filter-category" value={category} onChange={(event) => setCategory(event.target.value as (typeof categories)[number])}>
            {categories.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </Select>
        </label>
        <label className="grid gap-1 text-sm text-secondary">
          Origin network
          <Select value={network} onChange={(event) => setNetwork(event.target.value)} aria-label="Origin network">
            <option value="all">All origins</option>
            <option value="base">Base Sepolia</option>
            <option value="sepolia">Ethereum Sepolia</option>
          </Select>
        </label>
      </div>
      {visible.length === 0 ? (
        <Notice title="No memberships match.">Try another name, category, or origin network.</Notice>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {visible.map((product) => {
            const owned = memberships.find((item) => item.passId === product.id && item.member === actor.address);
            const status = owned ? deriveMembershipStatus(owned, now) : undefined;
            return <PassCard key={product.id} product={product} status={status} testId={`pass-${product.id}`} />;
          })}
        </div>
      )}
    </Page>
  );
}
