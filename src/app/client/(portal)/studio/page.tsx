"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { PageSkeleton } from "@/components/client/skeleton";
import { ErrorNote, PageHeader } from "@/components/client/page-header";
import { api, formatDay } from "@/components/client/api";
import { SPREAD_BY_ID } from "@/data/spreads";

interface Shared { id: string; mode: "for_friend" | "same_scenario"; role: "owner" | "partner"; status: "invited" | "active"; question: string; with: { handle: string; display_name: string }; mine: string; theirs: string }
interface Item {
  id: string; seeker_name: string; question: string; spread: string; spread_def?: { name: string } | null; reversals: boolean;
  quiz: { score: number; total: number } | null; completed_at: string | null; created_at: string;
}

export default function StudioListPage() {
  const [items, setItems] = useState<Item[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [shared, setShared] = useState<Shared[]>([]);

  useEffect(() => {
    let cancelled = false;
    api<Item[]>("/api/client/studio")
      .then((d) => !cancelled && setItems(d))
      .catch((e) => !cancelled && setError(e instanceof Error ? e.message : "Could not load your readings"));
    // Shared readings only exist for people who have joined the friends area; no profile just means none to show.
    api<Shared[]>("/api/client/community/pairs").then((d) => !cancelled && setShared(d)).catch(() => {});
    return () => { cancelled = true; };
  }, []);

  async function remove(it: Item) {
    if (!window.confirm(`Delete your reading for ${it.seeker_name}? This also removes your journal for it.`)) return;
    try { await api(`/api/client/studio/${it.id}`, { method: "DELETE" }); setItems((p) => (p ?? []).filter((x) => x.id !== it.id)); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not delete that reading"); }
  }

  if (!items && !error) return <PageSkeleton />;
  return (
    <div>
      <PageHeader
        eyebrow="Practice"
        title="Divination Studio"
        subtitle="Practice reading for a seeker. Draw the cards, test what you know of their traditional meanings, then journal what you would tell them."
        action={<div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:flex-wrap [&>*]:w-full sm:[&>*]:w-auto"><Link href="/client/studio/spreads" className="btn-ghost">Your spreads</Link><Link href="/client/studio/together/new" className="btn-ghost">Read with a friend</Link><Link href="/client/studio/new" className="btn-gold"><Plus size={16} aria-hidden /> New reading</Link></div>}
      />
      {error ? <div className="mb-6"><ErrorNote message={error} /></div> : null}
      {shared.length > 0 ? (
        <section className="mb-10">
          <h2 className="eyebrow mb-3">✦ Reading together</h2>
          <ul className="space-y-3">
            {shared.map((p) => (
              <li key={p.id} className="arcane-card static flex flex-wrap items-center justify-between gap-3 p-4">
                <div className="min-w-0">
                  <p className="font-display text-lg text-foreground">With {p.with.display_name}</p>
                  <p className="line-clamp-1 text-sm text-muted">&ldquo;{p.question}&rdquo;</p>
                  <p className="mt-1 text-xs text-faint">{p.mode === "for_friend" ? (p.role === "owner" ? "You read for them" : "They read for you") : "Same scenario"} · {p.status === "invited" ? (p.role === "partner" ? "Invitation waiting for you" : "Waiting for them to accept") : p.mine === "completed" ? "You are done" : p.mine === "started" ? "Your reading is in progress" : "Not started"}</p>
                </div>
                <Link href={`/client/studio/together/${p.id}`} className="btn-ghost btn-sm">Open</Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      {items && items.length === 0 ? (
        <div className="arcane-card static p-8 text-center">
          <p className="font-display text-2xl text-foreground">Your table is ready.</p>
          <p className="mx-auto mt-2 max-w-md text-muted">Begin a reading for a seeker. It starts with their question, then a spread, then the cards.</p>
          <ol className="mx-auto mt-5 grid max-w-xl gap-2 text-left text-sm text-muted sm:grid-cols-2">
            <li><span className="text-bright">1.</span> Name a seeker and their question.</li>
            <li><span className="text-bright">2.</span> Choose a spread, or design your own.</li>
            <li><span className="text-bright">3.</span> Shuffle, cut and turn the cards.</li>
            <li><span className="text-bright">4.</span> Test what you know, then write what you would tell them.</li>
          </ol>
          <Link href="/client/studio/new" className="btn-gold mt-6 inline-flex">Begin a reading</Link>
        </div>
      ) : (
        <ul className="space-y-4">
          {(items ?? []).map((it) => (
            <li key={it.id} className="arcane-card static flex flex-wrap items-start justify-between gap-4 p-5">
              <div className="min-w-0">
                <Link href={`/client/studio/${it.id}`} className="font-display text-xl font-semibold text-foreground hover:text-bright">
                  {it.seeker_name}
                </Link>
                <p className="mt-1 line-clamp-2 text-sm text-muted">&ldquo;{it.question}&rdquo;</p>
                <p className="mt-2 text-xs text-faint">
                  {it.spread_def?.name ?? SPREAD_BY_ID[it.spread]?.name ?? "Custom spread"} · {formatDay(it.created_at)} · {it.completed_at ? "Completed" : it.quiz ? "Journal to write" : "In progress"}
                  {it.quiz ? ` · ${it.quiz.score}/${it.quiz.total} meanings` : ""}
                </p>
              </div>
              <div className="flex gap-2">
                <Link href={`/client/studio/${it.id}`} className="btn-ghost btn-sm">{it.completed_at ? "Open" : "Continue"}</Link>
                <button type="button" className="btn-ghost btn-sm" aria-label={`Delete the reading for ${it.seeker_name}`} onClick={() => remove(it)}><Trash2 size={14} aria-hidden /></button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
