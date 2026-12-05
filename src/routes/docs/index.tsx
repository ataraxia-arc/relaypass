import { createFileRoute } from "@tanstack/react-router";
import { DocArticle } from "@/pages/docs-article";

export const Route = createFileRoute("/docs/")({
  component: () => <DocArticle slug="" />,
});
