import { Link } from "@tanstack/react-router";
import { Page } from "../components/product";

export function AppsPage() {
  return (
    <Page title="Applications" lede="Relay Arcade is the application connected to this deployment.">
      <article className="stage-panel grid overflow-hidden md:grid-cols-[16rem_1fr]">
        <div className="relative grid min-h-56 place-items-center bg-gradient-to-br from-cobalt/50 via-violet/40 to-pink/30">
          <div className="crystal-gem scale-75" aria-hidden="true" />
        </div>
        <div className="p-6 sm:p-8">
          <p className="text-sm text-secondary">Gaming · Ethereum Sepolia</p>
          <h2 className="mt-2 font-display text-4xl">Relay Arcade</h2>
          <p className="mt-3 max-w-lg text-secondary">Standard generation adds 10 crystals. Premium generation adds 50 and requires AccessController to approve the wallet.</p>
          <dl className="mt-5 grid gap-2 text-sm sm:grid-cols-2">
            <div><dt className="text-secondary">Permission</dt><dd>Premium generation</dd></div>
            <div><dt className="text-secondary">Network</dt><dd>Ethereum Sepolia</dd></div>
          </dl>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link to="/apps/arcade" className="cta-primary h-11 px-4 text-sm">Launch Relay Arcade</Link>
            <Link to="/developers" className="cta-secondary h-11 px-4 text-sm">Read the access check</Link>
          </div>
        </div>
      </article>
    </Page>
  );
}
