import { createFileRoute } from "@tanstack/react-router";
import { MembersPage } from "@/pages/studio";

export const Route = createFileRoute("/_app/studio/members")({
  component: MembersPage,
});
