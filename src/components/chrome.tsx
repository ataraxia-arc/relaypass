import { useEffect, useState, type ReactNode } from "react";
import { Link, Outlet, useRouterState } from "@tanstack/react-router";
import { BookOpen, Fingerprint, LayoutDashboard, Menu, ScrollText, Ticket, Waypoints, X } from "lucide-react";
import { useDemoClock } from "../hooks/use-app";
import { Wordmark } from "./brand/mark";
import { WalletMenu } from "./wallet-menu";

const PRIMARY = [
  { to: "/console", label: "Overview", icon: LayoutDashboard },
  { to: "/console/inspector", label: "Access", icon: Fingerprint },
  { to: "/console/memberships", label: "Memberships", icon: Ticket },
  { to: "/console/contracts", label: "Contracts", icon: ScrollText },
] as const;

const MORE = [
  { to: "/console/activity", label: "Activity", icon: Waypoints },
  { to: "/apps/arcade", label: "Reference", icon: BookOpen },
  { to: "/docs", label: "Docs", icon: BookOpen },
] as const;

const TITLES: Array<[string, string]> = [
  ["/apps/arcade", "Ether Arcade"],
  ["/examples", "Reference"],
  ["/checkout", "Checkout"],
  ["/console/memberships", "Memberships"],
  ["/console/permissions", "Permissions"],
  ["/console/inspector", "Access"],
  ["/console/contracts", "Contracts"],
  ["/console/activity", "Activity"],
  ["/console/settings", "Settings"],
  ["/console", "Console"],
];

type NavTo = (typeof PRIMARY)[number]["to"] | (typeof MORE)[number]["to"];

function isActive(path: string, to: NavTo) {
  if (to === "/console") return path === "/console";
  if (to === "/docs") return path === "/docs" || path.startsWith("/docs/");
  return path === to || path.startsWith(`${to}/`);
}

function NavLink({ to, label, icon: Icon, path, onClick, compact = false }: { to: NavTo; label: string; icon: typeof LayoutDashboard; path: string; onClick?: () => void; compact?: boolean }) {
  const active = isActive(path, to);
  return (
    <Link
      to={to}
      onClick={onClick}
      preload="intent"
      aria-current={active ? "page" : undefined}
      aria-label={label}
      draggable={false}
      title={label}
      className={
        active
          ? "nav-link flex min-h-11 items-center gap-3 rounded-xl bg-raised px-3 text-sm text-porcelain"
          : "nav-link flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm text-secondary hover:bg-raised/60 hover:text-porcelain"
      }
    >
      <Icon className="size-4 shrink-0" aria-hidden="true" />
      {compact ? null : label}
    </Link>
  );
}

export function AppShell() {
  useDemoClock();
  const [more, setMore] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const path = useRouterState({ select: (state) => state.location.pathname });
  const title = TITLES.find(([prefix]) => path === prefix || path.startsWith(`${prefix}/`))?.[1] ?? "EtherPass";
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [path]);
  return (
    <div className={collapsed ? "min-h-screen md:grid md:grid-cols-[4.5rem_1fr]" : "min-h-screen md:grid md:grid-cols-[15.5rem_1fr]"}>
      <aside className="hidden border-r border-line md:flex md:flex-col md:px-3 md:py-5">
        {collapsed ? <Link to="/" className="mx-auto" aria-label="etherpass home"><span className="font-display text-mint">ep.</span></Link> : <Wordmark />}
        <button type="button" className="mt-4 hidden size-9 items-center justify-center rounded-lg text-secondary hover:text-porcelain md:flex" aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} onClick={() => setCollapsed((value) => !value)}>
          {collapsed ? "»" : "«"}
        </button>
        <nav className="mt-6 grid gap-1" aria-label="Console">
          {PRIMARY.map((item) => (
            <NavLink key={item.to} {...item} path={path} compact={collapsed} />
          ))}
        </nav>
        <nav className="mt-4 grid gap-1" aria-label="More">
          {MORE.map((item) => (
            <NavLink key={item.to} {...item} path={path} compact={collapsed} />
          ))}
        </nav>
      </aside>
      <div className="min-w-0">
        <header className="page-gutter sticky top-0 z-20 flex h-14 items-center justify-between gap-3 border-b border-line bg-obsidian/90 backdrop-blur">
          <div className="flex min-w-0 items-center gap-3">
            <Wordmark compact className="md:hidden" />
            <p className="sr-only" data-testid="workspace-title">{title}</p>
          </div>
          <div className="flex items-center gap-3">
            <p className="text-xs text-secondary" data-testid="network-indicator">Testnet</p>
            <WalletMenu />
          </div>
        </header>
        <main id="content" key={path}>
          <Outlet />
        </main>
      </div>
      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-line bg-obsidian/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden" aria-label="Mobile console">
        {PRIMARY.map((item) => {
          const active = isActive(path, item.to);
          return (
            <Link
              key={item.to}
              to={item.to}
              aria-current={active ? "page" : undefined}
              className={active ? "nav-link flex min-h-14 flex-col items-center justify-center gap-1 text-[11px] text-porcelain" : "nav-link flex min-h-14 flex-col items-center justify-center gap-1 text-[11px] text-secondary"}
            >
              <item.icon className="size-4" aria-hidden="true" />
              {item.label}
            </Link>
          );
        })}
        <button type="button" className="nav-link flex min-h-14 flex-col items-center justify-center gap-1 text-[11px] text-secondary" onClick={() => setMore(true)}>
          <Menu className="size-4" aria-hidden="true" />
          More
        </button>
      </nav>
      {more ? (
        <div className="fixed inset-0 z-40 bg-obsidian/80 md:hidden" onClick={() => setMore(false)}>
          <div className="absolute inset-x-0 bottom-0 rounded-t-2xl border border-line bg-surface p-4 pb-8" onClick={(event) => event.stopPropagation()} role="dialog" aria-label="More">
            <div className="mb-2 flex justify-end">
              <button type="button" className="grid size-10 place-items-center" onClick={() => setMore(false)} aria-label="Close">
                <X className="size-4" />
              </button>
            </div>
            <div className="grid gap-1">
              {MORE.map((item) => (
                <NavLink key={item.to} {...item} path={path} onClick={() => setMore(false)} />
              ))}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function MarketingLayout({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-20 border-b border-line/80 bg-obsidian/80 backdrop-blur-md">
        <div className="page-gutter mx-auto flex h-[4.25rem] max-w-[1200px] items-center justify-between gap-4">
          <Wordmark />
          <nav className="hidden items-center gap-7 md:flex" aria-label="Marketing">
            <Link to="/" className="text-sm text-secondary hover:text-porcelain">Product</Link>
            <Link to="/docs" className="text-sm text-secondary hover:text-porcelain">Docs</Link>
            <Link to="/console" className="text-sm text-secondary hover:text-porcelain">Console</Link>
            <Link to="/docs/$slug" params={{ slug: "quickstart" }} className="cta-primary h-10 px-4 text-sm">Start building</Link>
          </nav>
          <button type="button" className="grid size-11 place-items-center rounded-xl border border-line md:hidden" aria-expanded={open} aria-label="Menu" onClick={() => setOpen((value) => !value)}>
            {open ? <X className="size-4" /> : <Menu className="size-4" />}
          </button>
        </div>
        {open ? (
          <div className="page-gutter grid gap-1 border-t border-line bg-obsidian py-3 md:hidden">
            <Link to="/" className="rounded-lg px-3 py-3 text-sm" onClick={() => setOpen(false)}>Product</Link>
            <Link to="/docs" className="rounded-lg px-3 py-3 text-sm" onClick={() => setOpen(false)}>Docs</Link>
            <Link to="/console" className="rounded-lg px-3 py-3 text-sm" onClick={() => setOpen(false)}>Console</Link>
            <Link to="/docs/$slug" params={{ slug: "quickstart" }} className="cta-primary mt-2 justify-center" onClick={() => setOpen(false)}>Start building</Link>
          </div>
        ) : null}
      </header>
      <main id="content">{children}</main>
    </div>
  );
}
