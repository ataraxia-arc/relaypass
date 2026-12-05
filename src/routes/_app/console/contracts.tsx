import { createFileRoute } from "@tanstack/react-router";
import { DocArticle } from "@/pages/docs-article";

export const Route = createFileRoute("/_app/console/contracts")({
  component: () => <DocArticle slug="contracts" />,
});
