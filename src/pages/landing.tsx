import { useState } from "react";
import { Link } from "@tanstack/react-router";
import * as Tabs from "@radix-ui/react-tabs";
import { MarketingLayout } from "../components/chrome";
import { BrandLogo } from "../components/brand/logos";
import { CodeBlock } from "../components/product";
import { HeroCanvas } from "../components/three/hero-canvas";
import { SOLIDITY_EXAMPLE, TYPESCRIPT_EXAMPLE } from "../lib/integration-examples";

const layers = [
  { id: "base", logo: "base" as const, name: "Base Sepolia", role: "MembershipRegistry", body: "Records membership ownership and emits membership updates." },
  { id: "reactive", logo: "reactive" as const, name: "Reactive Lasna", role: "EtherPassCoordinator", body: "Processes the subscribed event and requests the destination update. Without this step, nothing carries the permission across chains." },
  { id: "ethereum", logo: "ethereum" as const, name: "Ethereum Sepolia", role: "AccessController", body: "Stores the permission. The application enforces it with hasAccess." },
];

export function LandingPage() {
  const [layer, setLayer] = useState(layers[1]);
  return (
    <MarketingLayout>
      <section className="page-gutter mx-auto grid max-w-[1200px] items-center gap-6 py-8 lg:grid-cols-[1.05fr_0.95fr] lg:py-12">
        <div>
          <h1 className="max-w-xl font-display text-[clamp(2.7rem,6vw,4.75rem)] leading-[0.94] tracking-tight">Build access across chains.</h1>
          <p className="mt-5 max-w-md text-lg text-secondary">Programmable membership and authorization infrastructure powered by Reactive Network.</p>
          <p className="mt-3 max-w-md text-secondary">Connect membership ownership with application permissions across supported blockchains.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/docs/$slug" params={{ slug: "quickstart" }} className="cta-primary h-12 px-5">Start building</Link>
            <Link to="/console" className="cta-secondary h-12 px-5">Open console</Link>
          </div>
        </div>
        <div className="h-[20rem] sm:h-[26rem] lg:h-[30rem]">
          <HeroCanvas visual="active" />
        </div>
      </section>

      <section id="architecture" className="border-t border-line">
        <div className="page-gutter mx-auto max-w-[1200px] py-16">
          <h2 className="font-display text-3xl md:text-4xl">One membership. Connected access.</h2>
          <div className="mt-10 grid items-stretch gap-3 lg:grid-cols-[1fr_4rem_1.15fr_4rem_1fr]">
            {layers.map((item, index) => (
              <div key={item.id} className="contents">
                <button
                  type="button"
                  onClick={() => setLayer(item)}
                  className={layer.id === item.id ? "rounded-2xl border border-porcelain bg-surface p-5 text-left" : "rounded-2xl border border-line bg-surface/60 p-5 text-left"}
                >
                  <BrandLogo name={item.logo} label={item.name} className="size-8" />
                  <span className="mt-4 block text-sm text-secondary">{item.name}</span>
                  <span className="mt-1 block font-display text-xl">{item.role}</span>
                </button>
                {index < layers.length - 1 ? <div className="flow-line hidden h-px self-center lg:block" aria-hidden="true" /> : null}
              </div>
            ))}
          </div>
          <p className="mt-6 max-w-xl text-secondary">{layer.body} This diagram is not a live transaction.</p>
          <Link to="/docs/$slug" params={{ slug: "architecture" }} className="mt-4 inline-block text-sm text-porcelain">Architecture</Link>
        </div>
      </section>

      <section className="border-t border-line">
        <div className="page-gutter mx-auto max-w-[1200px] py-16">
          <h2 className="font-display text-3xl md:text-4xl">Add programmable access to your application.</h2>
          <p className="mt-4 max-w-xl text-secondary">The protected function checks the caller. A TypeScript read can preview the same answer. Neither replaces the contract check.</p>
          <Tabs.Root defaultValue="solidity" className="mt-8 max-w-3xl">
            <Tabs.List className="flex gap-4 text-sm">
              <Tabs.Trigger value="solidity" className="text-secondary data-[state=active]:text-porcelain">Solidity</Tabs.Trigger>
              <Tabs.Trigger value="typescript" className="text-secondary data-[state=active]:text-porcelain">TypeScript</Tabs.Trigger>
            </Tabs.List>
            <Tabs.Content value="solidity" className="mt-4"><CodeBlock label="hasAccess(msg.sender)" code={SOLIDITY_EXAMPLE} /></Tabs.Content>
            <Tabs.Content value="typescript" className="mt-4"><CodeBlock label="viem" code={TYPESCRIPT_EXAMPLE} /></Tabs.Content>
          </Tabs.Root>
          <div className="mt-4 flex gap-4 text-sm">
            <Link to="/docs/$slug" params={{ slug: "integration" }} className="text-porcelain">Integration</Link>
            <Link to="/console/inspector" className="text-porcelain">Check access</Link>
          </div>
        </div>
      </section>

      <section className="border-t border-line">
        <div className="page-gutter mx-auto flex max-w-[1200px] flex-col gap-6 py-16 md:flex-row md:items-end md:justify-between">
          <h2 className="max-w-lg font-display text-4xl">Build once. Synchronize automatically.</h2>
          <Link to="/docs/$slug" params={{ slug: "quickstart" }} className="cta-primary h-12 px-5">Start building</Link>
        </div>
        <footer className="page-gutter mx-auto flex max-w-[1200px] flex-wrap gap-x-6 gap-y-2 border-t border-line py-8 text-sm text-secondary">
          <Link to="/docs">Documentation</Link>
          <Link to="/console">Console</Link>
          <Link to="/apps/arcade">Reference integration</Link>
          <a href="https://dev.reactive.network/">Reactive Network</a>
        </footer>
      </section>
    </MarketingLayout>
  );
}
