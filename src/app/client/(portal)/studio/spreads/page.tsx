"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Pencil, Plus, Send, Trash2 } from "lucide-react";
import { api } from "@/components/client/api";
import { ErrorNote, PageHeader } from "@/components/client/page-header";
import { PageSkeleton } from "@/components/client/skeleton";
import { SpreadBoard } from "@/components/studio/spread-board";
import type { SpreadPosition } from "@/data/spreads";
import { layout } from "@/lib/spread-def";

interface Row { id: string; name: string; blurb: string; positions: SpreadPosition[] }
interface Submission extends Row { status: "pending" | "published" | "rejected"; review_note: string; note: string }
interface Community extends Row { author: string }

export default function SpreadsPage() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [subs, setSubs] = useState<Submission[]>([]);
  const [community, setCommunity] = useState<Community[]>([]);
  const [sharing, setSharing] = useState<Row | null>(null);
  const [note, setNote] = useState("");
  const [sent, setSent] = useState<string | null>(null);
  useEffect(() => {
    api<Submission[]>("/api/client/studio/spreads/submit").then(setSubs).catch(() => {});
    api<Community[]>("/api/client/studio/spreads/community").then(setCommunity).catch(() => {});
  }, []);
  async function submit() {
    if (!sharing) return;
    setError(null);
    try {
      const r = await api<Submission>("/api/client/studio/spreads/submit", { method: "POST", body: JSON.stringify({ spread_id: sharing.id, note }) });
      setSubs((p) => [r, ...p]); setSent(`"${sharing.name}" is with Shane for review. You will be notified.`); setSharing(null); setNote("");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not send the spread"); }
  }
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
                <button type="button" className="btn-ghost btn-sm" onClick={() => { setSharing(r); setSent(null); setError(null); }}><Send size={14} aria-hidden /> Share</button>
                <button type="button" className="btn-ghost btn-sm" onClick={() => remove(r)}><Trash2 size={14} aria-hidden /> Delete</button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {sent ? <p role="status" className="mt-6 text-sm text-ember">{sent}</p> : null}
      {sharing ? (
        <div className="arcane-card static mt-6 space-y-3 p-5">
          <p className="font-display text-xl text-foreground">Share &ldquo;{sharing.name}&rdquo; with the community</p>
          <p className="text-sm text-muted">Shane reviews every spread before it appears for everyone, and may tidy the name or description. A copy is sent, so later edits to yours do not change it. It is credited to your friends display name.</p>
          <label className="block text-sm text-muted">A note for Shane (optional)
            <textarea className="field mt-1 w-full" rows={3} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} placeholder="What is this spread for?" />
          </label>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn-gold btn-sm" onClick={submit}>Send for review</button>
            <button type="button" className="btn-ghost btn-sm" onClick={() => setSharing(null)}>Cancel</button>
          </div>
        </div>
      ) : null}

      {subs.length > 0 ? (
        <section className="mt-10">
          <h2 className="font-display text-2xl text-foreground">Sent for review</h2>
          <ul className="mt-3 space-y-2">
            {subs.map((x) => (
              <li key={x.id} className="arcane-card static p-4 text-sm">
                <span className="text-foreground">{x.name}</span>{" "}
                <span className="text-faint">· {x.status === "pending" ? "Waiting for review" : x.status === "published" ? "Published" : "Not published"}</span>
                {x.review_note ? <p className="mt-1 text-muted">Shane: {x.review_note}</p> : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="mt-10">
        <h2 className="font-display text-2xl text-foreground">Community spreads</h2>
        <p className="mt-1 max-w-2xl text-sm text-muted">Spreads designed by members and approved by Shane. They appear in the spread picker when you start a reading.</p>
        {community.length === 0 ? <p className="mt-3 text-sm text-faint">None yet. Yours could be the first.</p> : (
          <ul className="mt-4 grid gap-4 sm:grid-cols-2">
            {community.map((r) => (
              <li key={r.id} className="arcane-card static flex flex-col gap-3 p-5">
                <div>
                  <p className="font-display text-xl text-foreground">{r.name} <span className="text-sm font-normal text-faint">· {r.positions.length} {r.positions.length === 1 ? "card" : "cards"}</span></p>
                  <p className="text-xs text-faint">By {r.author}</p>
                  {r.blurb ? <p className="mt-1 text-sm text-muted">{r.blurb}</p> : null}
                </div>
                <SpreadBoard spread={layout(`community:${r.id}`, r.name, r.blurb, r.positions)} cards={[]} dealing={false} flipped={[]} compact />
                <Link href="/client/studio/new" className="btn-gold btn-sm mt-auto self-start">Use in a reading</Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
