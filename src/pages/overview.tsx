import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { LogoLockup } from "../components/brand/logos";
import { Page, SpectralPass } from "../components/product";
import { useActor } from "../hooks/use-app";
import { usePublicService } from "../hooks/use-local-service";
import { originStanding } from "../domain/validity";
import { readOriginActive, getResourceBalance } from "../services/live-service";

export function OverviewPage() {
  const actor = useActor();
  const pub = usePublicService();
  const [membership, setMembership] = useState("Connect a wallet to read membership.");
  const [access, setAccess] = useState("Destination access is unread.");
  const [crystals, setCrystals] = useState<string | null>(null);

  useEffect(() => {
    if (!pub.service || !pub.address || !pub.ports) return;
    let cancelled = false;
    void Promise.all([
      pub.service.getMembership(pub.address, "etherpass-founders"),
      readOriginActive(pub.ports, pub.address).catch(() => null),
    ]).then(([item, chainActive]) => {
      if (cancelled) return;
      if (!item) {
        setMembership("This wallet has no Founders membership.");
        return;
      }
      const standing = chainActive === false && item.active ? "expired" : originStanding({ active: item.active, expiresAtMs: item.expiresAt }, Date.now());
      const label = standing === "active" ? "Origin membership is active" : standing === "expired" ? "Origin membership is expired" : "Origin membership is revoked";
      setMembership(`${label} through version ${item.version}. That is not destination access.`);
    }).catch(() => {
      if (!cancelled) setMembership("The origin membership could not be read.");
    });
    void pub.service.hasAccess(pub.address, "etherpass-founders", "resource-generation").then((allowed) => {
      if (!cancelled) setAccess(allowed ? "Premium generation is authorized on Ethereum Sepolia." : "Premium generation is not authorized for this wallet.");
    }).catch(() => {
      if (!cancelled) setAccess("Destination access could not be read.");
    });
    void getResourceBalance(pub.ports, pub.address).then((balance) => {
      if (!cancelled) setCrystals(balance.toString());
    }).catch(() => {
      if (!cancelled) setCrystals(null);
    });
    return () => {
      cancelled = true;
    };
  }, [pub.service, pub.address, pub.ports]);

  if (!actor.address) {
    return (
      <Page title="Overview" lede="Explore the membership, the connected application, and the infrastructure before you connect a wallet.">
        <div className="grid gap-6 lg:grid-cols-12">
          <article className="stage-panel grid gap-6 p-5 sm:p-6 lg:col-span-7 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
            <SpectralPass label="Founders" />
            <div>
              <p className="text-xs tracking-[0.14em] text-secondary uppercase">Featured membership</p>
              <h2 className="mt-2 font-display text-3xl">EtherPass Founders</h2>
              <p className="mt-2 text-secondary">Thirty days of destination access for Ether Arcade. Price and availability are read from Base Sepolia.</p>
              <Link to="/explore" className="mt-4 inline-flex text-sm text-mint">Open Explore</Link>
            </div>
          </article>
          <article className="stage-panel flex flex-col justify-between p-5 sm:p-6 lg:col-span-5">
            <div>
              <p className="text-xs tracking-[0.14em] text-secondary uppercase">Connected application</p>
              <h2 className="mt-2 font-display text-3xl">Ether Arcade</h2>
              <p className="mt-2 text-secondary">Premium generation stays closed until AccessController confirms the wallet. No balance is invented here.</p>
            </div>
            <Link to="/apps/arcade" className="cta-secondary mt-6 w-fit">Open Ether Arcade</Link>
          </article>
        </div>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          <LogoLockup name="base" label="Base Sepolia" detail="Membership origin" />
          <LogoLockup name="reactive" label="Reactive Lasna" detail="Coordination" />
          <LogoLockup name="ethereum" label="Ethereum Sepolia" detail="Application access" />
        </div>
        <div className="stage-panel mt-6 flex flex-wrap items-center justify-between gap-4 p-5">
          <div>
            <h2 className="font-display text-2xl">Account data stays private until a wallet connects.</h2>
            <p className="mt-2 max-w-xl text-sm text-secondary">Connect a wallet to see this account. Membership, destination permission, and crystal balance are read for that wallet only.</p>
          </div>
          <Link to="/developers" className="text-sm text-porcelain">Access checker</Link>
        </div>
      </Page>
    );
  }

  return (
    <Page title="Overview" lede={actor.label}>
      <div className="grid gap-4 lg:grid-cols-3">
        <article className="stage-panel p-5">
          <h2 className="text-sm text-secondary">Membership</h2>
          <p className="mt-3 text-porcelain" data-testid="overview-membership">{membership}</p>
          <Link to="/my-passes" className="mt-4 inline-flex text-sm text-mint">My Passes</Link>
        </article>
        <article className="stage-panel p-5">
          <h2 className="text-sm text-secondary">Destination</h2>
          <p className="mt-3 text-porcelain">{access}</p>
          <Link to="/apps/arcade" className="mt-4 inline-flex text-sm text-mint">Ether Arcade</Link>
        </article>
        <article className="stage-panel p-5">
          <h2 className="text-sm text-secondary">Ether Arcade</h2>
          <p className="mt-3 font-display text-5xl" data-testid="overview-crystals">{crystals ?? "—"}</p>
          <p className="mt-1 text-sm text-secondary">Crystal balance on Ethereum Sepolia</p>
        </article>
      </div>
    </Page>
  );
}
