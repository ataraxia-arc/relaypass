import { Link } from "@tanstack/react-router";
import { Page } from "../components/product";

export function ExamplesPage() {
  return (
    <Page title="Reference integrations" lede="Applications that consume the deployed AccessController. Copying an example does not register an app.">
      <article className="max-w-2xl border-t border-line py-6">
        <p className="text-sm text-secondary">Ethereum Sepolia</p>
        <h2 className="mt-2 font-display text-3xl">Ether Arcade</h2>
        <p className="mt-3 text-secondary">Standard generation is open. Premium generation calls hasAccess for Founders and reverts without it.</p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link to="/apps/arcade" className="cta-primary h-11 px-4 text-sm">Open Ether Arcade</Link>
          <Link to="/docs/$slug" params={{ slug: "reference-app" }} className="cta-secondary h-11 px-4 text-sm">How it checks access</Link>
        </div>
      </article>
    </Page>
  );
}
