import { createFileRoute } from "@tanstack/react-router";
import { lazy, Suspense } from "react";

const DeployConsole = import.meta.env.PROD
  ? null
  : lazy(() => import("@/ops/deploy-console").then((mod) => ({ default: mod.DeployConsole })));

function OpsRoute() {
  if (!DeployConsole) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-16 text-porcelain">
        <h1 className="font-display text-3xl">Not available</h1>
        <p className="mt-3 text-sm text-secondary">The deployment console is a development tool. It is not part of the public application.</p>
      </main>
    );
  }
  return (
    <Suspense fallback={<p className="px-4 py-10 text-sm text-secondary">Loading the operator console.</p>}>
      <DeployConsole />
    </Suspense>
  );
}

export const Route = createFileRoute("/ops/phase-3b")({
  head: () => ({
    meta: [
      { title: "EtherPass" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: OpsRoute,
});
