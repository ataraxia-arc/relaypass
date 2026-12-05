import { createFileRoute } from "@tanstack/react-router";
import { PassDetailsPage } from "@/pages/pass-details";

export const Route = createFileRoute("/_app/passes/$passId")({
  component: function PassRoute() {
    const { passId } = Route.useParams();
    return <PassDetailsPage passId={passId} />;
  },
});
