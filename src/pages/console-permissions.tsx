import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { PREMIUM_GENERATION_ID } from "../contracts/ids";
import { publicDeployment } from "../config/deployment";
import { TYPESCRIPT_EXAMPLE } from "../lib/integration-examples";
import { CodeBlock, Page } from "../components/product";

export function PermissionsPage() {
  const [copied, setCopied] = useState(false);
  return (
    <Page title="Permission" lede="The destination controller accepts this permission only. It is not editable.">
      <dl className="grid max-w-2xl gap-4 text-sm">
        <div><dt className="text-secondary">Identifier</dt><dd className="mt-1 break-all font-mono text-xs">{PREMIUM_GENERATION_ID}</dd></div>
        <div><dt className="text-secondary">Membership</dt><dd className="mt-1">Founders, pass id 1</dd></div>
        <div><dt className="text-secondary">Method</dt><dd className="mt-1 font-mono text-xs">hasAccess(address,uint256,bytes32)</dd></div>
        <div><dt className="text-secondary">Controller</dt><dd className="mt-1 break-all font-mono text-xs">{publicDeployment.controller.address}</dd></div>
        <div><dt className="text-secondary">Consumer</dt><dd className="mt-1">Relay Arcade generatePremium</dd></div>
      </dl>
      <div className="mt-6 flex flex-wrap gap-3">
        <button
          type="button"
          className="cta-secondary h-11 px-4 text-sm"
          onClick={() => {
            void navigator.clipboard.writeText(PREMIUM_GENERATION_ID).then(() => {
              setCopied(true);
              window.setTimeout(() => setCopied(false), 1200);
            });
          }}
        >
          {copied ? "Copied" : "Copy permission id"}
        </button>
        <Link to="/console/inspector" className="cta-primary h-11 px-4 text-sm">Check a wallet</Link>
        <Link to="/apps/arcade" className="cta-secondary h-11 px-4 text-sm">Reference app</Link>
        <Link to="/docs/$slug" params={{ slug: "permissions" }} className="cta-secondary h-11 px-4 text-sm">Permission docs</Link>
      </div>
      <div className="mt-8 max-w-3xl">
        <CodeBlock label="Query" code={TYPESCRIPT_EXAMPLE} />
      </div>
    </Page>
  );
}
