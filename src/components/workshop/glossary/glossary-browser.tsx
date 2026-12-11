"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import { GLOSSARY_CATEGORY_LIST, glossaryCategoryLabel } from "./categories";

export interface BrowserTerm {
  slug: string;
  term: string;
  category: string;
  short_definition: string;
  aliases: string[];
  featured: boolean;
}

function letterOf(term: string): string {
  const c = term.trim().charAt(0).toUpperCase();
  return /[A-Z]/.test(c) ? c : "#";
}

function TermCard({ t }: { t: BrowserTerm }) {
  return (
    <Link href={`/workshop/glossary/${t.slug}`} className="arcane-card block p-5">
      <div className="mb-1.5 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h3 className="break-words font-display text-xl font-semibold text-foreground">{t.term}</h3>
        <span className="eyebrow text-[0.68rem]">{glossaryCategoryLabel(t.category)}</span>
      </div>
      <p className="text-sm leading-relaxed text-muted">{t.short_definition}</p>
      {t.aliases.length > 0 && (
        <p className="mt-2 text-xs text-faint">Also: {t.aliases.join(", ")}</p>
      )}
    </Link>
  );
}

export function GlossaryBrowser({ terms }: { terms: BrowserTerm[] }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string | null>(null);

  const q = query.trim().toLowerCase();
  const filtering = q.length > 0 || category !== null;

  const results = useMemo(() => {
    return terms.filter((t) => {
      if (category && t.category !== category) return false;
      if (!q) return true;
      return (
        t.term.toLowerCase().includes(q) ||
        t.aliases.some((a) => a.toLowerCase().includes(q)) ||
        t.short_definition.toLowerCase().includes(q)
      );
    });
  }, [terms, q, category]);

  const groups = useMemo(() => {
    const map = new Map<string, BrowserTerm[]>();
    for (const t of results) {
      const l = letterOf(t.term);
      const arr = map.get(l);
      if (arr) arr.push(t);
      else map.set(l, [t]);
    }
    return [...map.entries()].sort(([a], [b]) => (a === "#" ? 1 : b === "#" ? -1 : a.localeCompare(b)));
  }, [results]);

  const featured = useMemo(() => terms.filter((t) => t.featured), [terms]);
  const letters = groups.map(([l]) => l);

  function reset() {
    setQuery("");
    setCategory(null);
  }

  return (
    <div>
      <div role="search" className="relative">
        <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-faint" aria-hidden />
        <label htmlFor="glossary-search" className="sr-only">
          Search the glossary
        </label>
        <input
          id="glossary-search"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search terms, e.g. “token”, “RAG”, “hallucination”"
          className="field !pl-11"
          autoComplete="off"
          enterKeyHint="search"
        />
      </div>

      <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Filter by category">
        <button
          type="button"
          onClick={() => setCategory(null)}
          aria-pressed={category === null}
          className={`btn-sm ${category === null ? "btn-gold" : "btn-ghost"}`}
        >
          All
        </button>
        {GLOSSARY_CATEGORY_LIST.map((c) => (
          <button
            key={c.key}
            type="button"
            onClick={() => setCategory(category === c.key ? null : c.key)}
            aria-pressed={category === c.key}
            className={`btn-sm ${category === c.key ? "btn-gold" : "btn-ghost"}`}
          >
            {c.label}
          </button>
        ))}
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 text-sm text-faint" aria-live="polite">
        <span>
          {results.length} {results.length === 1 ? "term" : "terms"}
          {filtering ? " found" : ""}
        </span>
        {filtering && (
          <button type="button" onClick={reset} className="inline-flex items-center gap-1 text-signal hover:text-bright">
            <X size={14} /> Clear filters
          </button>
        )}
      </div>

      {letters.length > 1 && (
        <nav aria-label="Jump to letter" className="-mx-1 mt-4 overflow-x-auto pb-2">
          <ul className="flex min-w-max gap-1 px-1">
            {letters.map((l) => (
              <li key={l}>
                <a
                  href={`#letter-${l === "#" ? "other" : l}`}
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-border text-sm text-muted transition-colors hover:border-signal hover:text-bright"
                >
                  {l}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      )}

      {!filtering && featured.length > 0 && (
        <section className="mt-8" aria-labelledby="featured-terms">
          <h2 id="featured-terms" className="eyebrow mb-4">Start here</h2>
          <ul className="grid gap-3 sm:grid-cols-2">
            {featured.map((t) => (
              <li key={t.slug}>
                <TermCard t={t} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {results.length === 0 ? (
        <div className="arcane-card static mt-8 p-8 text-center">
          <p className="mb-2 font-display text-xl font-semibold text-foreground">No matching terms</p>
          <p className="mb-5 text-muted">
            Try a shorter word, or a different category. If a term you need is missing, ask about it in a session.
          </p>
          <button type="button" onClick={reset} className="btn-ghost btn-sm">
            Clear filters
          </button>
        </div>
      ) : (
        <div className="mt-8 space-y-10">
          {groups.map(([letter, items]) => (
            <section key={letter} id={`letter-${letter === "#" ? "other" : letter}`} className="scroll-mt-24">
              <h2 className="divider-ornate mb-4 font-display text-2xl font-semibold text-signal">
                <span>{letter}</span>
              </h2>
              <ul className="grid gap-3 sm:grid-cols-2">
                {items.map((t) => (
                  <li key={t.slug}>
                    <TermCard t={t} />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
