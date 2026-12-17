"use client";

import { useState } from "react";
import { ArrowLeft, Award, Check, Loader2, ShieldCheck, X } from "lucide-react";
import { TRIALS, fingerprint, type Trial, type TrialResult } from "@/game/proving-ground/trials";
import { simulate } from "@/game/proving-ground/sim-client";
import { serialize } from "@/game/robotics/parts";
import { getStore, useSession } from "./use-session";

/** Certification Trials: run the current robot on a fixed set of maps and earn a certificate by winning enough of them. */
export function TrialsScene() {
  const s = useSession();
  const st = getStore();
  const [busy, setBusy] = useState<string | null>(null);
  const [results, setResults] = useState<Record<string, TrialResult>>({});
  const [problems, setProblems] = useState<string[]>([]);

  const go = async (t: Trial) => {
    const issues = st.buildProblems();
    if (issues.length) { setProblems(issues); return; }
    setProblems([]);
    setBusy(t.id);
    const bp = st.getState().blueprint;
    const resp = await simulate({ kind: "trial", blueprint: bp, trialId: t.id });
    setBusy(null);
    if (resp.kind !== "trial" || !resp.result) return;
    const r = resp.result;
    setResults((cur) => ({ ...cur, [t.id]: r }));
    if (r.passed) st.award({ trialId: t.id, wins: r.wins, of: t.entries.length, fingerprint: fingerprint(serialize(bp)) });
  };

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto max-w-3xl px-5 py-6">
        <button type="button" className="btn-ghost btn-sm mb-4" onClick={() => st.go("menu")}><ArrowLeft size={14} /> Main menu</button>
        <p className="eyebrow mb-1 flex items-center gap-2"><ShieldCheck size={14} aria-hidden /> Certification trials</p>
        <h2 className="font-display text-3xl text-foreground">Prove it holds up</h2>
        <p className="mt-2 text-sm text-muted">A trial runs your current robot, program and all, on a fixed list of maps. The maps are the same every time so results are repeatable, and each one keeps its own mission&apos;s budget. Certificates are kept on this device only.</p>
        {problems.length > 0 && <ul role="alert" className="mt-3 space-y-1 text-sm text-red-300">{problems.map((p) => <li key={p}>{p}</li>)}</ul>}
        <ul className="mt-5 space-y-4">
          {TRIALS.map((t) => {
            const cert = s.certificates.find((c) => c.trialId === t.id);
            const r = results[t.id];
            return (
              <li key={t.id} className="rounded-2xl border border-signal/25 p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="flex items-center gap-2 text-lg text-foreground">{t.name}{cert && <Award size={16} className="text-signal" aria-label="Certified" />}</p>
                    <p className="mt-1 text-xs leading-relaxed text-muted">{t.blurb}</p>
                    {cert && <p className="mt-1 text-xs text-signal">Certified {new Date(cert.at).toLocaleDateString()}: {cert.wins} of {cert.of} · design {cert.fingerprint}</p>}
                  </div>
                  <button type="button" className="btn-gold btn-sm shrink-0" disabled={busy !== null} onClick={() => go(t)}>
                    {busy === t.id ? <><Loader2 size={14} className="animate-spin" /> Running</> : "Run the trial"}
                  </button>
                </div>
                {r && (
                  <div className="mt-3 border-t border-white/10 pt-3" role="status">
                    <p className={`text-sm ${r.passed ? "text-signal" : "text-red-300"}`}>{r.passed ? `Passed: ${r.wins} of ${t.entries.length}.` : `Not yet: ${r.wins} of ${t.entries.length}, need ${t.pass}.`}</p>
                    <ul className="mt-2 grid gap-1 text-xs text-muted sm:grid-cols-2">
                      {r.entries.map((e, i) => (
                        <li key={i} className="flex items-start gap-1.5">{e.won ? <Check size={13} className="mt-0.5 shrink-0 text-signal" /> : <X size={13} className="mt-0.5 shrink-0 text-red-300" />}<span><span className="text-foreground">{e.name}</span> · {e.summary}</span></li>
                      ))}
                    </ul>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
