"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { api } from "@/components/client/api";
import { ErrorNote, PageHeader } from "@/components/client/page-header";
import { PageSkeleton } from "@/components/client/skeleton";
import { SpreadBoard } from "@/components/studio/spread-board";
import type { SpreadPosition } from "@/data/spreads";
import { layout } from "@/lib/spread-def";

interface Row { id: string; name: string; blurb: string; positions: SpreadPosition[] }

export default function SpreadsPage() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let off = false;
    api<Row[]>("/api/client/studio/spreads").then((r) => !off && setRows(r)).catch((e) => !off && setError(e instanceof Error ? e.message : "Could not load your spreads"));
    return () => { off = true; };
  }, []);

  async function remove(r: Row) {
    if (!window.confirm(`Delete "${r.name}"? Readings you already made with it are kept.`)) return;
    try { await api(`/api/client/studio/spreads/${r.id}`, { method: "DELETE" }); setRows((p) => (p ?? []).filter((x) => x.id !== r.id)); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not delete"); }
  }

  return (
    <div>
      <Link href="/client/studio" className="max-md:!hidden mb-3 inline-flex min-h-11 items-center text-sm text-ember hover:text-bright">&larr; Divination Studio</Link>
      <PageHeader eyebrow="Divination Studio" title="Your spreads" />
      <p className="mb-6 max-w-2xl text-muted">Designing a spread is one of the best ways to learn one. Decide what each position means, place the cards, then use it in a reading.</p>
      {error ? <ErrorNote message={error} /> : null}
      <Link href="/client/studio/spreads/new" className="btn-gold mb-6 inline-flex"><Plus size={16} aria-hidden /> Design a spread</Link>
      {!rows ? (error ? null : <PageSkeleton />) : rows.length === 0 ? (
        <div className="arcane-card static p-8 text-center">
          <p className="font-display text-2xl text-foreground">No spreads of your own yet.</p>
          <p className="mx-auto mt-2 max-w-md text-muted">Start from a classic like the Celtic Cross and change it, or build one from a blank table.</p>
        </div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {rows.map((r) => (
            <li key={r.id} className="arcane-card static flex flex-col gap-3 p-5">
              <div>
                <p className="font-display text-xl text-foreground">{r.name} <span className="text-sm font-normal text-faint">· {r.positions.length} {r.positions.length === 1 ? "card" : "cards"}</span></p>
                {r.blurb ? <p className="mt-1 text-sm text-muted">{r.blurb}</p> : null}
              </div>
              <SpreadBoard spread={layout(`custom:${r.id}`, r.name, r.blurb, r.positions)} cards={[]} dealing={false} flipped={[]} compact />
              <div className="mt-auto flex flex-wrap gap-2">
                <Link href="/client/studio/new" className="btn-gold btn-sm">Use in a reading</Link>
                <Link href={`/client/studio/spreads/${r.id}`} className="btn-ghost btn-sm"><Pencil size={14} aria-hidden /> Edit</Link>
                <button type="button" className="btn-ghost btn-sm" onClick={() => remove(r)}><Trash2 size={14} aria-hidden /> Delete</button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
