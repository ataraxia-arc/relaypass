import { createFileRoute } from "@tanstack/react-router";
import { AccessTool } from "@/pages/access-tool";

export const Route = createFileRoute("/_app/console/inspector")({
  component: AccessTool,
});
