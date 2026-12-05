import { createFileRoute, Link } from "@tanstack/react-router";
import { SpectralPass } from "@/components/product";
import { StudioPage } from "@/pages/studio";

export const Route = createFileRoute("/_app/console/memberships")({
  component: MembershipsRoute,
});

function MembershipsRoute() {
  return (
    <div>
      <div className="page-gutter mx-auto max-w-6xl pt-8">
        <Link to="/passes/$passId" params={{ passId: "etherpass-founders" }} data-testid="pass-etherpass-founders" className="grid max-w-3xl items-center gap-4 md:grid-cols-[12rem_1fr]">
          <SpectralPass label="Founders" className="h-36" />
          <div>
            <h2 className="font-display text-3xl">RelayPass Founders</h2>
            <p className="mt-2 text-sm text-secondary">New memberships are temporarily unavailable.</p>
          </div>
        </Link>
      </div>
      <StudioPage />
    </div>
  );
}
