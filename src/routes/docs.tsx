import { createFileRoute, Link, Outlet, useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { Wordmark } from "@/components/brand/mark";
import { DOC_NAV } from "@/pages/docs-article";

export const Route = createFileRoute("/docs")({
  component: DocsLayout,
});

function DocsLayout() {
  const [open, setOpen] = useState(false);
  const path = useRouterState({ select: (state) => state.location.pathname });
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [path]);
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-20 border-b border-line bg-obsidian/90 backdrop-blur">
        <div className="page-gutter mx-auto flex h-14 max-w-[1200px] items-center justify-between">
          <Wordmark />
          <nav className="hidden items-center gap-6 md:flex" aria-label="Product">
            <Link to="/" className="text-sm text-secondary">Product</Link>
            <Link to="/docs" className="text-sm text-porcelain">Docs</Link>
            <Link to="/console" className="cta-primary h-9 px-3 text-sm">Open console</Link>
          </nav>
          <button type="button" className="grid size-10 place-items-center md:hidden" aria-label="Documentation menu" onClick={() => setOpen((value) => !value)}>
            {open ? <X className="size-4" /> : <Menu className="size-4" />}
          </button>
        </div>
      </header>
      <div className="mx-auto grid max-w-[1200px] md:grid-cols-[14rem_1fr]">
        <aside className={`${open ? "block" : "hidden"} border-b border-line p-4 md:block md:border-r md:border-b-0`}>
          <nav className="grid gap-1" aria-label="Documentation">
            {DOC_NAV.map((item) => {
              const href = item.slug ? `/docs/${item.slug}` : "/docs";
              const active = path === href;
              return item.slug ? (
                <Link key={href} to="/docs/$slug" params={{ slug: item.slug }} className={active ? "rounded-lg px-3 py-2 text-sm text-porcelain" : "rounded-lg px-3 py-2 text-sm text-secondary"} onClick={() => setOpen(false)}>
                  {item.title}
                </Link>
              ) : (
                <Link key={href} to="/docs" className={active ? "rounded-lg px-3 py-2 text-sm text-porcelain" : "rounded-lg px-3 py-2 text-sm text-secondary"} onClick={() => setOpen(false)}>
                  {item.title}
                </Link>
              );
            })}
          </nav>
        </aside>
        <main id="content" className="min-w-0 overflow-x-clip px-5 py-8 pb-24 md:px-10">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
