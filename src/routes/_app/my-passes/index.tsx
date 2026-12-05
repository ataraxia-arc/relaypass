import { createFileRoute } from "@tanstack/react-router";
import { MyPassesPage } from "@/pages/my-passes";

export const Route = createFileRoute("/_app/my-passes/")({
  component: MyPassesPage,
});
