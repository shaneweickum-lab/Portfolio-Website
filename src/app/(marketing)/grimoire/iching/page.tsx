"use client";

import { Reveal } from "@/components/magic/reveal";
import {
  EmptyState, ErrorState, KeywordChips, LibraryHeader, SkeletonGrid, useLibrary,
} from "@/components/home/library-ui";

interface Hexagram {
  id: string;
  number: number;
  name: string;
  meaning: string | null;
  keywords: string[] | null;
  judgement: string | null;
}

function HexagramMark() {
  const lines = [false, false, true, false, true, true];
  return (
    <svg viewBox="0 0 60 60" className="mx-auto mb-5 h-16 w-16 text-signal" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden>
      {lines.map((solid, i) => {
        const y = 8 + i * 8.8;
        return solid ? (
          <line key={i} x1="8" y1={y} x2="52" y2={y} />
        ) : (
          <g key={i}>
            <line x1="8" y1={y} x2="25" y2={y} />
            <line x1="35" y1={y} x2="52" y2={y} />
          </g>
        );
      })}
    </svg>
  );
}

export default function IChingPage() {
  const { data, error, loading } = useLibrary<Hexagram>("/api/grimoire/iching");
  const hexagrams = data ?? [];

  return (
    <div>
      <LibraryHeader
        icon={<span className="font-display">☯</span>}
        title="I Ching Oracle"
        blurb="The Book of Changes: hexagrams with their meanings, judgements and guidance for times of change."
        count={hexagrams.length}
        countLabel="hexagrams"
      />

      <section className="px-6 pb-16">
        <div className="mx-auto max-w-5xl">
          {loading && <SkeletonGrid cols="md:grid-cols-2" />}
          {error && <ErrorState what="I Ching library" />}
          {!loading && !error && hexagrams.length === 0 && (
            <EmptyState title="The hexagrams are being transcribed" icon={<HexagramMark />}>
              The sixty-four hexagrams are not in the library yet. They will be added with care, so please check back
              soon.
            </EmptyState>
          )}

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {hexagrams.map((h, i) => (
              <Reveal key={h.id} delay={(i % 6) * 0.06}>
                <article className="arcane-card flex h-full flex-col p-6">
                  <p className="eyebrow mb-2">Hexagram {h.number}</p>
                  <h2 className="mb-3 text-2xl font-semibold text-foreground">{h.name}</h2>
                  {h.meaning && <p className="text-foreground/90">{h.meaning}</p>}
                  {h.judgement && (
                    <p className="mt-4 font-display text-lg italic leading-snug text-muted">&ldquo;{h.judgement}&rdquo;</p>
                  )}
                  <div className="mt-auto pt-5">
                    <KeywordChips words={h.keywords} />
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
