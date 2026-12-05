import { createFileRoute, Navigate } from "@tanstack/react-router";

export const Route = createFileRoute("/_app/apps/")({
  component: () => <Navigate to="/examples" />,
});
