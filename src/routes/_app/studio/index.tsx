import { createFileRoute, Navigate } from "@tanstack/react-router";

export const Route = createFileRoute("/_app/studio/")({
  component: () => <Navigate to="/console/memberships" />,
});
