"use client";

import { useState } from "react";
import { Check, Copy, Dices, RotateCcw, Wrench } from "lucide-react";
import { CHALLENGES, getChallenge } from "@/game/robotics/briefing";
import { serialize, statsOf } from "@/game/robotics/parts";
import { serializeEnvelope } from "@/game/proving-ground/blueprint/envelope";
import type { RunResult } from "@/game/robotics/sim";
import { metricsOf } from "@/game/proving-ground/metrics";
import { getStore, useSession } from "./use-session";

function reportText(name: string, r: RunResult, bp: string): string {
  const m = metricsOf(r);
  return `Engineering report for ${name} (seed ${r.seed}): ${r.summary}
Score ${r.score}. Progress toward the goal ${(r.progress * 100).toFixed(0)}%. Time ${m.timeSeconds.toFixed(1)}s. Distance driven ${m.distance.toFixed(0)} units (straight-line ${m.straightLine.toFixed(0)}, route efficiency ${(m.routeEfficiency * 100).toFixed(0)}%). Energy used ${m.energyUsed.toFixed(0)}, battery left ${m.batteryLeft.toFixed(0)}%, integrity left ${m.integrityLeft.toFixed(0)}%, collisions ${m.collisions}. Peak controller cycles ${m.cyclesMax}, ticks cut off by the cycle budget ${m.truncatedTicks}.
Events:
${r.events.map((e) => `- ${e.t.toFixed(1)}s ${e.text}`).join("\n") || "- none"}
${r.board ? `\nThe robot ran an Arduino sketch on a simulated Uno.${r.board.crashed ? ` The board crashed: ${r.board.crashed}` : ""}${r.board.notes.map((n) => ` ${n}`).join("")} Last Serial Monitor output:\n${r.board.serial.slice(-20).map((l) => `${l.t.toFixed(2)}s ${l.text}`).join("\n") || "(nothing printed)"}\n` : ""}
My blueprint was:
${bp}
Please explain what you think went wrong and suggest an improved blueprint in the same format.`;
}

export function DebriefScene({ onRun, busy }: { onRun: (seed?: number) => void; busy: boolean }) {
  const s = useSession();
  const st = getStore();
  const [copied, setCopied] = useState<string | null>(null);
  const run = s.run;
  const c = getChallenge(run?.challengeId ?? s.challengeId) ?? CHALLENGES[0];
  const copy = async (k: string, text: string) => { try { await navigator.clipboard.writeText(text); setCopied(k); setTimeout(() => setCopied(null), 1800); } catch { /* blocked */ } };

  if (!run) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-4 p-6 text-center">
        <p className="font-display text-2xl text-foreground">Nothing to review yet</p>
        <p className="max-w-sm text-sm text-muted">The debrief appears after a mission.</p>
        <button type="button" className="btn-gold" onClick={() => st.go("workshop")}>Go to the workshop</button>
      </div>
    );
  }
  const r = run.result, m = metricsOf(r), stats = statsOf(s.blueprint);
  const rows: [string, string][] = [
    ["Outcome", r.ok ? "Goal reached" : r.cause], ["Score", String(r.score)], ["Progress", `${(r.progress * 100).toFixed(0)}%`],
    ["Time", `${m.timeSeconds.toFixed(1)}s of ${r.limit ?? c.limit}s`], ["Distance driven", `${m.distance.toFixed(0)} units`], ["Route efficiency", `${(m.routeEfficiency * 100).toFixed(0)}%`],
    ["Top speed", `${m.maxSpeed.toFixed(1)} u/s`], ["Energy used", `${m.energyUsed.toFixed(0)} of ${stats.capacity}`], ["Battery left", `${m.batteryLeft.toFixed(0)}%`],
    ["Integrity left", `${m.integrityLeft.toFixed(0)}%`], ["Collisions", String(m.collisions)], ...(r.board ? [["Arduino SRAM peak", `${r.board.ramPeak} of 2048 B`], ["Board", r.board.crashed ? "Crashed" : "Ran to the end"]] as [string, string][]
      : [["Peak controller load", `${m.cyclesMax} of ${stats.cycles} cycles`], ["Ticks cut off", String(m.truncatedTicks)]] as [string, string][]), ["Floors visited", String(m.floorsVisited)],
  ];
  return (
    <div className="h-full overflow-y-auto p-5 sm:p-8">
      <div className="mx-auto max-w-5xl">
        <p className="eyebrow mb-1">Engineering debrief · {c.name} · seed {r.seed}</p>
        <h2 className={`font-display text-3xl sm:text-4xl ${r.ok ? "text-signal" : "text-red-300"}`}>{r.ok ? "Mission complete" : "Mission failed"}</h2>
        <p className="mt-1 text-sm text-muted">{r.summary}</p>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {rows.map(([k, v]) => (
            <div key={k} className="rounded-xl border border-signal/20 p-3"><p className="text-[0.62rem] uppercase tracking-[0.18em] text-faint">{k}</p><p className="mt-0.5 font-mono text-sm text-foreground">{v}</p></div>
          ))}
        </div>

        <div className="mt-8 grid gap-8 md:grid-cols-2">
          <section>
            <p className="eyebrow mb-2">Timeline</p>
            {r.events.length === 0 ? <p className="text-sm text-faint">No events were recorded.</p> : (
              <ol className="space-y-1">
                {r.events.map((e, i) => (
                  <li key={i}><button type="button" onClick={() => st.set({ scene: "arena", seekTime: e.t })} className="flex w-full gap-3 rounded-lg px-2 py-1 text-left text-sm text-muted hover:bg-white/[0.04] hover:text-foreground"><span className="w-12 shrink-0 font-mono text-xs text-faint">{e.t.toFixed(1)}s</span>{e.text}</button></li>
                ))}
              </ol>
            )}
            <p className="mt-2 text-xs text-faint">Select an event to watch that moment in the arena.</p>
            {r.board && (
              <div className="mt-5">
                <p className="eyebrow mb-2">Serial monitor (115200 baud as printed)</p>
                {r.board.crashed && <p className="mb-2 text-sm text-red-300">The board crashed: {r.board.crashed}</p>}
                {r.board.notes.length > 0 && <ul className="mb-2 list-disc space-y-1 pl-5 text-sm text-amber-200/85">{r.board.notes.map((n, i) => <li key={i}>{n}</li>)}</ul>}
                <pre aria-label="Serial monitor output" className="max-h-64 overflow-y-auto rounded-lg border border-white/10 bg-black/50 p-3 font-mono text-xs leading-relaxed text-signal/90">
                  {r.board.serial.length ? r.board.serial.map((l) => `${l.t.toFixed(2).padStart(6)}s  ${l.text}`).join("\n") : "Nothing was printed. Call Serial.begin(115200) in setup(), then Serial.println()."}
                </pre>
                <p className="mt-1 text-xs text-faint">Peak SRAM in use (estimate): {r.board.ramPeak} of 2048 bytes.{r.board.approxTicks > 0 ? ` On ${r.board.approxTicks} ticks the sketch ran so long without waiting that the simulator skipped ahead; add a delay() to your loop.` : ""}</p>
              </div>
            )}
          </section>
          <section>
            <p className="eyebrow mb-2">Next</p>
            <div className="flex flex-wrap gap-2">
              <button type="button" className="btn-gold btn-sm" disabled={busy} onClick={() => onRun(r.seed)}><RotateCcw size={14} /> Same map again</button>
              <button type="button" className="btn-ghost btn-sm" disabled={busy} onClick={() => onRun()}><Dices size={14} /> New map</button>
              <button type="button" className="btn-ghost btn-sm" onClick={() => st.go("workshop")}><Wrench size={14} /> Back to the workshop</button>
            </div>
            <button type="button" className="btn-ghost btn-sm mt-3" onClick={() => copy("report", reportText(c.name, r, s.blueprint.arduino !== undefined ? serializeEnvelope(s.blueprint) : serialize(s.blueprint)))}>
              {copied === "report" ? <Check size={14} /> : <Copy size={14} />} Copy report for my AI
            </button>
            <p className="mt-2 text-xs text-faint">The report lists what was measured and what happened. It does not contain a suggested fix: working that out with your AI is the game.</p>
            {s.stress && (
              <div className="mt-5 rounded-xl border border-signal/20 p-4">
                <p className="eyebrow mb-1">Stress test</p>
                <p className="font-display text-xl text-foreground">{s.stress.wins} of {s.stress.runs} maps cleared</p>
                <p className="mt-1 text-xs text-muted">Average score {s.stress.avgScore}. {Object.entries(s.stress.causes).map(([k, v]) => `${k}: ${v}`).join(" · ")}</p>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
