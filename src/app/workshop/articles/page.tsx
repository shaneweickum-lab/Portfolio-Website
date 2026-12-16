import type { Metadata } from "next";
import { NotebookPen } from "lucide-react";
import { EmptyState, ErrorState } from "@/components/home/library-ui";
import { WorkshopHeader } from "@/components/workshop/articles/workshop-header";
import { ArticlesBrowser } from "@/components/workshop/articles/articles-browser";
import { getPublishedArticles } from "@/components/workshop/articles/data";

export const metadata: Metadata = {
  title: "Field Notes",
  description: "Plain-English explainers and how-tos on AI: how language models work, why they make things up, and how to use them well.",
};

// Re-check the database every few minutes so new articles appear without a redeploy.
export const revalidate = 300;

export default async function FieldNotesPage() {
  const articles = await getPublishedArticles();

  return (
    <div>
      <WorkshopHeader
        icon={<NotebookPen size={44} />}
        eyebrow="DreamWell Technology · Field Notes"
        title="Field Notes"
        blurb="Short, plain-English explainers and how-tos on AI. Durable ideas over hype, with honest notes on what these tools can't do."
        count={articles?.length ?? null}
        countLabel="notes"
      />

      <section className="px-6 pb-16">
        <div className="mx-auto max-w-3xl">
          {articles === null && <ErrorState what="field notes" />}
          {articles && articles.length === 0 && (
            <EmptyState title="The first notes are being written" icon={<NotebookPen size={32} className="mx-auto mb-4 text-signal" />}>
              Nothing has been published yet. New explainers will appear here.
            </EmptyState>
          )}
          {articles && articles.length > 0 && <ArticlesBrowser articles={articles} />}
        </div>
      </section>
    </div>
  );
}
