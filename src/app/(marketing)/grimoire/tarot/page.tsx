"use client";

import { useState } from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import art from "@/data/tarot-art.generated.json";
import { Reveal } from "@/components/magic/reveal";
import {
  EmptyState, ErrorState, KeywordChips, LibraryHeader, SkeletonGrid, useLibrary,
} from "@/components/home/library-ui";

interface TarotCard {
  id: string;
  arcana: string;
  suit: string | null;
  number: number;
  name: string;
  keywords: string[] | null;
  meaning_upright: string;
  meaning_reversed: string | null;
}

type Filter = "all" | "major" | "minor";

export default function TarotLibraryPage() {
  const { data, error, loading } = useLibrary<TarotCard>("/api/grimoire/tarot");
  const [filter, setFilter] = useState<Filter>("all");

  const cards = data ?? [];
  const count = (f: Filter) => (f === "all" ? cards.length : cards.filter((c) => c.arcana === f).length);
  const shown = filter === "all" ? cards : cards.filter((c) => c.arcana === filter);
  const chips: { id: Filter; label: string }[] = [
    { id: "all", label: "All cards" },
    { id: "major", label: "Major Arcana" },
    { id: "minor", label: "Minor Arcana" },
  ];

  return (
    <div>
      <LibraryHeader
        icon={<span className="font-display">☾</span>}
        title="Tarot Library"
        blurb="Meanings, symbols and keywords for each card. All 78 cards are here: the Major Arcana and the four suits of the Minor Arcana."
        count={cards.length}
        countLabel="cards"
      />

      <section className="px-6 pb-16">
        <div className="mx-auto max-w-6xl">
          {!loading && !error && cards.length > 0 && (
            <div className="mb-10 flex flex-wrap justify-center gap-2" role="tablist" aria-label="Filter cards">
              {chips.map((c) => {
                const active = filter === c.id;
                return (
                  <button
                    key={c.id}
                    role="tab"
                    aria-selected={active}
                    onClick={() => setFilter(c.id)}
                    className={`relative rounded-full px-5 py-2 text-sm transition-colors ${active ? "text-onaccent" : "text-muted hover:text-foreground"}`}
                  >
                    {active && (
                      <motion.span
                        layoutId="tarot-chip"
                        className="absolute inset-0 rounded-full bg-gradient-to-br from-bright to-signal shadow-[0_0_22px_rgb(var(--signal-rgb)/0.5)]"
                        transition={{ type: "spring", stiffness: 380, damping: 32 }}
                      />
                    )}
                    <span className="relative">
                      {c.label} <span className="opacity-70">({count(c.id)})</span>
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {loading && <SkeletonGrid />}
          {error && <ErrorState what="tarot library" />}
          {!loading && !error && cards.length === 0 && (
            <EmptyState title="The cards are being transcribed">
              Check back soon. The first entries will appear here.
            </EmptyState>
          )}
          {!loading && !error && cards.length > 0 && shown.length === 0 && (
            <EmptyState title="Still being transcribed">
              There are no {filter} arcana entries yet. They will be added in time.
            </EmptyState>
          )}

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {shown.map((card, i) => (
              <Reveal key={card.id} delay={(i % 6) * 0.06}>
                <article className="arcane-card flex h-full flex-col p-6">
                  {(() => {
                    const src = (art.cards as Record<string, string>)[`${card.arcana === "major" ? "major" : card.suit}-${card.number}`];
                    return src ? (
                      <div className="relative mx-auto mb-5 aspect-[2/3] w-40 overflow-hidden rounded-[3px] border border-signal/30">
                        <Image src={src} alt={`${card.name} tarot card`} fill sizes="160px" className="object-cover" />
                      </div>
                    ) : null;
                  })()}
                  <p className="eyebrow mb-2">
                    {card.arcana === "major" ? `Major Arcana · ${card.number}` : `Minor Arcana · ${card.suit ? card.suit[0].toUpperCase() + card.suit.slice(1) : "Suit"}`}
                  </p>
                  <h2 className="mb-4 text-2xl font-semibold text-foreground">{card.name}</h2>
                  <KeywordChips words={card.keywords} />
                  <div className="mt-5 space-y-4 text-sm leading-relaxed">
                    <div>
                      <p className="label">Upright</p>
                      <p className="text-foreground/90">{card.meaning_upright}</p>
                    </div>
                    {card.meaning_reversed && (
                      <div>
                        <p className="label">Reversed</p>
                        <p className="text-foreground/90">{card.meaning_reversed}</p>
                      </div>
                    )}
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
