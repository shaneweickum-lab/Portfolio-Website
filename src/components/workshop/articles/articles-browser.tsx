"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, Clock } from "lucide-react";
import { Reveal } from "@/components/magic/reveal";
import { EmptyState, KeywordChips } from "@/components/home/library-ui";
import { articleCategoryLabel, formatDate, type ArticleSummary } from "./data";

export function ArticlesBrowser({ articles }: { articles: ArticleSummary[] }) {
  const [filter, setFilter] = useState<string>("all");

  const categories = useMemo(
    () => Array.from(new Set(articles.map((a) => a.category).filter((c): c is string => Boolean(c)))).sort(),
    [articles],
  );

  // Featured first, then newest first (the server already sorts by date).
  const shown = useMemo(() => {
    const filtered = filter === "all" ? articles : articles.filter((a) => a.category === filter);
    return [...filtered].sort((a, b) => Number(b.featured) - Number(a.featured));
  }, [articles, filter]);

  const chips = [{ id: "all", label: "All notes" }, ...categories.map((c) => ({ id: c, label: articleCategoryLabel(c) }))];
  const countFor = (id: string) => (id === "all" ? articles.length : articles.filter((a) => a.category === id).length);

  return (
    <>
      {categories.length > 1 && (
        <div className="mb-10 flex flex-wrap justify-center gap-2" role="tablist" aria-label="Filter field notes by category">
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
                    layoutId="articles-chip"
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

      {shown.length === 0 && <EmptyState title="Nothing here yet">There are no notes in this category yet.</EmptyState>}

      <div className="space-y-5">
        {shown.map((a, i) => (
          <Reveal key={a.id} delay={(i % 5) * 0.06}>
            <Link href={`/workshop/articles/${a.slug}`} className="block focus:outline-none">
              <article className="arcane-card p-6 md:p-8">
                <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1">
                  <p className="eyebrow">{articleCategoryLabel(a.category)}</p>
                  {a.featured && <span className="badge badge-pending">Featured</span>}
                  <span className="inline-flex items-center gap-1.5 text-xs text-faint">
                    <Clock size={12} /> {a.minutes} min read
                  </span>
                  <time className="text-xs text-faint" dateTime={a.published_at}>
                    {formatDate(a.published_at)}
                  </time>
                </div>
                <h2 className="mb-3 break-words text-2xl font-semibold text-foreground md:text-3xl">{a.title}</h2>
                {a.excerpt && <p className="mb-4 text-muted">{a.excerpt}</p>}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <KeywordChips words={a.tags} max={4} />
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
