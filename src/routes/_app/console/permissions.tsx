import { createFileRoute, Navigate } from "@tanstack/react-router";

export const Route = createFileRoute("/_app/console/permissions")({
  component: () => <Navigate to="/console/inspector" />,
});
