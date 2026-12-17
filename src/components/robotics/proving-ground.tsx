"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Bot, Check, Copy, Dices, Pause, Play, RotateCcw, Zap } from "lucide-react";
import {
  DEFAULT_BLUEPRINT, STARTER_BLUEPRINT, parseBlueprint, serialize, statsOf,
  type Blueprint,
} from "@/game/robotics/parts";
import { CHALLENGES, aiPrompt, getChallenge } from "@/game/robotics/briefing";
import dynamic from "next/dynamic";
import { Workbench } from "./workbench";

const ArenaView = dynamic(() => import("./voxel-scene").then((m) => m.ArenaView), { ssr: false });
import { DT, runChallenge, stressTest, type RunResult, type StressSummary } from "@/game/robotics/sim";
import { ARENA } from "@/game/robotics/world";
import { drawArena } from "./draw-arena";

const DRAFT_KEY = "pg-draft-v1";

export function ProvingGround() {
  const [cid, setCid] = useState(CHALLENGES[0].id);
  const [bp, setBp] = useState<Blueprint>(DEFAULT_BLUEPRINT);
  const [importText, setImportText] = useState("");
  const [importErrors, setImportErrors] = useState<string[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [res, setRes] = useState<RunResult | null>(null);
  const [stress, setStress] = useState<StressSummary | null>(null);
  const [frame, setFrame] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(2);
  const [seedText, setSeedText] = useState("");
  const [copied, setCopied] = useState<string | null>(null);
  const [view, setView] = useState<"3d" | "2d">("3d");
  const [follow, setFollow] = useState(false);
  const [resetNote, setResetNote] = useState<string | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const challenge = getChallenge(cid) ?? CHALLENGES[0];
  const st = useMemo(() => statsOf(bp), [bp]);

  const loaded = useRef(false);
  useEffect(() => {
    // Restore the saved draft after first paint (kept out of the initial render so server and client markup match).
    const id = setTimeout(() => {
      try {
        const raw = localStorage.getItem(DRAFT_KEY);
        if (raw) { const p = parseBlueprint(raw); if (p.ok) setBp(p.blueprint); }
      } catch { /* storage unavailable */ }
      loaded.current = true;
    }, 0);
    return () => clearTimeout(id);
  }, []);
  useEffect(() => {
    if (!loaded.current) return;
    try { localStorage.setItem(DRAFT_KEY, serialize(bp)); } catch { /* ignore */ }
  }, [bp]);

  const up = <K extends keyof Blueprint>(k: K, v: Blueprint[K]) => { setBp((b) => ({ ...b, [k]: v })); };

  const opts = (seed: number) => ({ seed, limit: challenge.limit, gen: challenge.gen, budget: challenge.budget });

  const run = useCallback((seed: number) => {
    setStress(null);
    const out = runChallenge(bp, opts(seed));
    if (!out.ok) { setErrors(out.errors); return; }
    setErrors([]); setRes(out.result); setFrame(0); setPlaying(true); setSeedText(String(seed));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bp, challenge]);

  const newSeed = () => 1 + Math.floor(Math.random() * 999999);
  const doStress = () => {
    const s = stressTest(bp, opts(newSeed()), 10);
    if ("errors" in s) { setErrors(s.errors); return; }
    setErrors([]); setStress(s);
  };

  useEffect(() => {
    if (!playing || !res) return;
    let raf = 0, last = performance.now(), acc = frame;
    const step = (now: number) => {
      acc += (Math.max(0, now - last) / 1000) * 20 * speed; last = now;
      const next = Math.max(0, Math.min(res.frames.length - 1, Math.floor(acc)));
      setFrame(next);
      if (next >= res.frames.length - 1) { setPlaying(false); return; }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, res, speed]);

  useEffect(() => {
    const c = canvas.current;
    if (!c || !res) return;
    const ctx = c.getContext("2d");
    if (ctx) drawArena(ctx, res, frame, c.width / ARENA.w);
  }, [res, frame, view]);

  const copy = async (key: string, text: string) => {
    try { await navigator.clipboard.writeText(text); setCopied(key); setTimeout(() => setCopied(null), 1800); } catch { /* clipboard blocked */ }
  };
  /** If a whole blueprint lands in the program box, load it properly instead of failing on line 1. */
  const onProgramText = (v: string) => {
    if (/^\s*(```\w*\s*)?chassis\s*:/im.test(v)) {
      const p = parseBlueprint(v);
      if (p.ok) { setBp(p.blueprint); setImportErrors([]); return; }
      setImportErrors(p.errors); setImportText(v); return;
    }
    up("program", v);
  };
  const doImport = () => {
    const p = parseBlueprint(importText);
    if (!p.ok) { setImportErrors(p.errors); return; }
    setImportErrors([]); setBp(p.blueprint); setImportText("");
  };

  const f = res ? res.frames[Math.min(frame, res.frames.length - 1)] : null;
  const visibleEvents = res ? res.events.filter((e) => e.t <= frame * DT + 0.001) : [];

  return (
    <div className="mx-auto max-w-6xl px-6 pb-20">
      <div className="mb-6 flex flex-wrap gap-2" role="tablist" aria-label="Challenges">
        {CHALLENGES.map((c) => (
          <button key={c.id} role="tab" aria-selected={c.id === cid} onClick={() => { setCid(c.id); setRes(null); setStress(null); setErrors([]); }}
            className={`rounded-full border px-4 py-1.5 text-sm transition ${c.id === cid ? "border-signal bg-signal/15 text-foreground" : "border-signal/25 text-muted hover:text-foreground"}`}>
            {c.name}
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.05fr_1fr]">
        <div className="space-y-6">
          <section className="arcane-card static p-6">
            <p className="eyebrow mb-1">Briefing</p>
            <h2 className="font-display text-2xl text-foreground">{challenge.name}</h2>
            <p className="mt-2 text-sm text-muted">{challenge.story}</p>
            <p className="mt-3 text-sm text-muted">Reach the goal in <b className="text-foreground">{challenge.limit}s</b>. Budget: <b className="text-foreground">{challenge.budget.cost}</b> cost, <b className="text-foreground">{challenge.budget.mass}</b> kg.</p>
            <div className="mt-4 grid gap-4 text-sm sm:grid-cols-3">
              {([["Hazards", challenge.intel.hazards], ["Moving terrain", challenge.intel.terrain], ["Moving objects", challenge.intel.objects]] as const).map(([h, items]) => (
                <div key={h}>
                  <p className="eyebrow mb-1">{h}</p>
                  {items.length ? <ul className="space-y-1.5 text-xs leading-relaxed text-muted">{items.map((i) => <li key={i}>{i}</li>)}</ul> : <p className="text-xs text-faint">None.</p>}
                </div>
              ))}
            </div>
            <p className="mt-4 text-xs text-faint">You are never shown the map in advance. A new one is generated every time you run, so design for any layout, not one you saw.</p>
            <p className="mt-2 text-xs text-faint">The AI copy contains only the game rules and the RobotScript structure. Describe this challenge to your AI in your own words, then paste its blueprint back in.</p>
            <button type="button" className="btn-ghost btn-sm mt-4" onClick={() => copy("ai", aiPrompt())}>
              {copied === "ai" ? <Check size={14} /> : <Copy size={14} />} Copy the rules for your AI
            </button>
          </section>

          <section className="arcane-card static space-y-4 p-6">
            <Workbench bp={bp} budget={challenge.budget} onChange={setBp} />
            <label className="block">
              <span className="eyebrow mb-1 block">Program (RobotScript)</span>
              <textarea className="field h-56 w-full font-mono text-xs" spellCheck={false} data-gramm="false" data-gramm_editor="false" data-enable-grammarly="false" value={bp.program} onChange={(e) => onProgramText(e.target.value)} />
            </label>
          </section>

          <section className="arcane-card static p-6">
            <p className="eyebrow mb-2">Copy and paste</p>
            <div className="mb-3 flex flex-wrap gap-2">
              <button type="button" className="btn-ghost btn-sm" onClick={() => copy("bp", serialize(bp))}>{copied === "bp" ? <Check size={14} /> : <Copy size={14} />} Copy my blueprint</button>
              <button type="button" className="btn-ghost btn-sm" onClick={() => { setBp(STARTER_BLUEPRINT); setResetNote("Loaded the starter robot (built for Tidal Crossing)."); }}><Bot size={14} /> Load starter robot</button>
              <button type="button" className="btn-ghost btn-sm" onClick={() => { setBp(DEFAULT_BLUEPRINT); setResetNote(null); }}><RotateCcw size={14} /> Reset</button>
            </div>
            {resetNote && <p className="mb-3 text-xs text-muted">{resetNote} It clears most Tidal Crossing maps but not all, so try Run challenge and Stress test, then improve it.</p>}
            <textarea className="field h-32 w-full font-mono text-xs" spellCheck={false} data-gramm="false" data-gramm_editor="false" data-enable-grammarly="false" placeholder="Paste a blueprint here (from your AI or a friend), then press Load." value={importText} onChange={(e) => setImportText(e.target.value)} />
            <button type="button" className="btn-gold btn-sm mt-2" disabled={!importText.trim()} onClick={doImport}>Load pasted blueprint</button>
            {importErrors.length > 0 && <ul role="alert" className="mt-3 space-y-1 text-xs text-red-400">{importErrors.map((e) => <li key={e}>{e}</li>)}</ul>}
          </section>
        </div>

        <div className="space-y-6 lg:sticky lg:top-24 lg:self-start">
          <section className="arcane-card static p-4">
            {res ? (
              view === "3d" ? (
                <div className="aspect-[2/1] overflow-hidden rounded-lg">
                  <ArenaView res={res} bp={bp} frame={frame} follow={follow} onFail={() => setView("2d")} />
                </div>
              ) : (
                <canvas ref={canvas} width={960} height={480} className="w-full rounded-lg" aria-label="Replay of the run" />
              )
            ) : (
              <div className="flex aspect-[2/1] items-center justify-center rounded-lg border border-dashed border-signal/25 px-6 text-center text-sm text-faint">
                The map is hidden until you run. Press Run challenge to generate one.
              </div>
            )}
            {res && (
              <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                <button type="button" className={`rounded-full border px-3 py-1 ${view === "3d" ? "border-signal bg-signal/15 text-foreground" : "border-signal/25 text-muted"}`} onClick={() => setView("3d")}>3D</button>
                <button type="button" className={`rounded-full border px-3 py-1 ${view === "2d" ? "border-signal bg-signal/15 text-foreground" : "border-signal/25 text-muted"}`} onClick={() => setView("2d")}>2D map</button>
                {view === "3d" && <button type="button" aria-pressed={follow} className={`rounded-full border px-3 py-1 ${follow ? "border-signal bg-signal/15 text-foreground" : "border-signal/25 text-muted"}`} onClick={() => setFollow((f) => !f)}>Follow robot</button>}
              </div>
            )}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button type="button" className="btn-gold" onClick={() => run(newSeed())}><Zap size={16} /> Run challenge</button>
              <button type="button" className="btn-ghost btn-sm" onClick={doStress}><Dices size={14} /> Stress test ×10</button>
              {res && <button type="button" className="btn-ghost btn-sm" onClick={() => run(res.seed)}>Same map again</button>}
            </div>
            {res && (
              <>
                <div className="mt-3 flex items-center gap-3">
                  <button type="button" className="btn-ghost btn-sm" onClick={() => { if (frame >= res.frames.length - 1) setFrame(0); setPlaying((p) => !p); }} aria-label={playing ? "Pause" : "Play"}>
                    {playing ? <Pause size={14} /> : <Play size={14} />}
                  </button>
                  <input type="range" min={0} max={res.frames.length - 1} value={frame} aria-label="Scrub replay" className="flex-1" onChange={(e) => { setPlaying(false); setFrame(Number(e.target.value)); }} />
                  <select className="field !w-auto !py-1 text-xs" value={speed} onChange={(e) => setSpeed(Number(e.target.value))} aria-label="Replay speed">
                    {[1, 2, 4, 8].map((s) => <option key={s} value={s}>{s}×</option>)}
                  </select>
                </div>
                {f && <p className="mt-2 text-xs text-muted">t {(frame * DT).toFixed(1)}s · battery {f.battery.toFixed(0)}% · integrity {f.integrity.toFixed(0)}%</p>}
              </>
            )}
          </section>

          {errors.length > 0 && (
            <section role="alert" className="arcane-card static border-red-500/40 p-5">
              <p className="eyebrow mb-2 text-red-400">Cannot run yet</p>
              <ul className="space-y-1 text-sm text-red-300">{errors.map((e) => <li key={e}>{e}</li>)}</ul>
            </section>
          )}

          {res && (
            <section className="arcane-card static p-5">
              <p className="eyebrow mb-1">{res.ok ? "Success" : "Run failed"}</p>
              <p className="font-display text-xl text-foreground">{res.summary}</p>
              <p className="mt-1 text-sm text-muted">Score {res.score} · seed <button type="button" className="underline decoration-dotted" onClick={() => copy("seed", seedText)}>{res.seed}</button>{copied === "seed" && " (copied)"}</p>
              <p className="mt-1 text-xs text-faint">Peak program use {res.stats.cyclesMax}/{st.cycles} cycles{res.stats.truncatedTicks ? ` · cut off on ${res.stats.truncatedTicks} ticks` : ""} · energy used {res.stats.energyUsed.toFixed(0)}/{st.capacity}</p>
              <ul className="mt-3 max-h-40 space-y-1 overflow-auto text-xs text-muted">
                {visibleEvents.map((e, i) => <li key={i}><span className="text-faint">{e.t.toFixed(1)}s</span> {e.text}</li>)}
              </ul>
              <button type="button" className="btn-ghost btn-sm mt-3" onClick={() => copy("report", reportText(challenge.name, res, bp))}>
                {copied === "report" ? <Check size={14} /> : <Copy size={14} />} Copy result for my AI
              </button>
            </section>
          )}

          {stress && (
            <section className="arcane-card static p-5">
              <p className="eyebrow mb-1">Stress test</p>
              <p className="font-display text-xl text-foreground">{stress.wins} of {stress.runs} maps cleared</p>
              <p className="mt-1 text-sm text-muted">Average score {stress.avgScore}. {Object.entries(stress.causes).map(([k, v]) => `${k}: ${v}`).join(" · ")}</p>
              <p className="mt-2 text-xs text-faint">A robust design clears most maps, not just lucky ones.</p>
              <button type="button" className="btn-ghost btn-sm mt-3" onClick={() => copy("stress", `Stress test on ${challenge.name} (10 different generated maps): cleared ${stress.wins}/10, average score ${stress.avgScore}. Outcomes: ${Object.entries(stress.causes).map(([k, v]) => `${k} ${v}`).join(", ")}. Please improve the design.`)}>
                {copied === "stress" ? <Check size={14} /> : <Copy size={14} />} Copy for my AI
              </button>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}

function reportText(name: string, r: RunResult, bp: Blueprint): string {
  return `Result for ${name} (seed ${r.seed}): ${r.summary} Score ${r.score}. Progress toward goal ${(r.progress * 100).toFixed(0)}%. Peak cycles ${r.stats.cyclesMax}, cut-off ticks ${r.stats.truncatedTicks}, battery left ${r.stats.batteryLeft.toFixed(0)}%, integrity left ${r.stats.integrityLeft.toFixed(0)}%.
Events:
${r.events.map((e) => `- ${e.t.toFixed(1)}s ${e.text}`).join("\n") || "- none"}

My blueprint was:
${serialize(bp)}
Please suggest an improved blueprint in the same format.`;
}
