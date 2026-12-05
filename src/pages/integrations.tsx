import { useSwitchChain } from "wagmi";
import { base, baseSepolia, mainnet, sepolia } from "wagmi/chains";
import { NETWORKS } from "../config/networks";
import { BrandLogo, type LogoName } from "../components/brand/logos";
import { Page } from "../components/product";
import { Button } from "../components/ui";

const WALLETS: Array<{ name: string; logo: LogoName; state: string; detail: string; href: string }> = [
  { name: "MetaMask", logo: "metamask", state: "Available when injected", detail: "Discovered through EIP-6963. Connected only after the wallet approves.", href: "https://metamask.io/download/" },
  { name: "Rabby", logo: "rabby", state: "Available when injected", detail: "Shown when the browser announces it. Not treated as connected until selected.", href: "https://rabby.io/" },
  { name: "Coinbase Wallet", logo: "coinbase", state: "Available when injected", detail: "Uses the same discovery path. A separate Coinbase SDK is not bundled.", href: "https://www.coinbase.com/wallet" },
  { name: "Rainbow", logo: "rainbow", state: "Available when injected", detail: "Shown when the extension announces itself.", href: "https://rainbow.me/" },
  { name: "Trust Wallet", logo: "trust", state: "Available when injected", detail: "Open RelayPass in the wallet browser. There is no unverified deep link.", href: "https://trustwallet.com/" },
  { name: "WalletConnect", logo: "walletconnect", state: "Configuration required", detail: "A WalletConnect project ID is not configured, so the connector is not advertised as ready.", href: "https://walletconnect.com/" },
];

const DEPLOYED = [
  { name: "Base", logo: "base" as const, role: "Origin", chain: "Base Sepolia", note: "MembershipRegistry records ownership." },
  { name: "Reactive", logo: "reactive" as const, role: "Coordination", chain: "Reactive Lasna", note: "Omni is intended to carry the membership event." },
  { name: "Ethereum", logo: "ethereum" as const, role: "Destination", chain: "Ethereum Sepolia", note: "AccessController and Relay Arcade enforce permission." },
];

function switchTarget(chainId: number): 1 | 8453 | 84532 | 11155111 | null {
  if (chainId === mainnet.id || chainId === base.id || chainId === baseSepolia.id || chainId === sepolia.id) return chainId;
  return null;
}

export function IntegrationsPage() {
  const { switchChainAsync, isPending } = useSwitchChain();
  const deployed = NETWORKS.filter((network) => network.etherpass === "deployed");
  const broader = NETWORKS.filter((network) => network.etherpass !== "deployed");
  return (
    <Page title="Integrations" lede="The wallets, networks, and identity tools RelayPass can actually use. A logo is not a partnership.">
      <section>
        <h2 className="font-display text-2xl">Working route</h2>
        <div className="mt-4 grid gap-4 lg:grid-cols-3">
          {DEPLOYED.map((item) => (
            <article key={item.name} className="stage-panel p-5">
              <BrandLogo name={item.logo} label={item.name} className="size-10" />
              <h3 className="mt-4 font-display text-2xl">{item.name}</h3>
              <p className="mt-1 text-sm text-mint">{item.role} · {item.chain}</p>
              <p className="mt-3 text-sm text-secondary">{item.note}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="mt-12">
        <h2 className="font-display text-2xl">Wallets</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {WALLETS.map((item) => (
            <article key={item.name} className="stage-panel flex flex-col p-5">
              <div className="flex items-center gap-3">
                <BrandLogo name={item.logo} label={item.name} className="size-10" />
                <div>
                  <h3 className="font-display text-xl">{item.name}</h3>
                  <p className="text-xs text-secondary">{item.state}</p>
                </div>
              </div>
              <p className="mt-3 flex-1 text-sm text-secondary">{item.detail}</p>
              <a className="mt-4 text-sm text-porcelain" href={item.href} target="_blank" rel="noreferrer">Official site</a>
            </article>
          ))}
        </div>
      </section>

      <section className="mt-12">
        <h2 className="font-display text-2xl">Deployed networks</h2>
        <ul className="mt-4 grid gap-3">
          {deployed.map((network) => (
            <li key={network.chainId} className="stage-panel flex flex-wrap items-center justify-between gap-3 p-4">
              <div>
                <p className="text-porcelain">{network.name}</p>
                <p className="text-sm text-secondary">{network.role} · {network.environment}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {switchTarget(network.chainId) ? (
                  <Button
                    variant="line"
                    disabled={isPending}
                    onClick={() => {
                      const chainId = switchTarget(network.chainId);
                      if (chainId) void switchChainAsync({ chainId }).catch(() => undefined);
                    }}
                  >
                    Switch
                  </Button>
                ) : null}
                {network.explorer ? (
                  <a className="inline-flex h-11 items-center text-sm text-porcelain" href={network.explorer} target="_blank" rel="noreferrer">Explorer</a>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      </section>

      <details className="mt-10">
        <summary className="cursor-pointer text-sm text-secondary">Broader network compatibility</summary>
        <p className="mt-3 max-w-2xl text-sm text-secondary">Reactive lists additional chains. RelayPass is not deployed there. These rows are compatibility context, not live membership environments.</p>
        <ul className="mt-4 divide-y divide-line">
          {broader.map((network) => (
            <li key={network.chainId} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
              <span>{network.name}</span>
              <span className="text-secondary">Not deployed · {network.environment} · not an RelayPass deployment</span>
              {network.explorer ? <a className="text-porcelain" href={network.explorer} target="_blank" rel="noreferrer">Explorer</a> : null}
            </li>
          ))}
        </ul>
      </details>

      <section className="mt-12 grid gap-4 md:grid-cols-2">
        <article className="stage-panel p-5">
          <BrandLogo name="ens" label="ENS" className="size-10" />
          <h2 className="mt-4 font-display text-2xl">ENS</h2>
          <p className="mt-2 text-sm text-secondary">Names resolve on Ethereum mainnet and appear only when the name points back to the same address. A name is not access.</p>
        </article>
        <article className="stage-panel p-5">
          <h2 className="font-display text-2xl">Applications</h2>
          <p className="mt-2 text-sm text-secondary">Relay Arcade is the only connected application. Other categories are integration targets, not live products. Safe-specific flows are not implemented.</p>
        </article>
      </section>
    </Page>
  );
}
