"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Check, Loader2 } from "lucide-react";
import { api } from "@/components/client/api";
import { ErrorNote } from "@/components/client/page-header";
import { SPREADS, type Spread } from "@/data/spreads";
import { spreadOf } from "@/lib/spread-def";
import { SeekerCard } from "./seeker-card";
import { randomScenario, type SeekerScenario } from "@/data/seeker-scenarios";
import { useCustomSpreads } from "./use-custom-spreads";
import { DECK_BY_KEY } from "@/data/tarot-deck";
import { buildQuiz, MAX_NOTE, MAX_QUESTION, MAX_SEEKER, MAX_SUMMARY, type DrawnCard, type StudioJournal } from "@/lib/studio";
import { FlipCard } from "./card-visual";
import { DeckShuffle } from "./deck-shuffle";
import { SpreadBoard } from "./spread-board";

export interface StudioRow {
  id: string;
  seeker_name: string;
  question: string;
  spread: string;
  spread_def?: Spread | null;
  reversals: boolean;
  cards: DrawnCard[];
  quiz: { answers: number[]; score: number; total: number } | null;
  journal: StudioJournal | null;
  completed_at: string | null;
  created_at: string;
  pair_id?: string | null;
  scenario_id?: number | null;
}

/** A reading that belongs to a shared one: the seeker, question and spread are already set by the invitation. */
export interface PairScenario { id: string; scenario_id?: number | null; seeker_name: string; question: string; spread: string; spread_def?: Spread | null; reversals: boolean }

type Stage = "seeker" | "spread" | "shuffle" | "reveal" | "quiz" | "journal" | "done";
const STEPS: { id: Stage[]; label: string }[] = [
  { id: ["seeker"], label: "Seeker" },
  { id: ["spread"], label: "Spread" },
  { id: ["shuffle"], label: "Shuffle" },
  { id: ["reveal"], label: "Reveal" },
  { id: ["quiz"], label: "Study" },
  { id: ["journal", "done"], label: "Journal" },
];

function Stepper({ stage }: { stage: Stage }) {
  const at = STEPS.findIndex((s) => s.id.includes(stage));
  return (
    <div className="mb-8">
      <p className="flex items-center justify-between text-xs uppercase tracking-[0.16em] text-bright sm:hidden" aria-hidden>
        <span>{STEPS[Math.max(at, 0)].label}</span><span className="text-faint">Step {Math.max(at, 0) + 1} of {STEPS.length}</span>
      </p>
      <div className="mt-2 flex gap-1 sm:hidden" aria-hidden>
        {STEPS.map((s, i) => <span key={s.label} className={`h-1 flex-1 rounded-full ${i <= at ? "bg-signal" : "bg-signal/20"}`} />)}
      </div>
    <ol className="hidden flex-wrap items-center gap-x-2 gap-y-1 text-xs uppercase tracking-[0.16em] sm:flex" aria-label="Progress">
      {STEPS.map((s, i) => (
        <li key={s.label} aria-current={i === at ? "step" : undefined} className={`flex items-center gap-2 ${i === at ? "text-bright" : i < at ? "text-signal" : "text-faint"}`}>
          {i > 0 ? <span aria-hidden className="h-px w-4 bg-signal/30" /> : null}
          {i < at ? <Check size={12} aria-hidden /> : null}
          {s.label}
        </li>
      ))}
    </ol>
    </div>
  );
}

const stageOf = (r: StudioRow): Stage => (r.completed_at ? "done" : r.journal ? "journal" : r.quiz ? "journal" : "reveal");

export function StudioSession({ initial, pair }: { initial?: StudioRow; pair?: PairScenario }) {
  const reduce = useReducedMotion();
  const [row, setRow] = useState<StudioRow | null>(initial ?? null);
  const [stage, setStage] = useState<Stage>(initial ? stageOf(initial) : pair ? "shuffle" : "seeker");
  const [seeker, setSeeker] = useState(pair?.seeker_name ?? "");
  const [question, setQuestion] = useState(pair?.question ?? "");
  const [spreadId, setSpreadId] = useState(pair?.spread ?? "past-present-future");
  const custom = useCustomSpreads();
  const [drawn, setDrawn] = useState<SeekerScenario | null>(null);
  const [mode, setMode] = useState<"own" | "random">("own");
  const [reversals, setReversals] = useState(pair?.reversals ?? false);
  const [error, setError] = useState<string | null>(null);
  const [drawing, setDrawing] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const drawRef = useRef<Promise<StudioRow> | null>(null);
  const [flipped, setFlipped] = useState<boolean[]>(() => (initial ? initial.cards.map(() => initial.completed_at !== null || initial.quiz !== null) : []));
  const topRef = useRef<HTMLDivElement>(null);

  useEffect(() => { topRef.current?.scrollIntoView({ block: "start", behavior: reduce ? "auto" : "smooth" }); }, [stage, reduce]);

  // The reading is started, and the cards drawn, on the server as the deck is cut.
  function startDraw() {
    setError(null);
    const p = api<StudioRow>("/api/client/studio", { method: "POST", body: JSON.stringify(pair ? { pair_id: pair.id } : { seeker_name: seeker, question, spread: spreadId, reversals, scenario_id: mode === "random" && drawn ? drawn.id : undefined }) });
    p.catch((e) => setError(e instanceof Error ? e.message : "Could not start the reading"));
    drawRef.current = p;
    setDrawing(true);
  }
  async function finishCut() {
    try {
      const r = await drawRef.current;
      if (!r) return;
      setRow(r);
      setFlipped(r.cards.map(() => false));
      window.history.replaceState(null, "", `/client/studio/${r.id}`);
      setStage("reveal");
    } catch { /* the error note above explains; the deck stays on the table */ }
  }

  const goSeeker = (e: React.FormEvent) => {
    e.preventDefault();
    if (!seeker.trim() || !question.trim()) return setError("Give the seeker a name and write their question.");
    setError(null);
    setStage("spread");
  };

  return (
    <div ref={topRef} className="scroll-mt-24">
      <Stepper stage={stage} />
      {error ? <div className="mb-6"><ErrorNote message={error} /></div> : null}
      <AnimatePresence mode="wait">
        <motion.div key={stage} initial={reduce ? false : { opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={reduce ? undefined : { opacity: 0, y: -8 }} transition={{ duration: 0.35 }}>
          {stage === "seeker" && (
            <form onSubmit={goSeeker} className="arcane-card static mx-auto max-w-2xl space-y-6 p-5 sm:p-8">
              <p className="text-muted">Every reading begins with a person and a question. Practice with a friend, a client with their blessing, or an imagined seeker. Their name stays in your private account.</p>
              <div role="radiogroup" aria-label="How to choose the seeker" className="grid gap-3 sm:grid-cols-2">
                <button type="button" role="radio" aria-checked={mode === "own"} onClick={() => setMode("own")}
                  className={`arcane-card static p-4 text-left transition ${mode === "own" ? "border-bright ring-1 ring-bright/60" : ""}`}>
                  <p className="font-display text-lg text-foreground">Name my own seeker</p>
                  <p className="mt-1 text-sm text-muted">Write a name and a question yourself.</p>
                </button>
                <button type="button" role="radio" aria-checked={mode === "random"} onClick={() => { setMode("random"); if (!drawn) setDrawn(randomScenario()); }}
                  className={`arcane-card static p-4 text-left transition ${mode === "random" ? "border-bright ring-1 ring-bright/60" : ""}`}>
                  <p className="font-display text-lg text-foreground">A seeker sits down</p>
                  <p className="mt-1 text-sm text-muted">Meet a random seeker: what they look like, what they wear, how they seem, and what they ask.</p>
                </button>
              </div>
              {mode === "random" && drawn ? (
                <>
                  <SeekerCard scenarioId={drawn.id} question={drawn.question} />
                  <div className="flex flex-wrap gap-3">
                    <button type="button" className="btn-ghost" onClick={() => setDrawn(randomScenario(drawn.id))}>Someone else sits down</button>
                    <button type="button" className="btn-gold" onClick={() => { setSeeker(drawn.name); setQuestion(drawn.question); setError(null); setStage("spread"); }}>Read for {drawn.name}</button>
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <label htmlFor="st-seeker" className="label">Who is the seeker?</label>
                    <input id="st-seeker" className="field" maxLength={MAX_SEEKER} value={seeker} onChange={(e) => setSeeker(e.target.value)} placeholder="A first name or a nickname" autoComplete="off" />
                  </div>
                  <div>
                    <label htmlFor="st-q" className="label">What do they want to know?</label>
                    <textarea id="st-q" className="field min-h-28" maxLength={MAX_QUESTION} value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="Open questions read best. “What do I need to understand about this move?” rather than “Will I get the job?”" />
                    <p className="mt-1 text-xs text-faint">{question.length}/{MAX_QUESTION}</p>
                  </div>
                  <button type="submit" className="btn-gold">Choose a spread</button>
                </>
              )}
            </form>
          )}

          {stage === "spread" && (
            <div className="space-y-6">
              <p className="text-muted">Choose the spread for <span className="text-foreground">{seeker}</span>&rsquo;s question: &ldquo;{question}&rdquo;</p>
              <div role="radiogroup" aria-label="Spread" className="grid gap-4 sm:grid-cols-2">
                {[...SPREADS, ...custom].map((s) => (
                  <button
                    key={s.id} type="button" role="radio" aria-checked={spreadId === s.id} onClick={() => setSpreadId(s.id)}
                    className={`arcane-card static p-5 text-left transition ${spreadId === s.id ? "border-bright ring-1 ring-bright/60" : ""}`}
                  >
                    <p className="font-display text-xl font-semibold text-foreground">{s.name} <span className="text-sm font-normal text-faint">· {s.positions.length} {s.positions.length === 1 ? "card" : "cards"}</span></p>
                    <p className="mt-2 text-sm text-muted">{s.blurb}</p>
                    <p className="mt-3 text-xs text-faint">{s.positions.map((p) => p.label).join(" · ")}</p>
                  </button>
                ))}
              </div>
              <fieldset>
                <legend className="label">How should the cards fall?</legend>
                <div role="radiogroup" aria-label="Card orientation" className="grid gap-4 sm:grid-cols-2">
                  {[
                    { v: false, t: "Upright only", d: "Every card faces you the right way up. The best place to begin, while you learn each card's main meaning." },
                    { v: true, t: "Upright and reversed", d: "About half the cards fall upside down, and you will read them that way. Best once you know the upright meanings." },
                  ].map((o) => (
                    <button key={o.t} type="button" role="radio" aria-checked={reversals === o.v} onClick={() => setReversals(o.v)}
                      className={`arcane-card static p-4 text-left transition ${reversals === o.v ? "border-bright ring-1 ring-bright/60" : ""}`}>
                      <p className="font-display text-lg font-semibold text-foreground">{o.t}</p>
                      <p className="mt-1 text-sm text-muted">{o.d}</p>
                    </button>
                  ))}
                </div>
              </fieldset>
              <div className="flex flex-wrap gap-3">
                <button type="button" className="btn-ghost" onClick={() => setStage("seeker")}>Back</button>
                <button type="button" className="btn-gold" onClick={() => setStage("shuffle")}>Go to the deck</button>
              </div>
            </div>
          )}

          {stage === "shuffle" && (
            <div className="py-4">
              {pair ? (
                <div className="mx-auto mb-8 max-w-xl text-center">
                  <p className="eyebrow mb-1">✦ For {pair.seeker_name} · {pair.spread_def?.name ?? SPREADS.find((x) => x.id === pair.spread)?.name}</p>
                  <p className="font-display text-xl text-foreground">&ldquo;{pair.question}&rdquo;</p>
                </div>
              ) : null}
              <DeckShuffle key={attempt} disabled={drawing && !error} onCut={startDraw} onCutDone={finishCut} />
              {error && drawing ? <div className="mt-6 text-center"><button type="button" className="btn-ghost" onClick={() => { drawRef.current = null; setDrawing(false); setError(null); setAttempt((a) => a + 1); }}>Try again</button></div> : null}
            </div>
          )}

          {stage === "reveal" && row && <Reveal row={row} flipped={flipped} setFlipped={setFlipped} onNext={() => setStage("quiz")} />}
          {stage === "quiz" && row && <Quiz row={row} onSaved={(r) => { setRow(r); setStage(r.completed_at ? "done" : "journal"); }} />}
          {stage === "journal" && row && <Journal row={row} onSaved={(r) => { setRow(r); setStage("done"); }} />}
          {stage === "done" && row && <Done row={row} onEdit={() => setStage("journal")} onQuiz={() => setStage("quiz")} />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

function Reveal({ row, flipped, setFlipped, onNext }: { row: StudioRow; flipped: boolean[]; setFlipped: (f: boolean[]) => void; onNext: () => void }) {
  const spread = spreadOf(row)!;
  const [dealt, setDealt] = useState(false);
  const total = row.cards.length;
  const turned = flipped.filter(Boolean).length;
  const nextIndex = flipped.findIndex((f) => !f);
  useEffect(() => { const t = setTimeout(() => setDealt(true), 600 + total * 420 + 600); return () => clearTimeout(t); }, [total]);
  const flip = (i: number) => setFlipped(flipped.map((f, j) => (j === i ? true : f)));
  const [last, setLast] = useState<number | null>(null);
  const focus = last ?? (turned ? flipped.lastIndexOf(true) : null);

  return (
    <div className="space-y-8">
      <div className="text-center">
        <p className="eyebrow mb-1">✦ For {row.seeker_name}</p>
        <p className="mx-auto max-w-xl font-display text-xl text-foreground">&ldquo;{row.question}&rdquo;</p>
        <p className="mt-1 text-sm text-faint">{spread.name}</p>
      </div>
      {row.scenario_id ? <details className="mx-auto max-w-xl"><summary className="cursor-pointer py-3 text-center text-sm text-signal hover:text-bright">Remind me who is in front of me</summary><SeekerCard scenarioId={row.scenario_id} className="mt-3" /></details> : null}
      <SpreadBoard spread={spread} cards={row.cards} dealing deckGone={dealt} flipped={flipped} onFlip={dealt ? (i) => { flip(i); setLast(i); } : undefined} />
      <div className="sticky bottom-0 z-20 -mx-1 space-y-3 bg-background/90 px-1 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur sm:static sm:bg-transparent sm:p-0 sm:backdrop-blur-none">
      <div className="mx-auto max-w-xl text-center" aria-live="polite">
        {focus !== null && flipped[focus] ? (
          <div className="arcane-card static p-3 sm:p-4">
            <p className="text-xs uppercase tracking-[0.18em] text-signal">{focus + 1}. {spread.positions[focus].label}</p>
            <p className="mt-1 font-display text-2xl text-bright">{DECK_BY_KEY[row.cards[focus].key].name}{row.cards[focus].reversed ? " · reversed" : ""}</p>
            <p className="mt-1 hidden text-sm text-muted sm:block">{spread.positions[focus].hint}</p>
          </div>
        ) : (
          <p className="text-sm text-muted">{dealt ? "Turn the cards over one at a time, in order." : "Dealing the cards…"}</p>
        )}
      </div>
      <div className="flex flex-wrap items-center justify-center gap-3">
        {nextIndex >= 0 ? (
          <>
            <button type="button" className="btn-gold" disabled={!dealt} onClick={() => { flip(nextIndex); setLast(nextIndex); }}>
              Turn over card {nextIndex + 1}
            </button>
            {turned < total - 1 ? <button type="button" className="btn-ghost" disabled={!dealt} onClick={() => setFlipped(flipped.map(() => true))}>Reveal all</button> : null}
          </>
        ) : (
          <button type="button" className="btn-gold" onClick={onNext}>Study the cards</button>
        )}
      </div>
      </div>
    </div>
  );
}

function Quiz({ row, onSaved }: { row: StudioRow; onSaved: (r: StudioRow) => void }) {
  const questions = useMemo(() => buildQuiz(row.id, row.spread, row.cards), [row]);
  const [i, setI] = useState(0);
  const [answers, setAnswers] = useState<number[]>([]);
  const [picked, setPicked] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const q = questions[i];
  const card = DECK_BY_KEY[q.card];
  const right = picked === q.answer;
  const feedback = useRef<HTMLDivElement>(null);
  useEffect(() => { if (picked !== null) feedback.current?.scrollIntoView({ block: "center", behavior: "smooth" }); }, [picked]);

  async function next() {
    const all = [...answers, picked as number];
    if (i + 1 < questions.length) { setAnswers(all); setPicked(null); setI(i + 1); return; }
    setBusy(true); setError(null);
    try { onSaved(await api<StudioRow>(`/api/client/studio/${row.id}`, { method: "PATCH", body: JSON.stringify({ quiz: { answers: all } }) })); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not save your answers"); setBusy(false); }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <p className="text-sm text-muted">Before you advise {row.seeker_name}, check what each card traditionally says. Question {i + 1} of {questions.length}.</p>
      <div className="arcane-card static grid gap-6 p-5 sm:grid-cols-[9rem_1fr] sm:p-7">
        <div className="mx-auto h-[13.5rem] w-36" style={{ fontSize: "1.5rem" }}>
          <FlipCard cardKey={q.card} reversed={q.reversed} flipped label={card.name} />
        </div>
        <div>
          <p className="font-display text-xl text-foreground">{q.prompt}</p>
          <div className="mt-4 space-y-2" role="radiogroup" aria-label="Meanings">
            {q.options.map((o, k) => {
              const state = picked === null ? "" : k === q.answer ? "border-signal bg-signal/10" : k === picked ? "border-danger/60 bg-danger/10" : "opacity-60";
              return (
                <button key={k} type="button" role="radio" aria-checked={picked === k} disabled={picked !== null} onClick={() => setPicked(k)}
                  className={`block min-h-12 w-full rounded-lg border border-signal/20 px-4 py-3 text-left text-sm transition hover:border-signal/60 disabled:cursor-default ${state}`}>
                  {o}
                </button>
              );
            })}
          </div>
          {picked !== null ? (
            <div ref={feedback} className="mt-4 rounded-lg border border-signal/25 bg-surface-muted p-4 text-sm" role="status">
              <p className={right ? "text-bright" : "text-danger"}>{right ? "Yes, that is the traditional meaning." : "Not quite."}</p>
              <p className="mt-1 text-muted"><span className="text-foreground">{card.name}{q.reversed ? " reversed" : ""}:</span> {q.options[q.answer]}</p>
              <p className="mt-1 text-xs text-faint">Keywords: {card.keywords.join(", ")}</p>
            </div>
          ) : null}
          {error ? <div className="mt-4"><ErrorNote message={error} /></div> : null}
          {picked !== null ? (
            <button type="button" className="btn-gold mt-4 w-full sm:w-auto" disabled={busy} onClick={next}>
              {busy ? <Loader2 size={16} className="animate-spin" aria-hidden /> : null} {i + 1 < questions.length ? "Next card" : "See my score"}
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function Journal({ row, onSaved }: { row: StudioRow; onSaved: (r: StudioRow) => void }) {
  const spread = spreadOf(row)!;
  const [notes, setNotes] = useState<string[]>(row.journal?.notes ?? row.cards.map(() => ""));
  const [summary, setSummary] = useState(row.journal?.summary ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    setBusy(true); setError(null);
    try { onSaved(await api<StudioRow>(`/api/client/studio/${row.id}`, { method: "PATCH", body: JSON.stringify({ journal: { notes, summary }, complete: true }) })); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not save your journal"); setBusy(false); }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {row.quiz ? <p className="rounded-lg border border-signal/25 bg-surface-muted px-4 py-3 text-sm text-muted">You matched <span className="text-bright">{row.quiz.score} of {row.quiz.total}</span> traditional meanings. Now write what you would tell {row.seeker_name}.</p> : null}
      <div className="text-center">
        <p className="eyebrow mb-1">✦ {row.seeker_name} asked</p>
        <p className="font-display text-xl text-foreground">&ldquo;{row.question}&rdquo;</p>
      </div>
      {row.scenario_id ? <SeekerCard scenarioId={row.scenario_id} /> : null}
      <SpreadBoard spread={spread} cards={row.cards} dealing={false} flipped={row.cards.map(() => true)} compact />
      <ol className="space-y-5">
        {row.cards.map((c, i) => (
          <li key={i} className="arcane-card static grid gap-4 p-4 sm:grid-cols-[5.5rem_1fr] sm:p-5">
            <div className="h-[8.25rem] w-[5.5rem]" style={{ fontSize: "0.9rem" }}><FlipCard cardKey={c.key} reversed={c.reversed} flipped label={DECK_BY_KEY[c.key].name} /></div>
            <div>
              <label htmlFor={`jn-${i}`} className="block">
                <span className="text-xs uppercase tracking-[0.18em] text-signal">{i + 1}. {spread.positions[i].label}</span>
                <span className="mt-1 block font-display text-lg text-foreground">{DECK_BY_KEY[c.key].name}{c.reversed ? " · reversed" : ""}</span>
                <span className="block text-xs text-faint">What would you tell {row.seeker_name} about this card here?</span>
              </label>
              <textarea id={`jn-${i}`} className="field mt-2 min-h-24" maxLength={MAX_NOTE} value={notes[i]} onChange={(e) => setNotes(notes.map((n, j) => (j === i ? e.target.value : n)))} />
            </div>
          </li>
        ))}
      </ol>
      <div>
        <label htmlFor="jn-sum" className="label">Putting it together: your message to {row.seeker_name}</label>
        <textarea id="jn-sum" className="field min-h-32" maxLength={MAX_SUMMARY} value={summary} onChange={(e) => setSummary(e.target.value)} placeholder="How do the cards speak to each other, and what is the answer to the question?" />
      </div>
      {error ? <ErrorNote message={error} /> : null}
      <button type="button" className="btn-gold" disabled={busy} onClick={save}>
        {busy ? <Loader2 size={16} className="animate-spin" aria-hidden /> : null} {row.completed_at ? "Save changes" : "Complete the reading"}
      </button>
    </div>
  );
}

function Done({ row, onEdit, onQuiz }: { row: StudioRow; onEdit: () => void; onQuiz: () => void }) {
  const spread = spreadOf(row)!;
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="text-center">
        <p className="eyebrow mb-1">✦ Reading for {row.seeker_name}</p>
        <p className="font-display text-2xl text-foreground">&ldquo;{row.question}&rdquo;</p>
        <p className="mt-1 text-sm text-faint">{spread.name}{row.quiz ? ` · ${row.quiz.score}/${row.quiz.total} meanings matched` : ""}</p>
      </div>
      <SpreadBoard spread={spread} cards={row.cards} dealing={false} flipped={row.cards.map(() => true)} compact />
      <ol className="space-y-4">
        {row.cards.map((c, i) => (
          <li key={i} className="arcane-card static p-4">
            <p className="text-xs uppercase tracking-[0.18em] text-signal">{i + 1}. {spread.positions[i].label}</p>
            <p className="font-display text-lg text-foreground">{DECK_BY_KEY[c.key].name}{c.reversed ? " · reversed" : ""}</p>
            <p className="mt-2 whitespace-pre-wrap text-sm text-muted">{row.journal?.notes[i] || <span className="text-faint">No note written.</span>}</p>
          </li>
        ))}
      </ol>
      {row.journal?.summary ? <div className="arcane-card static p-5"><p className="eyebrow mb-2">✦ Your message</p><p className="whitespace-pre-wrap text-foreground">{row.journal.summary}</p></div> : null}
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap [&>*]:w-full sm:[&>*]:w-auto">
        <button type="button" className="btn-ghost" onClick={onEdit}>Edit my journal</button>
        <button type="button" className="btn-ghost" onClick={onQuiz}>Retake the study questions</button>
        {row.pair_id ? <Link href={`/client/studio/together/${row.pair_id}`} className="btn-gold">Back to the shared reading</Link> : null}
        <Link href="/client/studio/new" className="btn-gold">New reading</Link>
        <Link href="/client/studio" className="btn-ghost">All readings</Link>
      </div>
    </div>
  );
}
