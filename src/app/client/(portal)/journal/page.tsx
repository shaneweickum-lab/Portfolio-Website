"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { Reveal } from "@/components/magic/reveal";
import { PageSkeleton } from "@/components/client/skeleton";
import { ErrorNote, PageHeader } from "@/components/client/page-header";
import { api, formatDay, moodEmoji, type JournalEntry } from "@/components/client/api";

export default function JournalPage() {
  const [entries, setEntries] = useState<JournalEntry[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    api<JournalEntry[]>("/api/client/journal")
      .then((d) => !cancelled && setEntries(d))
      .catch((e) => !cancelled && setError(e instanceof Error ? e.message : "Failed to load your journal"));
    return () => {
      cancelled = true;
    };
  }, []);

  if (error) return <ErrorNote message={error} />;
  if (!entries) return <PageSkeleton />;

  return (
    <div>
      <PageHeader
        eyebrow="Private"
        title="Your journal"
        subtitle="Reflections and insights, visible only to you."
        action={
          <Link href="/client/journal/new" className="btn-gold">
            <Plus size={16} aria-hidden /> New entry
          </Link>
        }
      />

      {entries.length === 0 ? (
        <div className="arcane-card static p-10 text-center">
          <p className="font-display text-2xl text-foreground">A blank page, full of possibility</p>
          <p className="mx-auto mt-2 max-w-sm text-sm text-muted">Begin recording your spiritual journey.</p>
          <Link href="/client/journal/new" className="btn-gold mt-6">
            Write your first entry
          </Link>
        </div>
      ) : (
        <ul className="space-y-4">
          {entries.map((e, i) => {
            const emoji = moodEmoji(e.mood);
            return (
              <Reveal as="li" key={e.id} delay={Math.min(i, 5) * 0.05}>
                <Link href={`/client/journal/${e.id}`} className="arcane-card block p-5 sm:p-6">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <h2 className="font-display text-2xl font-semibold text-foreground">{e.title || "Untitled entry"}</h2>
                      <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted">{e.content}</p>
                      {e.tags && e.tags.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-2">
                          {e.tags.map((t) => (
                            <span key={t} className="rounded-full border border-signal/25 px-2.5 py-0.5 text-xs text-ember">
                              {t}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="shrink-0 text-right">
                      {emoji && <p className="text-2xl" aria-label={e.mood ?? undefined}>{emoji}</p>}
                      <p className="mt-1 text-xs text-faint">{formatDay(e.created_at)}</p>
                    </div>
                  </div>
                </Link>
              </Reveal>
            );
          })}
        </ul>
      )}
    </div>
  );
}
