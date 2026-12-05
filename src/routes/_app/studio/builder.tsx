import { createFileRoute } from "@tanstack/react-router";
import { BuilderPage } from "@/pages/studio";

export const Route = createFileRoute("/_app/studio/builder")({
  component: BuilderPage,
});
