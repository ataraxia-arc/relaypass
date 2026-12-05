import { createFileRoute, Navigate } from "@tanstack/react-router";

export const Route = createFileRoute("/_app/developers")({
  component: () => <Navigate to="/console/inspector" />,
});
