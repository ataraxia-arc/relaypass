import { Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { DEMO_ISSUER, PERMISSIONS, type Appearance, type Category } from "../domain/config";
import { deriveMembershipStatus, syncView, type MembershipDraft } from "../domain/engine";
import { formatDuration, formatEth, parseEthToWei } from "../domain/money";
import { CANONICAL } from "../config/deployment";
import { validateDraft, type DraftInput } from "../domain/validate";
import { Page, PassArt } from "../components/product";
import { Button, ConfirmDialog, Notice, Select, TextArea, TextInput } from "../components/ui";
import { useActor, useNow } from "../hooks/use-app";
import { useLocalService, usePublicService } from "../hooks/use-local-service";
import { previewOriginCall, previewWithdraw, readProceeds, setPassPrice, setPassSale, withdrawProceeds } from "../services/live-service";
import { useSession } from "../stores/session";
import { useDemoStore } from "../stores/demo-store";

type DraftField = "name" | "description" | "price" | "duration" | "permissions";

function issuesForField(issues: string[], field: DraftField) {
  return issues.filter((issue) => {
    if (field === "name") return /^(Name must|Name needs|A membership with this name)/.test(issue);
    if (field === "description") return issue.startsWith("Description must");
    if (field === "price") return issue.startsWith("Price must") || issue.startsWith("Enter a price");
    if (field === "duration") return issue.startsWith("Duration ");
    return /permission/i.test(issue);
  });
}

function isFieldIssue(issue: string) {
  const fields: DraftField[] = ["name", "description", "price", "duration", "permissions"];
  return fields.some((field) => issuesForField([issue], field).length > 0);
}

function FieldIssues({ id, issues }: { id: string; issues: string[] }) {
  if (issues.length === 0) return null;
  return (
    <span id={id} role="alert" className="text-sm text-pink">
      {issues.join(" ")}
    </span>
  );
}

function PublicStudio() {
  const actor = useActor();
  const pub = usePublicService();
  const [product, setProduct] = useState<string>("Reading Founders from Base Sepolia.");
  const [issuer, setIssuer] = useState<string | null>(null);
  const [proceeds, setProceeds] = useState<string | null>(null);
  const [review, setReview] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [lookup, setLookup] = useState("");
  const [inspection, setInspection] = useState<string | null>(null);
  const [saleOn, setSaleOn] = useState<boolean | null>(null);
  const [priceInput, setPriceInput] = useState("");
  const [priceReady, setPriceReady] = useState(false);
  const [saleReady, setSaleReady] = useState(false);

  useEffect(() => {
    if (!pub.service) return;
    let cancelled = false;
    void pub.service.getProduct("etherpass-founders").then((item) => {
      if (cancelled || !item) return;
      setIssuer(item.issuer);
      setSaleOn(item.published);
      setProduct(`${formatEth(item.priceWei)} ETH · ${formatDuration(item.durationSeconds)} · sale ${item.published ? "enabled" : "paused"}`);
    }).catch(() => {
      if (!cancelled) setProduct("The registry could not be read.");
    });
    return () => {
      cancelled = true;
    };
  }, [pub.service]);

  useEffect(() => {
    if (!pub.ports || !actor.address) return;
    let cancelled = false;
    void readProceeds(pub.ports, actor.address).then((amount) => {
      if (!cancelled) setProceeds(`${formatEth(amount)} ETH`);
    }).catch(() => {
      if (!cancelled) setProceeds(null);
    });
    return () => {
      cancelled = true;
    };
  }, [pub.ports, actor.address]);

  return (
    <Page title="Studio" lede="Issuer tools read the deployed registry. The contract, not this page, decides who can withdraw.">
      <Notice title="Founders is the configured product.">
        {product} Creating another pass is not offered here. The coordinator only synchronizes Founders.
      </Notice>
      <dl className="mt-6 grid gap-3 text-sm">
        <div className="flex justify-between gap-4"><dt className="text-secondary">On-chain issuer</dt><dd className="break-all font-mono text-xs">{issuer ?? "unread"}</dd></div>
        <div className="flex justify-between gap-4"><dt className="text-secondary">Proceeds of the connected wallet</dt><dd>{actor.address ? proceeds ?? "Reading" : "Connect the issuer wallet"}</dd></div>
      </dl>
      <p className="mt-4 text-sm text-secondary">Revocation and resync stay unsigned. Each one needs a callback. Price and sale changes do not, and the contract still rejects every wallet that is not the issuer.</p>
      {actor.address ? (
        <div className="mt-4 flex flex-wrap gap-3">
          <Button
            variant="line"
            onClick={() => {
              if (!pub.ports) return;
              setReview(null);
              void previewWithdraw(pub.ports).then((next) => {
                setReview(`${formatEth(next.amount)} ETH · estimated fee ${formatEth(next.feeWei)} ETH`);
                setNote("Simulation succeeded. Nothing moves until you approve the withdrawal.");
              }).catch((error: unknown) => {
                setNote(error instanceof Error ? error.message : "Withdrawal could not be simulated.");
              });
            }}
          >
            Review withdrawal
          </Button>
          <Button
            variant="mint"
            disabled={!review}
            onClick={() => {
              if (!pub.ports || !review) return;
              setNote("Waiting for wallet approval.");
              void previewWithdraw(pub.ports).then(async (next) => {
                const result = await withdrawProceeds(pub.ports!, next.amount);
                setNote(result.ok ? `Withdrawal confirmed ${result.data?.operationId}` : result.message ?? "Withdrawal was not confirmed.");
                if (result.ok) {
                  setProceeds("0 ETH");
                  setReview(null);
                }
              }).catch((error: unknown) => {
                setNote(error instanceof Error ? error.message : "Withdrawal could not be simulated.");
              });
            }}
          >
            Withdraw proceeds
          </Button>
        </div>
      ) : null}
      {review ? <p className="mt-4 text-sm text-secondary">{review}</p> : null}
      <div className="mt-8 grid max-w-xl gap-3">
        <h2 className="font-display text-2xl">Product</h2>
        <p className="text-sm text-secondary">Price and sale changes are issuer-only and do not ask Reactive for a callback. Another pass cannot become destination access: the coordinator and AccessController accept Founders only.</p>
        <TextInput aria-label="Next price in test ETH" value={priceInput} onChange={(event) => { setPriceInput(event.target.value); setPriceReady(false); }} placeholder="0.001" />
        <div className="flex flex-wrap gap-3">
          <Button variant="line" onClick={() => {
            if (!pub.ports) return;
            const wei = parseEthToWei(priceInput);
            if (wei === null) {
              setNote("Enter a price greater than zero, with at most 6 decimal places.");
              return;
            }
            void previewOriginCall(pub.ports, "setPrice", [CANONICAL.foundersPassId, wei], 0n).then((next) => {
              setPriceReady(true);
              setNote(`Price change simulated. Estimated fee ${formatEth(next.feeWei)} test ETH. Nothing was submitted.`);
            }).catch((error: unknown) => {
              setPriceReady(false);
              setNote(error instanceof Error ? error.message : "The price change was rejected by the contract.");
            });
          }}>Review price</Button>
          {priceReady ? (
            <Button variant="mint" onClick={() => {
              if (!pub.ports) return;
              const wei = parseEthToWei(priceInput);
              if (wei === null) return;
              setNote("Waiting for wallet approval of the new price.");
              void setPassPrice(pub.ports, wei).then((result) => {
                setPriceReady(false);
                setNote(result.ok ? "Price updated on Base Sepolia." : result.message ?? "The price was not changed.");
              });
            }}>Change price</Button>
          ) : null}
          <Button variant="line" disabled={saleOn === null} onClick={() => {
            if (!pub.ports || saleOn === null) return;
            void previewOriginCall(pub.ports, "setSaleEnabled", [CANONICAL.foundersPassId, !saleOn], 0n).then((next) => {
              setSaleReady(true);
              setNote(`${saleOn ? "Pausing" : "Reopening"} sales simulated. Estimated fee ${formatEth(next.feeWei)} test ETH. Nothing was submitted.`);
            }).catch((error: unknown) => {
              setSaleReady(false);
              setNote(error instanceof Error ? error.message : "The sale change was rejected. Only the issuer can sign it.");
            });
          }}>{saleOn === false ? "Review reopen" : "Review pause"}</Button>
          {saleReady && saleOn !== null ? (
            <Button variant="mint" onClick={() => {
              if (!pub.ports || saleOn === null) return;
              const next = !saleOn;
              setNote("Waiting for wallet approval of the sale change.");
              void setPassSale(pub.ports, next).then((result) => {
                setSaleReady(false);
                if (result.ok) setSaleOn(next);
                setNote(result.ok ? (next ? "Sales are enabled on-chain." : "New sales are paused on-chain. Existing memberships are unchanged. Renewal does not use this flag.") : result.message ?? "The sale was not changed.");
              });
            }}>{saleOn ? "Pause new sales" : "Reopen sales"}</Button>
          ) : null}
        </div>
      </div>
      <form
        className="mt-8 grid max-w-xl gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          if (!pub.service || !lookup.startsWith("0x") || lookup.length !== 42) {
            setInspection("Enter a member address.");
            return;
          }
          const member = lookup as `0x${string}`;
          setInspection("Reading membership.");
          void Promise.all([
            pub.service.getMembership(member, "etherpass-founders"),
            pub.service.hasAccess(member, "etherpass-founders", "resource-generation"),
          ]).then(([membership, allowed]) => {
            if (!membership) {
              setInspection(allowed ? "No origin membership. Destination access returned true." : "No Founders membership. Destination access is false.");
              return;
            }
            const standing = membership.active && membership.expiresAt > Date.now() ? "active" : membership.active ? "expired" : "revoked";
            setInspection(`Origin ${standing}. Version ${membership.version}. Expires ${new Date(membership.expiresAt).toISOString()}. Destination access is ${allowed ? "active" : "not active"}.`);
          }).catch(() => setInspection("The membership could not be read."));
        }}
      >
        <TextInput aria-label="Member address" value={lookup} onChange={(event) => setLookup(event.target.value)} placeholder="0x" />
        <Button variant="line" type="submit">Look up member</Button>
      </form>
      {inspection ? <p className="mt-4 text-sm text-secondary">{inspection}</p> : null}
      {note ? <p className="mt-4 text-sm text-secondary" role="status">{note}</p> : null}
    </Page>
  );
}

export function StudioPage() {
  const actor = useActor();
  const catalog = useDemoStore((state) => state.products);
  const products = catalog.filter((item) => item.issuer === DEMO_ISSUER);
  const memberships = useDemoStore((state) => state.memberships);
  const operations = useDemoStore((state) => state.operations);
  const drafts = useDemoStore((state) => state.drafts);
  const local = useLocalService();
  const [subject, setSubject] = useState("");
  const [liveMessage, setLiveMessage] = useState<string | null>(null);
  const [inspection, setInspection] = useState<string | null>(null);
  const [proceedsLabel, setProceedsLabel] = useState<string | null>(null);
  const [confirmRevoke, setConfirmRevoke] = useState(false);
  if (!actor.ready) {
    return <Page title="Studio" lede="Reading the registry.">{null}</Page>;
  }
  if (actor.mode === "live" && local.runtime) {
    const runtime = local.runtime;
    const issuer = Boolean(local.address && local.address.toLowerCase() === runtime.issuer.toLowerCase());
    const inspect = async () => {
      if (!local.service || !subject.startsWith("0x")) {
        setInspection("Enter the member address to inspect.");
        return;
      }
      const member = subject as `0x${string}`;
      try {
        const membership = await local.service.getMembership(member, "etherpass-founders");
        let access = "destination access is unverified";
        try {
          const allowed = await local.service.hasAccess(member, "etherpass-founders", "resource-generation");
          access = allowed ? "destination access is active" : "destination access is not active";
        } catch {
          access = "destination access is unverified";
        }
        setInspection(
          membership
            ? `Origin version ${membership.version}, ${membership.revoked ? "revoked" : "active"}. ${access}. The destination stays authoritative until the callback.`
            : `No origin membership. ${access}.`,
        );
      } catch (error) {
        setInspection(error instanceof Error ? error.message : "The membership could not be read.");
      }
    };
    const act = async (kind: "revoke" | "resync") => {
      if (!local.service || !local.address || !issuer || !subject.startsWith("0x")) return;
      const result = kind === "revoke"
        ? await local.service.revokePass(local.address, subject as `0x${string}`, "etherpass-founders")
        : await local.service.resyncMembership(local.address, subject as `0x${string}`, "etherpass-founders");
      setLiveMessage(result.ok ? `Confirmed ${result.data?.operationId}` : result.message ?? "The transaction was not confirmed.");
      if (result.ok) await inspect();
    };
    return (
      <Page title="Studio" lede="Local integration. Issuer authority comes from the registry, not a demonstration switch.">
        <Notice title={issuer ? "This wallet is the Founders issuer." : "This wallet is not the issuer."}>
          Publication of new passes is not a contract method. Revocation, resync, and proceeds withdrawal are. Destination revocation stays pending until the callback.
        </Notice>
        <label className="mt-4 grid gap-1 text-sm text-secondary">
          Member
          <TextInput data-testid="issuer-member" value={subject} onChange={(event) => setSubject(event.target.value)} placeholder="0x" />
        </label>
        <div className="mt-4 flex flex-wrap gap-3">
          <Button variant="line" data-testid="issuer-inspect" onClick={() => void inspect()}>Inspect member</Button>
          <Button variant="line" data-testid="issuer-revoke" disabled={!issuer} onClick={() => setConfirmRevoke(true)}>Revoke membership</Button>
          <Button variant="line" data-testid="issuer-resync" disabled={!issuer} onClick={() => void act("resync")}>Resync membership</Button>
          <Button
            variant="line"
            data-testid="issuer-proceeds"
            disabled={!issuer || !local.ports}
            onClick={() => {
              if (!local.ports) return;
              void readProceeds(local.ports, runtime.issuer).then(
                (amount) => setProceedsLabel(`${formatEth(amount)} ETH`),
                () => setProceedsLabel("Proceeds could not be read."),
              );
            }}
          >
            Read proceeds
          </Button>
          <Button
            variant="line"
            data-testid="issuer-withdraw"
            disabled={!issuer || !local.ports}
            onClick={() => {
              if (!local.ports) return;
              void readProceeds(local.ports, runtime.issuer).then(async (amount) => {
                if (amount === 0n) {
                  setLiveMessage("There are no proceeds to withdraw.");
                  return;
                }
                const result = await withdrawProceeds(local.ports!, amount);
                setLiveMessage(result.ok ? `Withdrawal confirmed ${result.data?.operationId}` : result.message ?? "Withdrawal was not confirmed.");
                if (result.ok) setProceedsLabel("0 ETH");
              });
            }}
          >
            Withdraw proceeds
          </Button>
        </div>
        {proceedsLabel ? <p className="mt-4 text-sm text-secondary" data-testid="issuer-proceeds-value">{proceedsLabel}</p> : null}
        {inspection ? <p className="mt-4 text-sm text-secondary" data-testid="issuer-inspection">{inspection}</p> : null}
        {liveMessage ? <p className="mt-4 text-sm text-secondary" role="status" data-testid="issuer-result">{liveMessage}</p> : null}
        <ConfirmDialog
          open={confirmRevoke}
          title="Revoke membership?"
          body="Origin revocation is recorded now. Destination access remains until the callback. This does not delete crystals already generated."
          confirmLabel="Revoke"
          onOpenChange={setConfirmRevoke}
          onConfirm={() => void act("revoke")}
        />
      </Page>
    );
  }
  if (actor.mode === "live") {
    return <PublicStudio />;
  }
  if (!actor.isIssuer) {
    return (
      <Page title="Studio">
        <Notice title="Issuer tools use the demonstration issuer identity.">
          <button type="button" className="text-porcelain" onClick={() => useSession.getState().setDemoIdentity("issuer")}>
            Switch to demo issuer
          </button>
        </Notice>
      </Page>
    );
  }
  const members = new Set(memberships.map((item) => item.member)).size;
  return (
    <Page title="Studio" lede="Counts come from the demonstration records on this browser. There is no revenue figure because none was collected on-chain.">
      <dl className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-lg border border-line p-4">
          <dt className="text-sm text-secondary">Published memberships</dt>
          <dd className="font-display text-4xl">{products.length}</dd>
        </div>
        <div className="rounded-lg border border-line p-4">
          <dt className="text-sm text-secondary">Member records</dt>
          <dd className="font-display text-4xl">{members}</dd>
        </div>
        <div className="rounded-lg border border-line p-4">
          <dt className="text-sm text-secondary">Drafts</dt>
          <dd className="font-display text-4xl">{drafts.length}</dd>
        </div>
      </dl>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link to="/studio/builder" className="inline-flex h-11 items-center rounded-md bg-mint px-4 text-sm font-medium text-obsidian">
          Open builder
        </Link>
        <Link to="/studio/members" data-testid="studio-members" className="inline-flex h-11 items-center rounded-md border border-line px-4 text-sm">
          Membership administration
        </Link>
      </div>
      <h2 className="mt-10 font-display text-2xl">Recent operations</h2>
      <ul className="mt-3 divide-y divide-line">
        {operations.slice(0, 6).map((item) => (
          <li key={item.id} className="py-3 text-sm text-secondary">
            {item.detail}
          </li>
        ))}
        {operations.length === 0 ? <li className="py-3 text-sm text-secondary">No operations yet.</li> : null}
      </ul>
    </Page>
  );
}

const emptyDraft = (): DraftInput => ({
  name: "",
  description: "",
  category: "Gaming",
  priceEth: "0.001",
  durationDays: 30,
  originChainId: 84532,
  destinationChainId: 11155111,
  permissionIds: ["resource-generation"],
  appearance: "spectral",
});

export function BuilderPage() {
  const actor = useActor();
  const drafts = useDemoStore((state) => state.drafts);
  const products = useDemoStore((state) => state.products);
  const [draftId, setDraftId] = useState<string | null>(null);
  const [input, setInput] = useState<DraftInput>(emptyDraft);
  const [message, setMessage] = useState<string | null>(null);
  const [attempted, setAttempted] = useState(false);
  const issues = useMemo(() => {
    const result = validateDraft(input, products.map((product) => product.id), { publishing: false });
    return result.ok ? [] : result.issues;
  }, [input, products]);

  if (actor.mode !== "demo" || !actor.isIssuer) {
    return (
      <Page title="Builder">
        <Notice title="The pass builder is not part of the public registry." />
      </Page>
    );
  }

  const patch = (partial: Partial<DraftInput>) => setInput((current) => ({ ...current, ...partial }));
  const load = (draft: MembershipDraft) => {
    setDraftId(draft.id);
    setInput({
      name: draft.name,
      description: draft.description,
      category: draft.category,
      priceEth: draft.priceEth,
      durationDays: draft.durationDays,
      originChainId: draft.originChainId,
      destinationChainId: draft.destinationChainId,
      permissionIds: draft.permissionIds,
      appearance: draft.appearance,
    });
  };

  return (
    <Page title="Pass builder" lede="Publishing adds the membership to the demonstration catalog. It does not deploy a contract.">
      <div className="grid gap-8 lg:grid-cols-2">
        <form
          className="grid gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            setAttempted(true);
            const result = useDemoStore.getState().saveDraft(DEMO_ISSUER, draftId, input);
            if (!result.ok) setMessage(issues.includes(result.message) ? null : result.message);
            else {
              setDraftId(result.data.draft.id);
              setMessage("Draft saved in this browser.");
            }
          }}
        >
          <label className="grid gap-1 text-sm text-secondary">
            Name
            <TextInput
              value={input.name}
              aria-invalid={attempted && issuesForField(issues, "name").length > 0}
              aria-describedby={attempted && issuesForField(issues, "name").length > 0 ? "draft-name-error" : undefined}
              onChange={(event) => patch({ name: event.target.value })}
            />
            <FieldIssues id="draft-name-error" issues={attempted ? issuesForField(issues, "name") : []} />
          </label>
          <label className="grid gap-1 text-sm text-secondary">
            Description
            <TextArea
              value={input.description}
              aria-invalid={attempted && issuesForField(issues, "description").length > 0}
              aria-describedby={
                attempted && issuesForField(issues, "description").length > 0 ? "draft-description-error" : undefined
              }
              onChange={(event) => patch({ description: event.target.value })}
            />
            <FieldIssues id="draft-description-error" issues={attempted ? issuesForField(issues, "description") : []} />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="grid gap-1 text-sm text-secondary">
              Category
              <Select value={input.category} onChange={(event) => patch({ category: event.target.value as Category })}>
                {(["Gaming", "Creators", "Applications", "Ecosystems"] as Category[]).map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </Select>
            </label>
            <label className="grid gap-1 text-sm text-secondary">
              Appearance
              <Select value={input.appearance} onChange={(event) => patch({ appearance: event.target.value as Appearance })}>
                <option value="spectral">Spectral</option>
                <option value="mint">Mint</option>
                <option value="graphite">Graphite</option>
              </Select>
            </label>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="grid gap-1 text-sm text-secondary">
              Price (test ETH)
              <TextInput
                value={input.priceEth}
                aria-invalid={attempted && issuesForField(issues, "price").length > 0}
                aria-describedby={attempted && issuesForField(issues, "price").length > 0 ? "draft-price-error" : undefined}
                onChange={(event) => patch({ priceEth: event.target.value })}
              />
              <FieldIssues id="draft-price-error" issues={attempted ? issuesForField(issues, "price") : []} />
            </label>
            <label className="grid gap-1 text-sm text-secondary">
              Duration (days)
              <TextInput
                type="number"
                min={1}
                max={365}
                value={input.durationDays}
                aria-invalid={attempted && issuesForField(issues, "duration").length > 0}
                aria-describedby={attempted && issuesForField(issues, "duration").length > 0 ? "draft-duration-error" : undefined}
                onChange={(event) => patch({ durationDays: Number(event.target.value) })}
              />
              <FieldIssues id="draft-duration-error" issues={attempted ? issuesForField(issues, "duration") : []} />
            </label>
          </div>
          <fieldset
            className="grid gap-2"
            aria-describedby={attempted && issuesForField(issues, "permissions").length > 0 ? "draft-permission-error" : undefined}
          >
            <legend className="text-sm text-secondary">Permissions</legend>
            {PERMISSIONS.map((permission) => (
              <label key={permission.id} className="flex items-start gap-2 text-sm">
                <input
                  type="checkbox"
                  className="mt-1"
                  checked={input.permissionIds.includes(permission.id)}
                  onChange={(event) => {
                    const next = event.target.checked
                      ? [...input.permissionIds, permission.id]
                      : input.permissionIds.filter((id) => id !== permission.id);
                    patch({ permissionIds: next });
                  }}
                />
                <span>
                  <span className="text-porcelain">{permission.name}</span>
                  <span className="mt-0.5 block text-secondary">{permission.simulated ? "Simulated and usable." : "Conceptual only."}</span>
                </span>
              </label>
            ))}
          </fieldset>
          <FieldIssues id="draft-permission-error" issues={attempted ? issuesForField(issues, "permissions") : []} />
          {attempted && issues.some((issue) => !isFieldIssue(issue)) ? (
            <ul className="text-sm text-pink" role="alert">
              {issues.filter((issue) => !isFieldIssue(issue)).map((issue) => (
                <li key={issue}>{issue}</li>
              ))}
            </ul>
          ) : null}
          {attempted && issues.length > 0 ? (
            <p className="text-sm text-secondary" role="status">
              Correct the highlighted fields, then save the draft again.
            </p>
          ) : null}
          {message ? (
            <p className="text-sm text-secondary" role="status">
              {message}
            </p>
          ) : null}
          <div className="flex flex-wrap gap-2">
            <Button type="submit" variant="solid">
              Save draft
            </Button>
            <Button
              type="button"
              variant="mint"
              onClick={() => {
                if (!draftId) {
                  setMessage("Save the draft before publishing.");
                  return;
                }
                const result = useDemoStore.getState().publishDraft(DEMO_ISSUER, draftId);
                setMessage(
                  result.ok
                    ? "Published to the demonstration catalog. No contract was deployed."
                    : issues.includes(result.message)
                      ? null
                      : result.message,
                );
                if (result.ok) {
                  setDraftId(null);
                  setInput(emptyDraft());
                  setAttempted(false);
                }
              }}
            >
              Publish to demo catalog
            </Button>
            <Button
              type="button"
              variant="line"
              onClick={() => {
                const blob = new Blob([JSON.stringify(input, null, 2)], { type: "application/json" });
                const url = URL.createObjectURL(blob);
                const anchor = document.createElement("a");
                anchor.href = url;
                anchor.download = "etherpass-draft.json";
                anchor.click();
                URL.revokeObjectURL(url);
              }}
            >
              Export JSON
            </Button>
          </div>
        </form>
        <div>
          <PassArt appearance={input.appearance} name={input.name || "Untitled pass"} />
          <p className="mt-4 text-sm text-secondary">{input.description || "Description appears here."}</p>
          <h2 className="mt-8 font-display text-2xl">Drafts</h2>
          <ul className="mt-3 grid gap-2">
            {drafts.map((draft) => (
              <li key={draft.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-line px-3 py-2">
                <button type="button" className="text-left text-sm text-porcelain" onClick={() => load(draft)}>
                  {draft.name}
                </button>
                <span className="flex gap-2">
                  <button
                    type="button"
                    className="text-sm text-secondary"
                    onClick={() => useDemoStore.getState().duplicateDraft(DEMO_ISSUER, draft.id)}
                  >
                    Duplicate
                  </button>
                  <button
                    type="button"
                    className="text-sm text-secondary"
                    onClick={() => {
                      useDemoStore.getState().deleteDraft(DEMO_ISSUER, draft.id);
                      if (draftId === draft.id) {
                        setDraftId(null);
                        setInput(emptyDraft());
                      }
                    }}
                  >
                    Delete
                  </button>
                </span>
              </li>
            ))}
            {drafts.length === 0 ? <li className="text-sm text-secondary">No drafts saved.</li> : null}
          </ul>
        </div>
      </div>
    </Page>
  );
}

export function MembersPage() {
  const actor = useActor();
  const now = useNow();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [pending, setPending] = useState<{ member: string; passId: string } | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const products = useDemoStore((state) => state.products);
  const memberships = useDemoStore((state) => state.memberships);
  const snapshot = useDemoStore();

  if (!actor.isIssuer || actor.mode !== "demo") {
    return (
      <Page title="Members">
        <Notice title="Member administration is not available on the public registry." />
      </Page>
    );
  }

  const ownedIds = new Set(products.filter((product) => product.issuer === actor.address).map((product) => product.id));
  const rows = memberships.filter((membership) => {
    if (!ownedIds.has(membership.passId)) return false;
    if (!membership.member.toLowerCase().includes(query.trim().toLowerCase())) return false;
    const current = deriveMembershipStatus(membership, now);
    return status === "all" || current === status;
  });

  return (
    <Page title="Members" lede="Revocation updates origin state immediately and destination access only after synchronization.">
      {note ? <p className="mb-4 text-sm text-secondary">{note}</p> : null}
      <div className="mb-4 grid gap-3 md:grid-cols-2">
        <TextInput value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search wallet or demo identity" aria-label="Search members" />
        <Select value={status} onChange={(event) => setStatus(event.target.value)} aria-label="Filter status">
          <option value="all">All statuses</option>
          <option value="active">Active</option>
          <option value="expired">Expired</option>
          <option value="revoked">Revoked</option>
        </Select>
      </div>
      <div className="scroll-x">
        <table className="w-full min-w-[40rem] text-left text-sm">
          <thead className="text-secondary">
            <tr>
              <th className="py-2 font-medium">Member</th>
              <th className="py-2 font-medium">Pass</th>
              <th className="py-2 font-medium">Status</th>
              <th className="py-2 font-medium">Destination</th>
              <th className="py-2 font-medium">Action</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((membership) => {
              const view = syncView(snapshot, membership.member, membership.passId, now);
              const current = deriveMembershipStatus(membership, now);
              return (
                <tr key={`${membership.member}-${membership.passId}`} className="border-t border-line">
                  <td className="py-3 font-mono">{membership.member}</td>
                  <td className="py-3">{products.find((product) => product.id === membership.passId)?.name}</td>
                  <td className="py-3">{current}</td>
                  <td className="py-3">{view.destination}</td>
                  <td className="py-3">
                    <button
                      type="button"
                      className="h-10 rounded-md border border-line px-3 disabled:opacity-40"
                      disabled={current === "revoked"}
                      data-testid="revoke-open"
                      onClick={() => setPending({ member: membership.member, passId: membership.passId })}
                    >
                      Revoke
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {rows.length === 0 ? <p className="py-6 text-sm text-secondary">No member records match.</p> : null}
      </div>
      <ConfirmDialog
        open={Boolean(pending)}
        title="Revoke membership?"
        body="Origin revocation is recorded now. Destination access remains until synchronization finishes. This cannot be renewed afterward."
        confirmLabel="Revoke"
        onOpenChange={(open) => {
          if (!open) setPending(null);
        }}
        onConfirm={() => {
          if (!pending || !actor.address) return;
          const result = useDemoStore.getState().revoke(actor.address, pending.member as `0x${string}`, pending.passId);
          setNote(result.ok ? "Revocation recorded. Destination denial is pending synchronization." : result.message);
        }}
      />
      <p className="mt-6 text-sm text-secondary">Seed prices stay in the catalog. Example: Founders is {formatEth(products[0]?.priceWei ?? 0n)} test ETH.</p>
    </Page>
  );
}
