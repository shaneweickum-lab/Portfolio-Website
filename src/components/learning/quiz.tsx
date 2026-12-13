"use client";

import { useRef, useState } from "react";
import { Check, RotateCcw, X } from "lucide-react";
import { api } from "@/components/client/api";
import { ErrorNote } from "@/components/client/page-header";
import { sparkleBurst } from "@/lib/magic-events";

export interface QuizQ { id: string; prompt: string; options: string[] }
interface Graded { id: string; correct: boolean; answer: number; chosen: number | null; explain: string }
interface Result { results: Graded[]; right: number; total: number; score: number; passed: boolean; passing_score: number; best_score: number; completed: boolean; course_finished: boolean }

export function Quiz({ course, lesson, questions, passing, best, onResult }: {
  course: string; lesson: string; questions: QuizQ[]; passing: number; best: number | null;
  onResult: (r: { completed: boolean; finished: boolean }) => void;
}) {
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [result, setResult] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const top = useRef<HTMLDivElement>(null);
  const submit = useRef<HTMLButtonElement>(null);
  const answered = Object.keys(answers).length;

  async function send() {
    setBusy(true); setError(null);
    try {
      const r = await api<Result>(`/api/client/learning/${course}/lessons/${lesson}/quiz`, { method: "POST", body: JSON.stringify({ answers }) });
      setResult(r);
      onResult({ completed: r.completed, finished: r.course_finished });
      if (r.passed) { const b = submit.current?.getBoundingClientRect(); if (b) sparkleBurst(b.left + b.width / 2, b.top + b.height / 2, r.course_finished ? 60 : 28); }
      top.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    } catch (e) { setError(e instanceof Error ? e.message : "Could not grade the quiz"); }
    finally { setBusy(false); }
  }

  const retake = () => { setAnswers({}); setResult(null); top.current?.scrollIntoView({ behavior: "smooth", block: "start" }); };
  const byId = new Map(result?.results.map((g) => [g.id, g]));

  return (
    <section aria-labelledby="quiz-h" className="space-y-8">
      <div ref={top} className="scroll-mt-24">
        <h2 id="quiz-h" className="font-display text-2xl font-semibold text-foreground">The quiz</h2>
        <p className="mt-1 text-muted">{questions.length} questions. Score {passing}% or more to complete the lesson; retake as often as you like.{best !== null ? ` Your best so far: ${best}%.` : ""}</p>
      </div>

      {result && (
        <div role="status" className={`arcane-card static p-6 text-center ${result.passed ? "" : "opacity-95"}`}>
          <p className="font-display text-4xl font-semibold text-gilded">{result.score}%</p>
          <p className="mt-1 text-muted">{result.right} of {result.total} right.{" "}
            {result.passed ? "Passed. This lesson is complete." : `You need ${result.passing_score}% to pass. Read the notes below and try again.`}</p>
          {!result.passed && <button type="button" onClick={retake} className="btn-gold mt-4"><RotateCcw size={14} /> Retake the quiz</button>}
        </div>
      )}

      <ol className="space-y-6">
        {questions.map((q, i) => {
          const g = byId.get(q.id);
          return (
            <li key={q.id}>
              <fieldset disabled={!!result} className="arcane-card static p-5 sm:p-6">
                <legend className="sr-only">Question {i + 1}</legend>
                <p className="mb-4 font-medium text-foreground"><span className="mr-2 text-faint">{i + 1}.</span>{q.prompt}</p>
                <div className="space-y-2">
                  {q.options.map((o, k) => {
                    const chosen = answers[q.id] === k;
                    const right = g && k === g.answer, wrong = g && chosen && !g.correct;
                    return (
                      <label key={k} className={`flex min-h-11 cursor-pointer items-start gap-3 rounded-lg border px-3 py-2 text-sm transition-colors ${right ? "border-ok/60 bg-ok/10" : wrong ? "border-danger/60 bg-danger/10" : chosen ? "border-signal/60 bg-signal/10" : "border-signal/15 hover:border-signal/40"}`}>
                        <input type="radio" name={q.id} checked={chosen} onChange={() => setAnswers((a) => ({ ...a, [q.id]: k }))} className="mt-1 accent-[rgb(var(--signal-rgb))]" />
                        <span className="text-foreground">{o}{right && <Check size={14} className="ml-2 inline text-ok" aria-label="Correct answer" />}{wrong && <X size={14} className="ml-2 inline text-danger" aria-label="Your answer, incorrect" />}</span>
                      </label>
                    );
                  })}
                </div>
                {g && <p className="mt-3 text-sm text-muted">{g.explain}</p>}
              </fieldset>
            </li>
          );
        })}
      </ol>

      {error && <ErrorNote message={error} />}
      {result ? (
        result.passed && <button type="button" onClick={retake} className="btn-ghost btn-sm"><RotateCcw size={14} /> Take it again</button>
      ) : (
        <div className="flex flex-wrap items-center gap-4">
          <button ref={submit} type="button" onClick={send} disabled={busy || answered < questions.length} className="btn-gold">{busy ? "Grading…" : "Check my answers"}</button>
          <span className="text-sm text-faint">{answered} of {questions.length} answered</span>
        </div>
      )}
    </section>
  );
}
