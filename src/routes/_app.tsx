import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/chrome";

export const Route = createFileRoute("/_app")({
  component: AppShell,
});
