"use client";

import { Reveal } from "@/components/magic/reveal";
import {
  EmptyState, ErrorState, KeywordChips, LibraryHeader, SkeletonGrid, useLibrary,
} from "@/components/home/library-ui";
import { Feather } from "lucide-react";

interface Entry {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  category: string | null;
  tags: string[] | null;
  published_at: string | null;
}

export default function GrimoireEntriesPage() {
  const { data, error, loading } = useLibrary<Entry>("/api/grimoire/entries");
  const entries = data ?? [];

  return (
    <div>
      <LibraryHeader
        icon={<Feather size={44} />}
        title="Writings & Teachings"
        blurb="Articles, interpretations and reflections on practice, published as they are ready."
        count={entries.length}
        countLabel="entries"
      />

      <section className="px-6 pb-16">
        <div className="mx-auto max-w-3xl">
          {loading && <SkeletonGrid count={3} cols="grid-cols-1" />}
          {error && <ErrorState what="written entries" />}
          {!loading && !error && entries.length === 0 && (
            <EmptyState title="The first writings are being prepared" icon={<Feather size={32} className="mx-auto mb-4 text-signal" />}>
              Nothing has been published yet. New articles and reflections will appear here.
            </EmptyState>
          )}

          <div className="space-y-5">
            {entries.map((e, i) => (
              <Reveal key={e.id} delay={(i % 5) * 0.06}>
                <article className="arcane-card static p-6 md:p-8">
                  <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1">
                    {e.category && <p className="eyebrow">{e.category}</p>}
                    {e.published_at && (
                      <time className="text-xs text-faint" dateTime={e.published_at}>
                        {new Date(e.published_at).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}
                      </time>
                    )}
                  </div>
                  <h2 className="mb-3 text-2xl font-semibold text-foreground md:text-3xl">{e.title}</h2>
                  {e.excerpt && <p className="mb-4 text-muted">{e.excerpt}</p>}
                  <KeywordChips words={e.tags} max={5} />
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
