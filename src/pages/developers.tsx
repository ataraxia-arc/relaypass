import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { isAddress } from "viem";
import { assessReadiness, publicDeployment, explorerAddress } from "../config/deployment";
import { OPERATION_POLICY } from "../config/operations";
import { CodeBlock } from "../components/product";
import { Button, TextInput } from "../components/ui";
import { usePublicService } from "../hooks/use-local-service";
import { readOperationalReserves } from "../services/reserves";
import { formatEth } from "../domain/money";
import type { Address } from "../domain/config";

const INTERFACE = `function enterPremium(address member, uint256 passId) external {
    require(
        accessController.hasAccess(member, passId, PREMIUM_GENERATION),
        "EtherPass: access denied"
    );
}`;

const TYPESCRIPT = `const allowed = await access.read.hasAccess([member, 1n, permissionId]);`;

export function DevelopersPage() {
  const readiness = assessReadiness(publicDeployment);
  return (
    <article className="page-gutter mx-auto w-full max-w-3xl py-10 pb-28">
      <p className="text-sm text-secondary">Developers</p>
      <h1 className="mt-2 font-display text-3xl md:text-4xl">Check access in the destination contract.</h1>
      <p className="mt-4 text-secondary">
        EtherPass records a membership on Base Sepolia. Reactive Omni requests the entitlement on Ethereum Sepolia. An application calls AccessController. The website cannot grant that permission.
      </p>

      <h2 className="mt-10 font-display text-3xl">Integration</h2>
      <div className="mt-4 grid gap-4">
        <CodeBlock code={INTERFACE} label="Solidity" />
        <CodeBlock code={TYPESCRIPT} label="viem" />
      </div>
      <p className="mt-4 text-sm text-secondary">
        Premium permission <span className="break-all font-mono">0x3d3b7f9055d354b6a815f0c82e0ddfa3e875e2a8bac53073d720ec4ac5598e45</span>. Founders pass id 1. Import the ABIs from <span className="font-mono">src/contracts/abis</span>.
      </p>

      <h2 className="mt-10 font-display text-3xl">Check access</h2>
      <AccessCheck />
      <h2 className="mt-10 font-display text-3xl">Inspect a membership</h2>
      <MembershipInspector />
      <ReserveRead />

      <h2 className="mt-10 font-display text-3xl">Deployed contracts</h2>
      <dl className="mt-4 grid gap-3 text-sm">
        <Row label="Origin" value={publicDeployment.registry.address} />
        <Row label="Coordinator" value={publicDeployment.coordinator.address} />
        <Row label="Access controller" value={publicDeployment.controller.address} />
        <Row label="Ether Arcade" value={publicDeployment.arcade.address} />
        <Row label="Contracts" value="deployed" />
        <Row label="Subscription record" value={publicDeployment.subscriptionStatus} />
        <Row label="Funding record" value={publicDeployment.fundingVerified ? "recorded" : "unverified"} />
        <Row label="Lifecycle record" value={publicDeployment.lifecycleVerified ? "recorded" : "unverified"} />
        <Row label="Global write flag" value={readiness.writesEnabled ? "enabled" : "not used for individual operations"} />
      </dl>
      <ul className="mt-4 grid gap-2 text-sm">
        {OPERATION_POLICY.map((item) => (
          <li key={item.action} className="flex justify-between gap-4 border-b border-line py-2">
            <span>{item.action}</span>
            <span className="text-right text-secondary">{item.enabled ? "available" : "off"} · {item.reserve === "none" ? "no callback" : "needs a callback"}</span>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-sm text-secondary">
        Registry {explorerAddress(84532, publicDeployment.registry.address ?? "") ?? "unset"}. A false global write flag does not mean the contracts are unverified.
      </p>
      <p className="mt-6 text-sm text-secondary">
        Public checkout stays off. Explorer source verification is incomplete. Mainnet addresses are not assigned.
      </p>
      <p className="mt-4 text-sm">
        <Link to="/explore" className="text-porcelain">Open the workspace</Link>
      </p>
    </article>
  );
}

function Row({ label, value }: { label: string; value: string | null }) {
  return (
    <div className="flex justify-between gap-4 border-b border-line py-2">
      <dt>{label}</dt>
      <dd className="break-all text-right font-mono text-xs">{value ?? "not deployed"}</dd>
    </div>
  );
}

function MembershipInspector() {
  const pub = usePublicService();
  const [value, setValue] = useState("");
  const [result, setResult] = useState("Reads the origin membership and the destination entitlement. It does not send a transaction.");
  return (
    <form
      className="mt-4 grid max-w-xl gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        if (!isAddress(value)) {
          setResult("That is not an Ethereum address.");
          return;
        }
        if (!pub.service) {
          setResult("The registry is not available from this session.");
          return;
        }
        const address = value as Address;
        setResult("Reading membership.");
        void Promise.all([
          pub.service.getMembership(address, "etherpass-founders"),
          pub.service.hasAccess(address, "etherpass-founders", "resource-generation"),
        ]).then(([membership, allowed]) => {
          if (!membership) {
            setResult(allowed ? "No origin membership was found, but destination access returned true." : "No Founders membership for this wallet. Destination access is false.");
            return;
          }
          const expires = new Date(membership.expiresAt).toISOString();
          const standing = !membership.active ? "Revoked" : membership.expiresAt <= Date.now() ? "Expired" : "Active";
          setResult(`Origin ${standing}. Version ${membership.version}. Expires ${expires}. Destination premium access is ${allowed ? "active" : "not active"}. Origin validity is not destination access.`);
        }).catch(() => setResult("The membership read failed. No state was invented."));
      }}
    >
      <TextInput aria-label="Member address" value={value} onChange={(event) => setValue(event.target.value)} placeholder="0x" />
      <Button variant="line" type="submit">Inspect membership</Button>
      <p className="text-sm text-secondary">{result}</p>
    </form>
  );
}

function AccessCheck() {
  const pub = usePublicService();
  const [value, setValue] = useState("");
  const [result, setResult] = useState("Enter an address. This calls AccessController and does not send a transaction.");
  return (
    <form
      className="mt-4 grid max-w-xl gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        if (!isAddress(value)) {
          setResult("That is not an Ethereum address.");
          return;
        }
        if (!pub.service) {
          setResult("The access controller is not available from this session.");
          return;
        }
        setResult("Reading access.");
        void pub.service.hasAccess(value as Address, "etherpass-founders", "resource-generation").then((allowed) => {
          setResult(allowed ? "AccessController returned true for premium generation." : "AccessController returned false for premium generation.");
        }).catch(() => setResult("The access read failed. No result was invented."));
      }}
    >
      <TextInput aria-label="Wallet address" value={value} onChange={(event) => setValue(event.target.value)} placeholder="0x" />
      <Button variant="line" type="submit">Check premium access</Button>
      <p className="text-sm text-secondary" data-testid="access-check">{result}</p>
    </form>
  );
}

function ReserveRead() {
  const [text, setText] = useState("Reserves are held by the Reactive system contract and the callback proxy, not by the EtherPass contracts themselves.");
  return (
    <div className="mt-8">
      <h2 className="font-display text-3xl">Operational reserves</h2>
      <p className="mt-3 text-sm text-secondary">{text}</p>
      <Button
        variant="line"
        className="mt-3"
        onClick={() => {
          if (!publicDeployment.registry.address || !publicDeployment.controller.address) return;
          setText("Reading reserves.");
          void readOperationalReserves(publicDeployment.registry.address, publicDeployment.controller.address).then((read) => {
            setText(`Coordinator reserve ${formatEth(read.lasna.reserves)} lREACT, debt ${formatEth(read.lasna.debt)}. Callback reserve ${formatEth(read.destination.reserves)} ETH, debt ${formatEth(read.destination.debt)}. This does not open public checkout.`);
          }).catch(() => setText("The reserve read failed. No balance was assumed."));
        }}
      >
        Read reserves
      </Button>
    </div>
  );
}
