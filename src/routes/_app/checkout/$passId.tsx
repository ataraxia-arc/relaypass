import { createFileRoute } from "@tanstack/react-router";
import { CheckoutPage } from "@/pages/checkout";

export const Route = createFileRoute("/_app/checkout/$passId")({
  component: function CheckoutRoute() {
    const { passId } = Route.useParams();
    return <CheckoutPage passId={passId} />;
  },
});
