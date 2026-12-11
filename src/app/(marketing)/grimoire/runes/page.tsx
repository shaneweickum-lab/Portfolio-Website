"use client";

import { Reveal } from "@/components/magic/reveal";
import {
  EmptyState, ErrorState, KeywordChips, LibraryHeader, SkeletonGrid, useLibrary,
} from "@/components/home/library-ui";

interface RuneRow {
  id: string;
  name: string;
  letter: string;
  transliteration: string | null;
  meaning: string;
  description: string | null;
  keywords: string[] | null;
  sound: string | null;
}

export default function RunesLibraryPage() {
  const { data, error, loading } = useLibrary<RuneRow>("/api/grimoire/runes");
  const runes = data ?? [];

  return (
    <div>
      <LibraryHeader
        icon={<span>ᚱ</span>}
        title="Elder Futhark Runes"
        blurb="The oldest runic alphabet, with each rune's meaning, sound and a question to carry with you."
        count={runes.length}
        countLabel="runes"
      />

      <section className="px-6 pb-16">
        <div className="mx-auto max-w-6xl">
          {loading && <SkeletonGrid cols="sm:grid-cols-2 lg:grid-cols-3" />}
          {error && <ErrorState what="rune library" />}
          {!loading && !error && runes.length === 0 && (
            <EmptyState title="The runes are being carved" icon={<div className="font-runic mb-4 text-4xl text-signal">ᛟ</div>}>
              Check back soon. The first entries will appear here.
            </EmptyState>
          )}

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {runes.map((r, i) => (
              <Reveal key={r.id} delay={(i % 6) * 0.06}>
                <article className="arcane-card group flex h-full flex-col p-6">
                  <div className="flex items-center gap-5">
                    <span
                      className="font-runic flex h-20 w-20 shrink-0 items-center justify-center rounded-full border border-signal/30 bg-signal/5 text-5xl text-signal drop-shadow-[0_0_12px_rgb(var(--signal-rgb)/0.55)] transition-transform duration-500 group-hover:scale-110 group-hover:rotate-6"
                      aria-hidden
                    >
                      {r.letter}
                    </span>
                    <div className="min-w-0">
                      <h2 className="text-2xl font-semibold text-foreground">{r.name}</h2>
                      {r.sound && <p className="eyebrow mt-1">Sound · {r.sound}</p>}
                    </div>
                  </div>
                  <p className="mt-5 text-foreground/90">{r.meaning}</p>
                  {r.description && (
                    <p className="mt-4 font-display text-lg italic leading-snug text-muted">&ldquo;{r.description}&rdquo;</p>
                  )}
                  <div className="mt-auto pt-5">
                    <KeywordChips words={r.keywords} max={2} />
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
