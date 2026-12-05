import { useEffect, useRef, useState } from "react";
import { useSwitchChain } from "wagmi";
import { sepolia } from "wagmi/chains";
import { PREMIUM_YIELD, STANDARD_YIELD } from "../domain/config";
import { formatEth } from "../domain/money";
import { readLocalRuntime } from "../config/local-runtime";
import { publicDeployment } from "../config/deployment";
import { Link } from "@tanstack/react-router";
import { CodeBlock, Page } from "../components/product";
import { SOLIDITY_EXAMPLE } from "../lib/integration-examples";
import { Button, Notice } from "../components/ui";
import { useActor } from "../hooks/use-app";
import { useLocalService, usePublicService } from "../hooks/use-local-service";
import { getResourceBalance, previewPremium, previewStandard, type PremiumPreview } from "../services/live-service";

export function ArcadePage() {
  const actor = useActor();
  const local = useLocalService();
  const pub = usePublicService();
  const chainSwitch = useSwitchChain();
  const busy = useRef(false);
  const [chainBalance, setChainBalance] = useState<string | null>(null);
  const [access, setAccess] = useState<boolean | null>(null);
  const [accessLabel, setAccessLabel] = useState("Connect a wallet to read destination access.");
  const [standardQuote, setStandardQuote] = useState<PremiumPreview | null>(null);
  const [premiumQuote, setPremiumQuote] = useState<PremiumPreview | null>(null);
  const [liveNote, setLiveNote] = useState<string | null>(null);
  const [message, setMessage] = useState("Standard generation is open. Premium generation asks AccessController.");

  const refresh = () => {
    if (!pub.ports || !pub.address || !pub.service) return;
    void getResourceBalance(pub.ports, pub.address).then((balance) => setChainBalance(balance.toString())).catch(() => setChainBalance(null));
    void pub.service.hasAccess(pub.address, "etherpass-founders", "resource-generation").then((allowed) => {
      setAccess(allowed);
      setAccessLabel(allowed ? "Destination access is active for this wallet." : "Destination access is not active for this wallet.");
    }).catch(() => {
      setAccess(null);
      setAccessLabel("Destination access could not be read.");
    });
  };

  useEffect(() => {
    refresh();
  }, [pub.ports, pub.address, pub.service]);

  const runLive = (mode: "standard" | "premium") => {
    if (!local.service || !local.address) return;
    if (local.chainId !== sepolia.id) {
      setMessage("Switch the wallet to Ethereum Sepolia before generating crystals.");
      return;
    }
    void local.service.generateResources(local.address, mode).then((result) => {
      setMessage(result.ok ? `On-chain balance ${result.data?.balance}.` : result.message ?? "Generation was not confirmed.");
      if (result.ok && result.data) setChainBalance(String(result.data.balance));
    });
  };

  if (readLocalRuntime()) {
    return (
      <Page title="Relay Arcade" lede="Local integration. These balances come from the destination contract.">
        <p className="text-sm text-secondary" role="status">{message}</p>
        <p className="mt-4 font-display text-6xl" data-testid="crystal-balance">{chainBalance ?? "—"}</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button variant="line" data-testid="generate-standard" onClick={() => runLive("standard")}>Generate {STANDARD_YIELD}</Button>
          <Button variant="mint" data-testid="generate-premium" onClick={() => runLive("premium")}>Premium {PREMIUM_YIELD}</Button>
        </div>
      </Page>
    );
  }

  if (!pub.configured) {
    return (
      <Page title="Relay Arcade">
        <Notice title="Relay Arcade is not configured.">The destination contract address is unset, so this page will not invent a balance.</Notice>
      </Page>
    );
  }

  const approve = (mode: "standard" | "premium") => {
    if (busy.current || !pub.service || !pub.address) return;
    if (pub.chainId !== sepolia.id) {
      setLiveNote("Switch to Ethereum Sepolia before signing.");
      return;
    }
    if (mode === "premium" && access !== true) {
      setLiveNote("Premium generation was not submitted. Destination access is not active.");
      return;
    }
    busy.current = true;
    setLiveNote(mode === "premium" ? "Waiting for wallet approval of generatePremium." : "Waiting for wallet approval of generateStandard.");
    void pub.service.generateResources(pub.address, mode).then((result) => {
      busy.current = false;
      if (!result.ok) {
        setLiveNote(result.message ?? "The transaction was not confirmed.");
        return;
      }
      if (result.data) setChainBalance(String(result.data.balance));
      setLiveNote("Confirmed. The balance was read back from EtherArcade.");
      setStandardQuote(null);
      setPremiumQuote(null);
      refresh();
    });
  };

  const review = (mode: "standard" | "premium") => {
    if (!pub.ports) return;
    if (mode === "premium" && access !== true) {
      setPremiumQuote(null);
      setLiveNote("This wallet is not entitled. Premium was not simulated.");
      return;
    }
    const run = mode === "premium" ? previewPremium(pub.ports) : previewStandard(pub.ports);
    void run.then((next) => {
      if (mode === "premium") setPremiumQuote(next);
      else setStandardQuote(next);
      setLiveNote("Simulation succeeded. Nothing is submitted until you approve it in the wallet.");
    }).catch((error: unknown) => {
      if (mode === "premium") setPremiumQuote(null);
      else setStandardQuote(null);
      setLiveNote(error instanceof Error ? error.message : "The transaction could not be simulated.");
    });
  };

  return (
    <Page title="Relay Arcade" lede="A reference integration. Premium generation is enforced by AccessController. The deployed contract is EtherArcade.">
      <div className="grid items-start gap-10 lg:grid-cols-[1.1fr_0.9fr]">
      <div>
      {!actor.address ? (
        <Notice title="Premium generation is unavailable for this account.">
          Connect a wallet to read a balance or sign a generation. No crystal count is shown before that read.
        </Notice>
      ) : (
        <>
          <p className="font-display text-6xl" data-testid="crystal-balance">{chainBalance ?? "Reading"}</p>
          <p className="mt-2 text-sm text-secondary" data-testid="premium-access">{accessLabel}</p>
          {pub.chainId !== sepolia.id ? (
            <Button
              variant="line"
              className="mt-6"
              disabled={chainSwitch.isPending}
              onClick={() => {
                void chainSwitch.switchChainAsync({ chainId: sepolia.id }).catch(() => setLiveNote("Ethereum Sepolia could not be selected."));
              }}
            >
              Switch to Ethereum Sepolia
            </Button>
          ) : (
            <div className="mt-6 flex flex-wrap gap-3">
              <Button variant="line" data-testid="review-standard" onClick={() => review("standard")}>Review standard generation</Button>
              <Button variant="line" data-testid="review-premium" disabled={access !== true} onClick={() => review("premium")}>Review premium generation</Button>
            </div>
          )}
          {standardQuote ? (
            <Review title="Standard" quote={standardQuote} testId="standard-review" onApprove={() => approve("standard")} approveId="approve-standard" />
          ) : null}
          {premiumQuote && access ? (
            <Review title="Premium" quote={premiumQuote} testId="premium-review" onApprove={() => approve("premium")} approveId="approve-premium" />
          ) : null}
        </>
      )}
      {liveNote ? <p className="mt-4 text-sm text-secondary" role="status">{liveNote}</p> : null}
      <p className="mt-4 text-sm text-secondary">Contract {publicDeployment.arcade.address}. Standard adds {STANDARD_YIELD}. Premium adds {PREMIUM_YIELD} and reverts without access.</p>
      </div>
      <div className="min-w-0">
        <CodeBlock label="The contract checks the caller" code={SOLIDITY_EXAMPLE} />
        <Link to="/docs/$slug" params={{ slug: "reference-app" }} className="mt-4 inline-block text-sm text-porcelain">How this application uses access</Link>
      </div>
      </div>
    </Page>
  );
}

function Review({
  title,
  quote,
  testId,
  onApprove,
  approveId,
}: {
  title: string;
  quote: PremiumPreview;
  testId: string;
  onApprove: () => void;
  approveId: string;
}) {
  return (
    <div className="mt-6">
      <dl className="grid gap-2 text-sm" data-testid={testId}>
        <div><dt className="text-secondary">{title}</dt><dd>{quote.amount.toString()} crystals</dd></div>
        <div><dt className="text-secondary">Estimated fee</dt><dd>{formatEth(quote.feeWei)} ETH · gas {quote.gas.toString()}</dd></div>
        <div><dt className="text-secondary">Balance</dt><dd>{quote.before.toString()} crystals, then {quote.expectedAfter.toString()} if this call succeeds</dd></div>
        <div><dt className="text-secondary">Wallet after fee</dt><dd>{formatEth(quote.walletWei - quote.feeWei)} ETH if nothing else moves</dd></div>
      </dl>
      <Button variant="mint" className="mt-4" data-testid={approveId} onClick={onApprove}>
        Approve {title.toLowerCase()} generation
      </Button>
    </div>
  );
}
