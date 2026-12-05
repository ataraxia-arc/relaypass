import { Link } from "@tanstack/react-router";
import { BrandLogo } from "../components/brand/logos";

export function ConsoleOverview() {
  return (
    <article className="page-gutter mx-auto w-full max-w-3xl py-8 pb-28">
      <h1 className="font-display text-3xl">Start building</h1>
      <div className="mt-8 grid gap-3 sm:grid-cols-3">
        <Link to="/console/inspector" className="rounded-2xl border border-line bg-surface p-4 text-sm">Check access</Link>
        <Link to="/docs/$slug" params={{ slug: "quickstart" }} className="rounded-2xl border border-line bg-surface p-4 text-sm">Integrate EtherPass</Link>
        <Link to="/apps/arcade" className="rounded-2xl border border-line bg-surface p-4 text-sm">Open reference application</Link>
      </div>
      <div className="mt-8 flex flex-wrap items-center gap-3 text-sm">
        <span className="inline-flex items-center gap-2"><BrandLogo name="base" label="Base" className="size-5" /> Base Sepolia</span>
        <span className="text-secondary">→</span>
        <span className="inline-flex items-center gap-2"><BrandLogo name="reactive" label="Reactive" className="size-5" /> Reactive Lasna</span>
        <span className="text-secondary">→</span>
        <span className="inline-flex items-center gap-2"><BrandLogo name="ethereum" label="Ethereum" className="size-5" /> Ethereum Sepolia</span>
      </div>
      <p className="mt-4 text-sm text-secondary">Founders membership. One destination permission. Addresses live under Contracts.</p>
    </article>
  );
}
