import { createFileRoute } from "@tanstack/react-router";
import { DocArticle } from "@/pages/docs-article";

export const Route = createFileRoute("/docs/$slug")({
  component: function DocSlug() {
    const { slug } = Route.useParams();
    return <DocArticle slug={slug} />;
  },
});
