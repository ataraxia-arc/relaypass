import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { PREMIUM_GENERATION_ID } from "../contracts/ids";
import { explorerAddress, publicDeployment } from "../config/deployment";
import { REACT_EXAMPLE, SOLIDITY_EXAMPLE, TYPESCRIPT_EXAMPLE } from "../lib/integration-examples";
import { CodeBlock } from "../components/product";
import registryAbi from "../contracts/abis/MembershipRegistry.json";
import coordinatorAbi from "../contracts/abis/EtherPassCoordinator.json";
import controllerAbi from "../contracts/abis/AccessController.json";
import arcadeAbi from "../contracts/abis/EtherArcade.json";

export const DOC_NAV = [
  { slug: "", title: "Overview" },
  { slug: "quickstart", title: "Quickstart" },
  { slug: "architecture", title: "Architecture" },
  { slug: "integration", title: "Integration" },
  { slug: "contracts", title: "Contract reference" },
  { slug: "troubleshooting", title: "Troubleshooting" },
] as const;

const CONTRACTS = [
  { name: "MembershipRegistry", chain: "Base Sepolia", chainId: 84532, address: publicDeployment.registry.address, abi: registryAbi, file: "MembershipRegistry.json" },
  { name: "EtherPassCoordinator", chain: "Reactive Lasna", chainId: 5318007, address: publicDeployment.coordinator.address, abi: coordinatorAbi, file: "EtherPassCoordinator.json" },
  { name: "AccessController", chain: "Ethereum Sepolia", chainId: 11155111, address: publicDeployment.controller.address, abi: controllerAbi, file: "AccessController.json" },
  { name: "EtherArcade", chain: "Ethereum Sepolia", chainId: 11155111, address: publicDeployment.arcade.address, abi: arcadeAbi, file: "EtherArcade.json" },
] as const;

function downloadAbi(file: string, abi: unknown) {
  const blob = new Blob([JSON.stringify(abi, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = file;
  anchor.click();
  URL.revokeObjectURL(url);
}

function P({ children }: { children: ReactNode }) {
  return <p className="mt-4 max-w-2xl text-[15px] leading-7 break-words text-secondary">{children}</p>;
}

function H({ id, children }: { id: string; children: ReactNode }) {
  return <h2 id={id} className="mt-10 font-display text-2xl text-porcelain">{children}</h2>;
}

export function DocArticle({ slug }: { slug: string }) {
  if (slug === "quickstart") return <Quickstart />;
  if (slug === "architecture") return <Architecture />;
  if (slug === "memberships") return <Memberships />;
  if (slug === "permissions") return <Permissions />;
  if (slug === "reactive") return <Reactive />;
  if (slug === "contracts") return <Contracts />;
  if (slug === "networks") return <Networks />;
  if (slug === "integration") return <Integration />;
  if (slug === "lifecycle") return <Lifecycle />;
  if (slug === "reference-app") return <Reference />;
  if (slug === "troubleshooting") return <Troubleshooting />;
  if (slug === "limitations") return <Limitations />;
  return <Overview />;
}

function Overview() {
  return (
    <article>
      <h1 className="font-display text-4xl">RelayPass</h1>
      <P>Programmable membership and authorization across chains. An application on Ethereum can enforce a permission that originated as a membership on Base, without running its own synchronization service.</P>
      <P>The deployed route is Base Sepolia, Reactive Lasna, and Ethereum Sepolia. One membership and one permission are configured. Relay Arcade is the reference application that consumes that permission.</P>
      <ul className="mt-6 grid gap-2 text-sm">
        {DOC_NAV.filter((item) => item.slug).map((item) => (
          <li key={item.slug}><Link to="/docs/$slug" params={{ slug: item.slug }} className="text-porcelain">{item.title}</Link></li>
        ))}
        <li><Link to="/console" className="text-porcelain">Developer console</Link></li>
        <li><Link to="/apps/arcade" className="text-porcelain">Relay Arcade reference integration</Link></li>
      </ul>
    </article>
  );
}

function Quickstart() {
  return (
    <article>
      <h1 className="font-display text-4xl">Quickstart</h1>
      <P>Read authorization from the deployed AccessController. A membership purchase is not required for this query.</P>
      <H id="permission">1. Supported membership and permission</H>
      <P>Pass id <span className="font-mono text-porcelain">1</span> is RelayPass Founders. The only permission is <span className="font-mono text-porcelain">{PREMIUM_GENERATION_ID}</span>, the keccak256 of <span className="font-mono">ETHER_ARCADE_PREMIUM_GENERATION</span>.</P>
      <H id="network">2. Destination network</H>
      <P>Use Ethereum Sepolia, chain id 11155111. Origin reads use Base Sepolia. The application check uses the destination.</P>
      <H id="address">3. Address and ABI</H>
      <P>AccessController is <span className="font-mono text-porcelain">{publicDeployment.controller.address}</span>. Download the ABI from the contract reference. There is no hosted RelayPass API and no published npm SDK.</P>
      <H id="query">4. Query a wallet</H>
      <CodeBlock label="TypeScript" code={TYPESCRIPT_EXAMPLE} />
      <H id="enforce">5. Enforce it in the execution path</H>
      <P>A disabled button is not authorization. The contract that performs the protected action must call <span className="font-mono">hasAccess</span> itself. Relay Arcade does this inside <span className="font-mono">generatePremium</span>.</P>
      <H id="states">6. Authorized and unauthorized</H>
      <P><span className="font-mono">true</span> means the stored entitlement is active and unexpired. <span className="font-mono">false</span> means missing, revoked, expired, or a different pass or permission. It does not tell those cases apart. Read <span className="font-mono">getEntitlement</span> when you need the version and expiry.</P>
      <H id="reference">7. Reference application</H>
      <P><Link to="/apps/arcade" className="text-porcelain">Open Relay Arcade</Link>. Standard generation does not check a membership. Premium generation does.</P>
    </article>
  );
}

function Architecture() {
  return (
    <article>
      <h1 className="font-display text-4xl">Architecture</h1>
      <P>MembershipRegistry stores ownership on Base Sepolia. It emits MembershipUpdated. EtherPassCoordinator, subscribed on Reactive Lasna, accepts only Founders pass id 1 and requests a callback. AccessController applies that snapshot on Ethereum Sepolia. Applications call hasAccess.</P>
      <P>The coordinator does not move tokens. It propagates authorization state. The destination does not read Base. It trusts the callback proxy and the configured coordinator. A wrong coordinator cannot be swapped. It is immutable.</P>
      <P>This is not a claim that the system is trustless or that any application can add a route. The subscription, pass id, and permission are fixed in this deployment. Explorer source verification is not complete. The completed loop is the origin purchase `0x61b26bf23284c730fae08010e4202902e291d57dafce49c22cb0eee5b461eef6`, the Reactive execution `0xa2aee4bba9bd400826dddd81e0f0b009f233b02bdd8570530a3b25af3926b8f9`, the destination callback `0xf3df5309f20e402bd71fed36b7c18427f57ebdfcf2b47c1766ad3fe1c63d8108`, and premium generation `0x5adddb28e2544c001c470e9791f6d2832b9c51fcd6e2874d4435ed19fda1312c`. Those receipts were success when read on 5 December 2026.</P>
      <H id="boundaries">Trust boundaries</H>
      <P>The issuer can change price and sale state. They cannot grant destination access by themselves. The registrar can create another origin pass. The coordinator ignores it. Callback delivery stops if either reserve falls into debt.</P>
    </article>
  );
}

function Memberships() {
  return (
    <article>
      <h1 className="font-display text-4xl">Memberships</h1>
      <P>Founders is pass id 1. The registry currently prices it at 0.001 test ETH for 30 days. The sale flag is enabled on-chain. This website does not submit purchases. There is no on-chain purchase cap, so a direct call can still buy.</P>
      <P>An empty version means no membership. An active flag with a future expiry is valid on the origin. An active flag with a past expiry is expired, and the contract requires renewPass rather than another purchase. A cleared active flag is revoked, and a later purchase mints the next version. Renewal extends an unrevoked membership. It does not look at the sale flag.</P>
      <P>Origin validity is not destination access. The destination stores its own version, expiry, and active flag. A newer origin version does not apply until the callback arrives. An equal version is ignored, including when the payload differs.</P>
      <P>Proceeds accrue to the issuer address stored on the pass. withdraw pays that caller only. setPrice and setSaleEnabled are also issuer-only and do not emit MembershipUpdated, so they do not spend a callback.</P>
    </article>
  );
}

function Permissions() {
  return (
    <article>
      <h1 className="font-display text-4xl">Permissions</h1>
      <P>The deployed controller accepts one pass id and one permission id. Both were set in the constructor and cannot be edited. hasAccess returns true only when the stored version is non-zero, the active flag is set, and the expiry is still ahead of the destination block time.</P>
      <P>Additional permission identifiers are a future deployment, not a console setting. Copy the current id from the permission page in the console. Enforce it in the destination contract, not only in the interface.</P>
    </article>
  );
}

function Reactive() {
  return (
    <article>
      <h1 className="font-display text-4xl">Reactive Network</h1>
      <P>Reactive replaces a backend that would otherwise watch Base and submit an Ethereum transaction. The coordinator’s react path filters MembershipUpdated logs for the Founders pass, then asks the system contract to deliver a callback. AccessController accepts that call only from the official callback proxy and the configured coordinator.</P>
      <P>Delivery is asynchronous. A confirmed origin transaction is not destination access. Versions move forward only. Resync re-emits the current version, so it helps only when the destination version is older. The registry enforces a one-hour cooldown. Do not retry in a loop.</P>
      <P>Reactive execution is paid from the coordinator’s lREACT reserve. The callback is paid in ETH from the controller’s destination reserve. Debt on either side stops the next delivery. Official references: <a className="text-porcelain" href="https://dev.reactive.network/">Reactive docs</a>, <a className="text-porcelain" href="https://dev.reactive.network/reactive-contracts">reactive contracts</a>, <a className="text-porcelain" href="https://dev.reactive.network/callback-contracts">callback contracts</a>, and <a className="text-porcelain" href="https://dev.reactive.network/economy">economy</a>.</P>
    </article>
  );
}

function Contracts() {
  return (
    <article>
      <h1 className="font-display text-4xl">Contracts</h1>
      <P>Testnet deployment. Explorer source verification is not claimed. A Solidity function is not a write this website will submit.</P>
      <div className="mt-6 overflow-x-auto">
        <table className="w-full min-w-[36rem] text-left text-sm">
          <thead className="text-secondary">
            <tr><th className="py-2 font-normal">Contract</th><th className="font-normal">Network</th><th className="font-normal">Address</th><th className="font-normal">Actions</th></tr>
          </thead>
          <tbody>
            {CONTRACTS.map((item) => {
              const href = item.address ? explorerAddress(item.chainId, item.address) : null;
              return (
                <tr key={item.name} className="border-t border-line align-top">
                  <td className="py-3 pr-3">{item.name}</td>
                  <td className="py-3 pr-3 text-secondary">{item.chain}</td>
                  <td className="py-3 pr-3 break-all font-mono text-xs">{item.address}</td>
                  <td className="py-3">
                    <div className="flex gap-3">
                      <button type="button" className="text-porcelain" onClick={() => { if (item.address) void navigator.clipboard.writeText(item.address); }}>Copy</button>
                      {href ? <a className="text-porcelain" href={href} target="_blank" rel="noreferrer">Explorer</a> : null}
                      <button type="button" className="text-porcelain" onClick={() => downloadAbi(item.file, item.abi)}>ABI</button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <P>Reads: getPass, getMembership, isMembershipActive, proceedsOf, hasAccess, getEntitlement, getResourceBalance. The site will sign generateStandard, generatePremium, and issuer setPrice, setSaleEnabled, and withdraw. Purchase, renewal, revocation, and resync stay in review.</P>
    </article>
  );
}

function Networks() {
  return (
    <article>
      <h1 className="font-display text-4xl">Networks</h1>
      <P>RelayPass is deployed on three testnets. Other networks that Reactive supports are not RelayPass deployments. Mainnet contracts are not deployed.</P>
      <ul className="mt-6 grid gap-3 text-sm">
        <li>Base Sepolia, chain id 84532. Origin. <a className="text-porcelain" href={explorerAddress(84532, publicDeployment.registry.address ?? "") ?? "#"}>Registry</a></li>
        <li>Reactive Lasna, chain id 5318007. Coordination. <a className="text-porcelain" href={explorerAddress(5318007, publicDeployment.coordinator.address ?? "") ?? "#"}>Coordinator</a></li>
        <li>Ethereum Sepolia, chain id 11155111. Destination and Relay Arcade.</li>
      </ul>
      <P>WalletConnect is not enabled. Injected wallets that announce EIP-6963 can connect. ENS names resolve against Ethereum mainnet and are not used for access.</P>
    </article>
  );
}

function Integration() {
  return (
    <article>
      <h1 className="font-display text-4xl">Integration</h1>
      <P>A destination application imports the AccessController ABI and checks hasAccess before the protected call. Copying this snippet does not register an application.</P>
      <div className="mt-6 grid gap-4">
        <CodeBlock label="Solidity" code={SOLIDITY_EXAMPLE} />
        <CodeBlock label="TypeScript" code={TYPESCRIPT_EXAMPLE} />
        <CodeBlock label="React" code={REACT_EXAMPLE} />
      </div>
      <P>Handle false as unauthorized. Read getEntitlement when you need to tell an expired snapshot from a missing one. If the origin version is newer, access can be absent while synchronization is still outstanding. Do not treat that delay as a permanent denial, and do not loop resync.</P>
    </article>
  );
}

function Lifecycle() {
  return (
    <article>
      <h1 className="font-display text-4xl">Lifecycle</h1>
      <P>Purchase collects the exact price, stores the next version, and emits MembershipUpdated. The coordinator requests a callback. AccessController stores the snapshot. Until that write lands, hasAccess stays false.</P>
      <P>Renewal is allowed only for an existing unrevoked membership. It starts from the later of now and the current expiry. Revocation is issuer-only and clears the active flag. Resync emits the same version again. This website reviews those three calls and does not submit them, because each one spends callback reserves that are being held for recovery.</P>
    </article>
  );
}

function Reference() {
  return (
    <article>
      <h1 className="font-display text-4xl">Reference application</h1>
      <P>Relay Arcade is the reference integration, not the product. The deployed contract is still named EtherArcade. generateStandard adds 10 crystals for any caller. generatePremium adds 50 only when hasAccess is true for Founders and the premium permission. The contract reverts otherwise.</P>
      <P><Link to="/apps/arcade" className="text-porcelain">Open the reference integration</Link>.</P>
    </article>
  );
}

function Troubleshooting() {
  return (
    <article>
      <h1 className="font-display text-4xl">Troubleshooting</h1>
      <P>Wrong network. Switch to Base Sepolia for registry calls and Ethereum Sepolia for arcade and access checks.</P>
      <P>No membership. getMembership version 0. hasAccess is false. That is unauthorized, not an RPC failure.</P>
      <P>Expired or revoked. The origin standing and the destination entitlement are separate. An expired origin membership is not active even if the stored flag is still true.</P>
      <P>Origin exists, destination does not. Compare versions. A lower destination version can be recovered with resync, which this site will simulate and will not send. An equal version cannot be corrected by resync.</P>
      <P>RPC failure. The page should say the read failed. It must not invent a membership. Restricted writes return before a wallet prompt. Simulation reverts are the contract’s answer, including a caller who is not the issuer.</P>
    </article>
  );
}

function Limitations() {
  return (
    <article>
      <h1 className="font-display text-4xl">Limitations</h1>
      <P>One membership route. One permission. The coordinator ignores every other pass id. The controller cannot be reconfigured. Callback reserves cover about one conservative delivery and are reserved for recovery, so purchase, renewal, revocation, and resync are not submitted from this site. There is no mainnet deployment. Creating a second useful route requires a new coordinator, a new controller, and a new subscription.</P>
    </article>
  );
}
