"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, Clock } from "lucide-react";
import { Reveal } from "@/components/magic/reveal";
import { EmptyState, KeywordChips } from "@/components/home/library-ui";
import { categoryLabel, type EntrySummary } from "./data";

export function EntriesBrowser({ entries }: { entries: EntrySummary[] }) {
  const [filter, setFilter] = useState<string>("all");

  const categories = useMemo(() => {
    const seen = Array.from(new Set(entries.map((e) => e.category).filter((c): c is string => Boolean(c))));
    return seen.sort();
  }, [entries]);

  // Featured first, then newest first (the server already sorts by date).
  const shown = useMemo(() => {
    const filtered = filter === "all" ? entries : entries.filter((e) => e.category === filter);
    return [...filtered].sort((a, b) => Number(b.featured) - Number(a.featured));
  }, [entries, filter]);

  const chips = [{ id: "all", label: "All writings" }, ...categories.map((c) => ({ id: c, label: categoryLabel(c) }))];
  const countFor = (id: string) => (id === "all" ? entries.length : entries.filter((e) => e.category === id).length);

  return (
    <>
      {categories.length > 1 && (
        <div className="mb-10 flex flex-wrap justify-center gap-2" role="tablist" aria-label="Filter writings by category">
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
                    layoutId="entries-chip"
                    className="absolute inset-0 rounded-full bg-gradient-to-br from-bright to-signal shadow-[0_0_22px_rgb(var(--signal-rgb)/0.5)]"
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                  />
                )}
                <span className="relative">
                  {c.label} <span className="opacity-70">({countFor(c.id)})</span>
                </span>
              </button>
            );
          })}
        </div>
      )}

      {shown.length === 0 && (
        <EmptyState title="Nothing here yet">There are no writings in this category yet.</EmptyState>
      )}

      <div className="space-y-5">
        {shown.map((e, i) => (
          <Reveal key={e.id} delay={(i % 5) * 0.06}>
            <Link href={`/grimoire/entries/${e.slug}`} className="block focus:outline-none">
              <article className="arcane-card p-6 md:p-8">
                <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1">
                  <p className="eyebrow">{categoryLabel(e.category)}</p>
                  {e.featured && <span className="badge badge-pending">Featured</span>}
                  <span className="inline-flex items-center gap-1.5 text-xs text-faint">
                    <Clock size={12} /> {e.minutes} min read
                  </span>
                  <time className="text-xs text-faint" dateTime={e.published_at}>
                    {new Date(e.published_at).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" })}
                  </time>
                </div>
                <h2 className="mb-3 break-words text-2xl font-semibold text-foreground md:text-3xl">{e.title}</h2>
                {e.excerpt && <p className="mb-4 text-muted">{e.excerpt}</p>}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <KeywordChips words={e.tags} max={4} />
                  <span className="inline-flex items-center gap-1.5 text-sm text-signal">
                    Read <ArrowRight size={14} />
                  </span>
                </div>
              </article>
            </Link>
          </Reveal>
        ))}
      </div>
    </>
  );
}
