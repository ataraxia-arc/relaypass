import { createFileRoute } from "@tanstack/react-router";
import { ArcadePage } from "@/pages/arcade";

export const Route = createFileRoute("/_app/apps/arcade")({
  component: ArcadePage,
});
