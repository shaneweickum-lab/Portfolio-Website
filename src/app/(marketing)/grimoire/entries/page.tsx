import type { Metadata } from "next";
import { Feather } from "lucide-react";
import { EmptyState, ErrorState, LibraryHeader } from "@/components/home/library-ui";
import { EntriesBrowser } from "./entries-browser";
import { getPublishedEntries } from "./data";

export const metadata: Metadata = {
  title: "Writings & Teachings",
  description: "Articles on tarot, runes, the I Ching, practice and ethics: honest, reflective writing from the Grimoire.",
};

// Re-check the database every few minutes so new articles appear without a redeploy.
export const revalidate = 300;

export default async function GrimoireEntriesPage() {
  const entries = await getPublishedEntries();

  return (
    <div>
      <LibraryHeader
        icon={<Feather size={44} />}
        title="Writings & Teachings"
        blurb="Articles, interpretations and reflections on practice, honest about what is known and what is tradition."
        count={entries?.length ?? null}
        countLabel="writings"
      />

      <section className="px-6 pb-16">
        <div className="mx-auto max-w-3xl">
          {entries === null && <ErrorState what="written entries" />}
          {entries && entries.length === 0 && (
            <EmptyState title="The first writings are being prepared" icon={<Feather size={32} className="mx-auto mb-4 text-signal" />}>
              Nothing has been published yet. New articles and reflections will appear here.
            </EmptyState>
          )}
          {entries && entries.length > 0 && <EntriesBrowser entries={entries} />}
        </div>
      </section>
    </div>
  );
}
