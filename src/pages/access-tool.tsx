import { useState } from "react";
import { Link } from "@tanstack/react-router";
import * as Tabs from "@radix-ui/react-tabs";
import { isAddress } from "viem";
import { PREMIUM_GENERATION_ID } from "../contracts/ids";
import { publicDeployment } from "../config/deployment";
import { TYPESCRIPT_EXAMPLE } from "../lib/integration-examples";
import { CodeBlock } from "../components/product";
import { Button, TextInput } from "../components/ui";
import { usePublicService } from "../hooks/use-local-service";
import type { Address } from "../domain/config";

const RECORDED_MEMBER = "0x7ccD0278e50E2aB1DD54021AE370f26ECDB210Ef";
const OTHER_ADDRESS = "0x000000000000000000000000000000000000dEaD";

type Tone = "idle" | "loading" | "authorized" | "unauthorized" | "expired" | "invalid" | "unavailable";

export function AccessTool() {
  return (
    <article className="page-gutter mx-auto w-full max-w-3xl py-8 pb-28">
      <h1 className="font-display text-3xl">Access</h1>
      <p className="mt-2 max-w-xl text-sm text-secondary">Read Ethereum Sepolia. No wallet and no transaction.</p>
      <Tabs.Root defaultValue="access" className="mt-6">
        <Tabs.List className="flex gap-2" aria-label="Inspection">
          <Tabs.Trigger value="access" className="rounded-full px-4 py-2 text-sm text-secondary data-[state=active]:bg-raised data-[state=active]:text-porcelain">Access</Tabs.Trigger>
          <Tabs.Trigger value="membership" className="rounded-full px-4 py-2 text-sm text-secondary data-[state=active]:bg-raised data-[state=active]:text-porcelain">Membership</Tabs.Trigger>
        </Tabs.List>
        <Tabs.Content value="access" className="mt-6"><AccessPanel /></Tabs.Content>
        <Tabs.Content value="membership" className="mt-6"><MembershipPanel /></Tabs.Content>
      </Tabs.Root>
    </article>
  );
}

function Fill({ onPick }: { onPick: (value: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2 text-xs">
      <button type="button" className="rounded-full border border-line px-3 py-1 text-secondary" onClick={() => onPick(RECORDED_MEMBER)}>Recorded member</button>
      <button type="button" className="rounded-full border border-line px-3 py-1 text-secondary" onClick={() => onPick(OTHER_ADDRESS)}>Another address</button>
    </div>
  );
}

function AccessPanel() {
  const pub = usePublicService();
  const [value, setValue] = useState("");
  const [tone, setTone] = useState<Tone>("idle");
  const [detail, setDetail] = useState("");
  const label = {
    idle: "No query yet.",
    loading: "Reading access.",
    authorized: "Authorized",
    unauthorized: "Unauthorized",
    expired: "Expired",
    invalid: "That is not an Ethereum address.",
    unavailable: "The access read failed. No result was invented.",
  }[tone];
  return (
    <form
      className="grid gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        if (!isAddress(value)) {
          setTone("invalid");
          setDetail("");
          return;
        }
        if (!pub.service) {
          setTone("unavailable");
          setDetail("The access controller is not available from this session.");
          return;
        }
        setTone("loading");
        setDetail("");
        const address = value as Address;
        void pub.service.getEntitlements(address, "etherpass-founders").then((rows) => {
          const entitlement = rows[0];
          if (!entitlement) {
            setTone("unauthorized");
            setDetail("No destination entitlement for Founders.");
            return;
          }
          const when = new Date(entitlement.expiresAt).toISOString();
          if (entitlement.expiresAt <= Date.now()) {
            setTone("expired");
            setDetail(`Version ${entitlement.version}. Expired ${when}.`);
            return;
          }
          if (entitlement.active) {
            setTone("authorized");
            setDetail(`Version ${entitlement.version}. Expires ${when}.`);
            return;
          }
          setTone("unauthorized");
          setDetail(`Version ${entitlement.version} is stored. hasAccess returned false. Expires ${when}.`);
        }).catch(() => {
          setTone("unavailable");
          setDetail("");
        });
      }}
    >
      <p className="text-sm text-secondary">Ethereum Sepolia · AccessController · Founders pass 1</p>
      <TextInput aria-label="Wallet address" value={value} onChange={(event) => setValue(event.target.value)} placeholder="0x" />
      <Fill onPick={setValue} />
      <Button variant="mint" type="submit">Check access</Button>
      <p className={tone === "authorized" ? "text-sm text-mint" : "text-sm text-secondary"} data-testid="access-check">{label}</p>
      {detail ? <p className="text-sm text-secondary">{detail}</p> : null}
      <details className="text-sm text-secondary">
        <summary>Integration</summary>
        <p className="mt-3 break-all font-mono text-xs">{publicDeployment.controller.address}</p>
        <p className="mt-2 break-all font-mono text-xs">{PREMIUM_GENERATION_ID}</p>
        <div className="mt-3"><CodeBlock label="TypeScript" code={TYPESCRIPT_EXAMPLE} /></div>
        <Link to="/docs/$slug" params={{ slug: "integration" }} className="mt-3 inline-block text-porcelain">Integration guide</Link>
      </details>
    </form>
  );
}

function MembershipPanel() {
  const pub = usePublicService();
  const [value, setValue] = useState("");
  const [result, setResult] = useState("Reads the origin membership and the destination entitlement. It does not send a transaction.");
  return (
    <form
      className="grid gap-3"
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
          pub.service.getEntitlements(address, "etherpass-founders"),
        ]).then(([membership, rows]) => {
          const entitlement = rows[0] ?? null;
          if (!membership && !entitlement) {
            setResult("Membership not found. Destination access is not present.");
            return;
          }
          if (!membership) {
            setResult("Origin membership was not found. Destination state was returned separately and is not treated as origin proof.");
            return;
          }
          const origin = !membership.active ? "Revoked" : membership.expiresAt <= Date.now() ? "Expired" : "Active";
          const dest = !entitlement ? "unavailable" : entitlement.expiresAt <= Date.now() ? "expired" : entitlement.active ? "authorized" : "not authorized";
          let relation = "Data unavailable";
          if (origin === "Expired") relation = "Expired";
          else if (origin === "Revoked") relation = "Revoked";
          else if (!entitlement) relation = "Destination state unavailable";
          else if (entitlement.active && entitlement.version === membership.version) relation = "Synchronized";
          else if (membership.version > entitlement.version) relation = "Destination update pending";
          else relation = "Destination access does not match the origin membership";
          setResult(`Origin ${origin}. Version ${membership.version}. Expires ${new Date(membership.expiresAt).toISOString()}. Destination ${dest}. Version ${entitlement?.version ?? "none"}. ${relation}.`);
        }).catch(() => setResult("The membership read failed. No state was invented."));
      }}
    >
      <TextInput aria-label="Member address" value={value} onChange={(event) => setValue(event.target.value)} placeholder="0x" />
      <Fill onPick={setValue} />
      <Button variant="line" type="submit">Inspect membership</Button>
      <p className="text-sm text-secondary">{result}</p>
    </form>
  );
}
