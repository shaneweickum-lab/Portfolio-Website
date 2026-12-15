"use client";

import Link from "next/link";
import { use, useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { PageSkeleton } from "@/components/client/skeleton";
import { ErrorNote, PageHeader } from "@/components/client/page-header";
import { api } from "@/components/client/api";
import { ChatPanel } from "@/components/community/chat-panel";
import { SeekerCard } from "@/components/studio/seeker-card";
import { SpreadBoard } from "@/components/studio/spread-board";
import { spreadOf } from "@/lib/spread-def";
import type { Spread } from "@/data/spreads";
import { DECK_BY_KEY } from "@/data/tarot-deck";
import type { DrawnCard, StudioJournal } from "@/lib/studio";

interface Detail {
  pair: { id: string; mode: "for_friend" | "same_scenario"; status: "invited" | "active"; role: "owner" | "partner"; seeker_name: string; question: string; scenario_id?: number | null; spread: string; spread_def?: Spread | null };
  with: { handle: string; display_name: string };
  mine_session_id: string | null;
  mine_completed: boolean;
  theirs_started: boolean;
  theirs: { cards: DrawnCard[]; completed_at: string | null; score: number | null; total: number | null; journal: StudioJournal | null } | null;
}

function TheirReading({ d }: { d: Detail }) {
  const t = d.theirs!;
  const spread = spreadOf(d.pair)!;
  return (
    <section className="arcane-card static space-y-5 p-5">
      <h2 className="eyebrow">✦ {d.pair.mode === "for_friend" ? `${d.with.display_name}'s reading for you` : `${d.with.display_name}'s reading`}</h2>
      <SpreadBoard spread={spread} cards={t.cards} dealing={false} flipped={t.cards.map(() => true)} compact />
      <ol className="space-y-3">
        {t.cards.map((c, i) => (
          <li key={i} className="text-sm">
            <p className="text-xs uppercase tracking-[0.16em] text-signal">{i + 1}. {spread.positions[i].label}</p>
            <p className="font-display text-lg text-foreground">{DECK_BY_KEY[c.key].name}{c.reversed ? " · reversed" : ""}</p>
            {t.journal?.notes[i] ? <p className="mt-1 whitespace-pre-wrap text-muted">{t.journal.notes[i]}</p> : null}
          </li>
        ))}
      </ol>
      {t.journal?.summary ? <div className="rounded-lg border border-signal/25 bg-surface-muted p-4"><p className="eyebrow mb-1">✦ Their message</p><p className="whitespace-pre-wrap text-foreground">{t.journal.summary}</p></div> : null}
      {d.pair.mode === "for_friend" && !t.journal ? <p className="text-sm text-faint">{d.with.display_name} is still writing. The notes appear here when the reading is finished.</p> : null}
    </section>
  );
}

export default function TogetherPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const [d, setD] = useState<Detail | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => api<Detail>(`/api/client/community/pairs/${id}`).then((r) => { setD(r); setError(null); }).catch((e) => setError(e instanceof Error ? e.message : "Could not open this reading")), [id]);
  useEffect(() => {
    load();
    const t = setInterval(() => { if (!document.hidden) load(); }, 10000);
    return () => clearInterval(t);
  }, [load]);

  async function answer(action: "accept" | "decline" | "cancel") {
    if (action === "cancel" && !window.confirm("Cancel this shared reading? The chat for it is removed too.")) return;
    try { await api(`/api/client/community/pairs/${id}`, { method: "PATCH", body: JSON.stringify({ action }) }); if (action === "accept") await load(); else router.push("/client/studio"); }
    catch (e) { setError(e instanceof Error ? e.message : "That did not work"); }
  }

  if (error && !d) return <ErrorNote message={error} />;
  if (!d) return <PageSkeleton />;
  const { pair } = d;
  const spread = spreadOf(pair)!;
  const iRead = pair.mode === "same_scenario" || pair.role === "owner";

  return (
    <div className="space-y-8">
      <Link href="/client/studio" className="max-md:!hidden inline-block text-sm text-ember hover:text-bright">&larr; Divination Studio</Link>
      <PageHeader eyebrow={pair.mode === "for_friend" ? "Reading for a friend" : "Same scenario, separate readings"} title={`With ${d.with.display_name}`} />
      {error ? <ErrorNote message={error} /> : null}
      <div className="arcane-card static p-5">
        <p className="eyebrow mb-1">✦ {pair.mode === "for_friend" ? (pair.role === "owner" ? `You are reading for ${pair.seeker_name}` : "You are the seeker") : `Seeker: ${pair.seeker_name}`} · {spread.name}</p>
        <p className="font-display text-xl text-foreground">&ldquo;{pair.question}&rdquo;</p>
      </div>
      {pair.scenario_id ? <SeekerCard scenarioId={pair.scenario_id} /> : null}

      {pair.status === "invited" ? (
        pair.role === "partner" ? (
          <div className="arcane-card static p-5">
            <p className="text-muted">{d.with.display_name} invited you to {pair.mode === "for_friend" ? "have them read for you" : "read the same scenario separately"}.</p>
            <div className="mt-4 flex gap-3"><button type="button" className="btn-gold" onClick={() => answer("accept")}>Accept</button><button type="button" className="btn-ghost" onClick={() => answer("decline")}>Decline</button></div>
          </div>
        ) : (
          <div className="arcane-card static p-5"><p className="text-muted">Waiting for {d.with.display_name} to accept.</p><button type="button" className="btn-ghost mt-4" onClick={() => answer("cancel")}>Cancel the invitation</button></div>
        )
      ) : (
        <>
          {iRead ? (
            <div className="arcane-card static flex flex-wrap items-center justify-between gap-4 p-5">
              <p className="text-muted">{d.mine_session_id ? (d.mine_completed ? "You have finished your reading." : "Your reading is in progress.") : "Your cards have not been drawn yet."}</p>
              {d.mine_session_id ? <Link href={`/client/studio/${d.mine_session_id}`} className="btn-gold">{d.mine_completed ? "Open my reading" : "Continue my reading"}</Link> : <Link href={`/client/studio/new?pair=${pair.id}`} className="btn-gold">Start my reading</Link>}
            </div>
          ) : !d.theirs_started ? <div className="arcane-card static p-5 text-muted">{d.with.display_name} has not drawn the cards yet. Chat while you wait.</div>
            : !d.theirs ? <div className="arcane-card static p-5 text-muted">{d.with.display_name} has drawn your cards and is turning them over. You will see them here as soon as they have studied them.</div> : null}

          {pair.mode === "same_scenario" && d.theirs_started && !d.theirs ? (
            <p className="text-sm text-muted">{d.with.display_name} has started. You will see each other&rsquo;s readings once you have both finished.</p>
          ) : null}
          {d.theirs ? <TheirReading d={d} /> : null}
          <ChatPanel kind="p" id={pair.id} heading={`Talk with ${d.with.display_name}`} />
          {pair.role === "owner" ? <button type="button" className="text-xs text-faint underline hover:text-danger" onClick={() => answer("cancel")}>Cancel this shared reading</button> : null}
        </>
      )}
    </div>
  );
}
