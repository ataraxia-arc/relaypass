import { createFileRoute } from "@tanstack/react-router";
import { ConsoleOverview } from "@/pages/console-overview";

export const Route = createFileRoute("/_app/console/")({
  component: ConsoleOverview,
});
