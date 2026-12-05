import { createFileRoute } from "@tanstack/react-router";
import { ManagePassPage } from "@/pages/my-passes";

export const Route = createFileRoute("/_app/my-passes/$passId")({
  component: function ManageRoute() {
    const { passId } = Route.useParams();
    return <ManagePassPage passId={passId} />;
  },
});
