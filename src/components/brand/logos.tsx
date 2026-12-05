import { cn } from "@/lib/utils";

const SOURCES = {
  base: "/brands/base.svg",
  ethereum: "/brands/ethereum.svg",
  reactive: "/brands/reactive.png",
  metamask: "/brands/metamask.svg",
  ens: "/brands/ens.svg",
  rabby: "/brands/rabby.svg",
  coinbase: "/brands/coinbase-wallet.svg",
  rainbow: "/brands/rainbow.svg",
  trust: "/brands/trust.svg",
  walletconnect: "/brands/walletconnect.svg",
} as const;

export type LogoName = keyof typeof SOURCES;

export function BrandLogo({
  name,
  label,
  className,
}: {
  name: LogoName;
  label: string;
  className?: string;
}) {
  return (
    <img
      src={SOURCES[name]}
      title={label}
      alt=""
      className={cn("size-8 object-contain", name === "metamask" && "rounded-md bg-white", className)}
      draggable={false}
    />
  );
}

export function LogoLockup({
  name,
  label,
  detail,
}: {
  name: LogoName;
  label: string;
  detail?: string;
}) {
  return (
    <span className="inline-flex items-center gap-3">
      <span className="grid size-11 place-items-center rounded-xl bg-raised">
        <BrandLogo name={name} label={label} className="size-7" />
      </span>
      <span className="min-w-0">
        <span className="block text-sm text-porcelain">{label}</span>
        {detail ? <span className="block text-xs text-secondary">{detail}</span> : null}
      </span>
    </span>
  );
}
