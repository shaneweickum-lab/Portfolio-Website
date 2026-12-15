"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import { PageSkeleton } from "@/components/client/skeleton";
import { ErrorNote, PageHeader } from "@/components/client/page-header";
import { api } from "@/components/client/api";
import { SeekerCard } from "@/components/studio/seeker-card";
import { randomScenario, type SeekerScenario } from "@/data/seeker-scenarios";
import { useCustomSpreads } from "@/components/studio/use-custom-spreads";
import { SPREADS } from "@/data/spreads";
import { MAX_QUESTION } from "@/lib/studio";

interface Friend { id: string; handle: string; display_name: string }

function Form() {
  const router = useRouter();
  const preset = useSearchParams().get("friend") ?? "";
  const [friends, setFriends] = useState<Friend[] | null>(null);
  const [f, setF] = useState({ handle: preset, mode: "for_friend", seeker_name: "", question: "", spread: "past-present-future", reversals: false });
  const custom = useCustomSpreads();
  const [drawn, setDrawn] = useState<SeekerScenario | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<{ friends: Friend[] }>("/api/client/community/friends").then((r) => setFriends(r.friends)).catch((e) => setError(e instanceof Error ? e.message : "Could not load your friends"));
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError(null);
    try {
      const r = await api<{ id: string }>("/api/client/community/pairs", { method: "POST", body: JSON.stringify({ ...f, scenario_id: f.mode === "same_scenario" && drawn ? drawn.id : undefined }) });
      router.push(`/client/studio/together/${r.id}`);
    } catch (err) { setError(err instanceof Error ? err.message : "Could not send the invitation"); setBusy(false); }
  }

  if (!friends && !error) return <PageSkeleton />;
  if (!friends && error) return (
    <div className="space-y-4"><ErrorNote message={error} /><Link href="/client/friends" className="btn-gold inline-flex">Go to Friends</Link></div>
  );
  if (friends && friends.length === 0) return (
    <div className="arcane-card static p-8 text-center"><p className="text-muted">You need a friend to read with first.</p><Link href="/client/friends" className="btn-gold mt-4 inline-flex">Find friends</Link></div>
  );
  return (
    <form onSubmit={submit} className="arcane-card static mx-auto max-w-2xl space-y-6 p-5 sm:p-8">
      {error ? <ErrorNote message={error} /> : null}
      <div>
        <label htmlFor="tg-friend" className="label">Who do you want to read with?</label>
        <select id="tg-friend" className="field" value={f.handle} onChange={(e) => setF({ ...f, handle: e.target.value })} required>
          <option value="">Choose a friend…</option>
          {(friends ?? []).map((x) => <option key={x.id} value={x.handle}>{x.display_name} (@{x.handle})</option>)}
        </select>
      </div>
      <fieldset>
        <legend className="label">How do you want to read?</legend>
        <div role="radiogroup" className="grid gap-4 sm:grid-cols-2">
          {[
            { v: "for_friend", t: "Read for my friend", d: "You are the reader and your friend is the seeker. They see the cards you draw and your notes when you finish, and you chat as you go." },
            { v: "same_scenario", t: "Same scenario, separately", d: "You both read the same seeker and question with your own cards. Nobody sees the other's reading until you have both finished. Then compare." },
          ].map((o) => (
            <button key={o.v} type="button" role="radio" aria-checked={f.mode === o.v} onClick={() => setF({ ...f, mode: o.v })}
              className={`arcane-card static p-4 text-left transition ${f.mode === o.v ? "border-bright ring-1 ring-bright/60" : ""}`}>
              <p className="font-display text-lg font-semibold text-foreground">{o.t}</p><p className="mt-1 text-sm text-muted">{o.d}</p>
            </button>
          ))}
        </div>
      </fieldset>
      {f.mode === "same_scenario" ? (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-3">
            <button type="button" className="btn-ghost btn-sm" onClick={() => { const d = randomScenario(drawn?.id); setDrawn(d); setF({ ...f, seeker_name: d.name, question: d.question }); }}>
              {drawn ? "Someone else sits down" : "Draw a random seeker"}
            </button>
            {drawn ? <button type="button" className="btn-ghost btn-sm" onClick={() => { setDrawn(null); setF({ ...f, seeker_name: "", question: "" }); }}>Write my own instead</button> : null}
          </div>
          {drawn ? <SeekerCard scenarioId={drawn.id} question={drawn.question} /> : (
            <>
              <div>
                <label htmlFor="tg-seeker" className="label">The imagined seeker</label>
                <input id="tg-seeker" className="field" maxLength={80} value={f.seeker_name} onChange={(e) => setF({ ...f, seeker_name: e.target.value })} placeholder="A first name or nickname, such as Dana" />
              </div>
              <div>
                <label htmlFor="tg-q" className="label">The scenario</label>
                <textarea id="tg-q" className="field min-h-24" maxLength={MAX_QUESTION} value={f.question} onChange={(e) => setF({ ...f, question: e.target.value })}
                  placeholder="Dana is deciding whether to move cities for a new job. What does she need to understand?" />
              </div>
            </>
          )}
        </div>
      ) : (
        <div>
          <label htmlFor="tg-q" className="label">Your friend&apos;s question</label>
          <textarea id="tg-q" className="field min-h-24" maxLength={MAX_QUESTION} value={f.question} onChange={(e) => setF({ ...f, question: e.target.value })}
            placeholder="What do they want to know? Talk it over in chat if you like." />
        </div>
      )}
      <div>
        <label htmlFor="tg-spread" className="label">Spread</label>
        <select id="tg-spread" className="field" value={f.spread} onChange={(e) => setF({ ...f, spread: e.target.value })}>
          {[...SPREADS, ...custom].map((s) => <option key={s.id} value={s.id}>{s.name} ({s.positions.length} {s.positions.length === 1 ? "card" : "cards"})</option>)}
        </select>
      </div>
      <label className="flex items-start gap-3 text-sm text-muted">
        <input type="checkbox" className="mt-1" checked={f.reversals} onChange={(e) => setF({ ...f, reversals: e.target.checked })} />
        <span>Include reversed cards.</span>
      </label>
      <button type="submit" className="btn-gold" disabled={busy || !f.handle}>{busy ? <Loader2 size={16} className="animate-spin" aria-hidden /> : null} Send the invitation</button>
    </form>
  );
}

export default function TogetherNewPage() {
  return (
    <div>
      <Link href="/client/studio" className="max-md:!hidden mb-3 inline-flex min-h-11 items-center text-sm text-ember hover:text-bright">&larr; Divination Studio</Link>
      <PageHeader eyebrow="Divination Studio" title="Read with a friend" />
      <Suspense fallback={<PageSkeleton />}><Form /></Suspense>
    </div>
  );
}
