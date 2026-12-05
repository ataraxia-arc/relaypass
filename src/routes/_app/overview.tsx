import { createFileRoute, Navigate } from "@tanstack/react-router";

export const Route = createFileRoute("/_app/overview")({
  component: () => <Navigate to="/console" />,
});
