import { Link } from "@tanstack/react-router";
import { useState, type PointerEvent, type ReactNode } from "react";
import type { MembershipProduct } from "../domain/config";
import { chainById } from "../domain/config";
import type { SyncView } from "../domain/engine";
import { formatDuration, formatEth } from "../domain/money";
import { cn } from "@/lib/utils";

export function Page({
  title,
  lede,
  children,
  action,
}: {
  title: string;
  lede?: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="page-gutter mx-auto w-full max-w-6xl pt-8 pb-28 md:pb-16">
      <header className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div className="max-w-2xl">
          <h1 className="font-display text-3xl tracking-tight text-porcelain md:text-4xl">{title}</h1>
          {lede ? <p className="mt-3 text-secondary">{lede}</p> : null}
        </div>
        {action}
      </header>
      {children}
    </div>
  );
}

export function SpectralPass({ label = "Origin · Reactive · Destination", quiet = false, className }: { label?: string; quiet?: boolean; className?: string }) {
  return (
    <div className={cn("spectral-pass", quiet && "is-quiet", className)} aria-hidden="true">
      <span className="spectral-pass-layer back" />
      <span className="spectral-pass-layer mid" />
      <span className="spectral-pass-layer front">
        <span className="spectral-pass-mark">etherpass.</span>
        <span className="spectral-pass-meta">{label}</span>
      </span>
    </div>
  );
}

export function PassArt({ appearance, name }: { appearance: MembershipProduct["appearance"]; name: string }) {
  return <SpectralPass label={name} quiet={appearance === "graphite"} className="h-40" />;
}

export function PassCard({
  product,
  status,
  testId,
}: {
  product: MembershipProduct;
  status?: string;
  testId?: string;
}) {
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const move = (event: PointerEvent<HTMLAnchorElement>) => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const px = (event.clientX - rect.left) / rect.width - 0.5;
    const py = (event.clientY - rect.top) / rect.height - 0.5;
    setTilt({ x: py * -4, y: px * 5 });
  };
  return (
    <Link
      to="/passes/$passId"
      params={{ passId: product.id }}
      data-testid={testId}
      onPointerMove={move}
      onPointerLeave={() => setTilt({ x: 0, y: 0 })}
      className="block rounded-lg focus-visible:outline-mint"
      style={{ transform: `perspective(900px) rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`, transition: "transform 180ms ease" }}
    >
      <article className="rounded-lg border border-line bg-surface p-4">
        <PassArt appearance={product.appearance} name={product.name} />
        <div className="mt-4 flex items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl text-porcelain">{product.name}</h2>
            <p className="mt-1 text-sm text-secondary">{product.category}</p>
          </div>
          <p className="font-mono text-sm text-porcelain">{formatEth(product.priceWei)} ETH</p>
        </div>
        <p className="mt-3 line-clamp-3 text-sm text-secondary">{product.description}</p>
        <p className="mt-4 text-sm text-porcelain">
          {formatDuration(product.durationSeconds)} · {chainById(product.originChainId)?.short}
          {status ? ` · ${status}` : ""}
        </p>
      </article>
    </Link>
  );
}

const copy: Record<string, string> = {
  none: "Not recorded",
  recorded: "Origin membership recorded",
  expired: "Origin membership expired",
  revoked: "Origin membership revoked",
  idle: "Waiting",
  pending: "Pending",
  delayed: "Delayed",
  failed: "Failed",
  confirmed: "Confirmed",
};

export function SyncRail({ view }: { view: SyncView }) {
  const steps = [
    { key: "origin", name: "Base Sepolia", role: "Origin", state: view.origin },
    { key: "omni", name: "Reactive Omni", role: "Coordination", state: view.coordination },
    { key: "dest", name: "Ethereum Sepolia", role: "Destination", state: view.destination },
  ];
  return (
    <div>
      <ol className="grid gap-3 md:grid-cols-3">
        {steps.map((step) => (
          <li key={step.key} className="rounded-md border border-line bg-obsidian px-4 py-3" data-testid={`sync-${step.key}`}>
            <p className="text-sm text-secondary">{step.role}</p>
            <p className="mt-1 font-medium text-porcelain">{step.name}</p>
            <p className="mt-2 text-sm text-porcelain" data-testid={step.key === "dest" ? "sync-destination" : undefined}>
              {copy[step.state] ?? step.state}
            </p>
          </li>
        ))}
      </ol>
      <p className="mt-3 text-sm text-secondary">
        Origin payment and destination access are separate. A recorded purchase does not activate access by itself.
      </p>
    </div>
  );
}

export function CodeBlock({ code, label }: { code: string; label: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="max-w-full overflow-hidden rounded-lg border border-line bg-obsidian">
      <div className="flex items-center justify-between border-b border-line px-4 py-2">
        <p className="font-mono text-xs text-secondary">{label}</p>
        <button
          type="button"
          className="h-9 rounded-md px-3 text-sm text-porcelain hover:bg-raised"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(code);
              setCopied(true);
              window.setTimeout(() => setCopied(false), 1600);
            } catch {
              setCopied(false);
            }
          }}
        >
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre className="overflow-x-auto p-4 font-mono text-sm leading-6 text-porcelain">
        <code>{code}</code>
      </pre>
    </div>
  );
}
