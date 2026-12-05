import { Link } from "@tanstack/react-router";
import { cn } from "@/lib/utils";

/** Optically balanced three-layer pass. Not a ring, not a letterform. */
export function Mark({ className, title }: { className?: string; title?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} role={title ? "img" : "presentation"} aria-hidden={title ? undefined : true} aria-label={title}>
      <rect width="40" height="40" rx="10" fill="#090A0F" />
      <rect x="6.2" y="16.4" width="20.4" height="12.6" rx="2.6" fill="none" stroke="#E15CC2" strokeWidth="1.45" />
      <rect x="9.2" y="13.2" width="20.4" height="12.6" rx="2.6" fill="none" stroke="#3F66ED" strokeWidth="1.45" />
      <rect x="12.2" y="10" width="20.4" height="12.6" rx="2.6" fill="#03F2D8" fillOpacity="0.08" stroke="#03F2D8" strokeWidth="1.6" />
      <path d="M16.2 16.2h8.2" stroke="#F5F7FA" strokeWidth="1.2" strokeLinecap="round" opacity="0.9" />
    </svg>
  );
}

export function Wordmark({
  className,
  to = "/",
  compact = false,
}: {
  className?: string;
  to?: "/" | "/explore" | "/overview";
  compact?: boolean;
}) {
  return (
    <Link to={to} className={cn("inline-flex items-center gap-2.5 text-porcelain", className)} aria-label="relaypass home">
      <Mark className={compact ? "size-8 shrink-0" : "size-10 shrink-0"} />
      <span className={cn("font-display tracking-tight", compact ? "text-lg" : "text-[1.35rem]")}>
        relaypass<span className="text-mint">.</span>
      </span>
    </Link>
  );
}
