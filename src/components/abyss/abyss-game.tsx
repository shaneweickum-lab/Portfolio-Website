"use client";

import { FullscreenGate, enterFullscreen } from "@/components/proving-ground/fullscreen-gate";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, Check, Copy, Dices, Pause, Play, Rocket, Volume2, VolumeX, Waves } from "lucide-react";
import { playAmbience, setMuted, sfx, stopAmbience, useMuted } from "@/components/proving-ground/sound";
import { AbyssTitle } from "./abyss-title";
import { ATM, G0, RHO_SEAWATER } from "@/engine/core/units";
import { stress } from "@/engine/pack";
import { ABYSS_CHALLENGES } from "@/game/abyss/challenges";
import { ABYSS_PACK, ABYSS_REFERENCE } from "@/game/abyss/pack";
import { DEFAULT_SUB, HULLS, SUB_BATTERIES, SUB_EXTRAS, SUB_SENSORS, subStats, TANKS, THRUSTERS, type SubDesign } from "@/game/abyss/parts";
import { ACTUATORS, ALL_SENSE, FREE_SENSE, type AbyssResult } from "@/game/abyss/sim";
import { compile } from "@/game/robotics/script";
import { drawDive } from "./abyss-view";

const KEY = "abyss-v1";
type Tab = "briefing" | "build" | "program" | "dive";
const UPLOAD_MISSING = "Please upload the proper program to start the challenge. Open the Program tab and press Upload to submersible.";
const UPLOAD_STALE = "The program was changed after the last upload, so the submersible still holds the old one. Please upload the proper program to start the challenge.";
const load = (): { design: SubDesign; challenge: string; uploaded: string | null } => {
  try { const j = JSON.parse(localStorage.getItem(KEY) ?? "null"); if (j && j.design && typeof j.design.program === "string" && subStats(j.design)) return { design: j.design, challenge: typeof j.challenge === "string" ? j.challenge : ABYSS_CHALLENGES[0].id, uploaded: typeof j.uploaded === "string" ? j.uploaded : null }; } catch { /* no storage */ }
  return { design: DEFAULT_SUB, challenge: ABYSS_CHALLENGES[0].id, uploaded: null };
};
const fmtTime = (s: number) => (s >= 60 ? `${Math.floor(s / 60)} min ${Math.round(s % 60)} s` : `${s.toFixed(0)} s`);

function Pick<T extends { id: string; label: string; cost: number; mass: number; note: string }>({ title, items, value, onPick }: { title: string; items: T[]; value: string; onPick: (id: string) => void }) {
  return (
    <fieldset className="rounded-xl border border-signal/20 p-3">
      <legend className="eyebrow px-1">{title}</legend>
      <div className="grid gap-1.5 sm:grid-cols-2">
        {items.map((p) => (
          <label key={p.id} className={`cursor-pointer rounded-lg border p-2 text-xs ${value === p.id ? "border-signal bg-signal/15" : "border-signal/15 hover:border-signal/40"}`}>
            <input type="radio" className="sr-only" checked={value === p.id} onChange={() => onPick(p.id)} />
            <span className="block text-sm text-foreground">{p.label}</span>
            <span className="block text-faint">cost {p.cost} · {p.mass} kg</span>
            <span className="mt-0.5 block leading-snug text-muted">{p.note}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function Many<T extends { id: string; label: string; cost: number; mass: number; note: string }>({ title, items, value, onToggle }: { title: string; items: T[]; value: string[]; onToggle: (id: string) => void }) {
  return (
    <fieldset className="rounded-xl border border-signal/20 p-3">
      <legend className="eyebrow px-1">{title}</legend>
      <div className="grid gap-1.5 sm:grid-cols-2">
        {items.map((p) => (
          <label key={p.id} className={`cursor-pointer rounded-lg border p-2 text-xs ${value.includes(p.id) ? "border-signal bg-signal/15" : "border-signal/15 hover:border-signal/40"}`}>
            <input type="checkbox" className="sr-only" checked={value.includes(p.id)} onChange={() => onToggle(p.id)} />
            <span className="block text-sm text-foreground">{p.label}</span>
            <span className="block text-faint">cost {p.cost} · {p.mass} kg</span>
            <span className="mt-0.5 block leading-snug text-muted">{p.note}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** Into the Abyss (preview): pick a dive, build a submersible, program it, dive, and watch the replay. */
export function AbyssGame() {
  const [state, setState] = useState<{ design: SubDesign; challenge: string; uploaded: string | null }>(() => ({ design: DEFAULT_SUB, challenge: ABYSS_CHALLENGES[0].id, uploaded: null }));
  const [tab, setTab] = useState<Tab>("briefing");
  const [busy, setBusy] = useState(false);
  const [run, setRun] = useState<AbyssResult | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [stressText, setStressText] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [frame, setFrame] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(10);
  const canvas = useRef<HTMLCanvasElement>(null);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => { const id = setTimeout(() => setState(load()), 0); return () => clearTimeout(id); }, []);
  // Title card once per browser session, and the deep-water ambience while this screen is open.
  const [title, setTitle] = useState(false);
  const [decided, setDecided] = useState(false);
  const muted = useMuted();
  useEffect(() => {
    let seen = true;
    try { seen = sessionStorage.getItem("abyss-intro-seen") === "1"; } catch { /* storage blocked: skip */ }
    const id = setTimeout(() => { setTitle(!seen); setDecided(true); }, 0);
    playAmbience("deep");
    const wake = () => playAmbience("deep");
    window.addEventListener("pointerdown", wake, { once: true });
    window.addEventListener("keydown", wake, { once: true });
    return () => { clearTimeout(id); window.removeEventListener("pointerdown", wake); window.removeEventListener("keydown", wake); stopAmbience(); };
  }, []);
  const endTitle = () => { void enterFullscreen(); sfx.start(true); setTitle(false); try { sessionStorage.setItem("abyss-intro-seen", "1"); } catch { /* storage blocked */ } };
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* storage blocked */ } }, [state]);

  const c = ABYSS_CHALLENGES.find((x) => x.id === state.challenge) ?? ABYSS_CHALLENGES[0];
  const d = state.design;
  const st = subStats(d);
  const intel = useMemo(() => ABYSS_PACK.briefing(c.spec), [c]);
  const compiled = useMemo(() => compile(d.program, [...FREE_SENSE, ...SUB_SENSORS.filter((s) => d.sensors.includes(s.id)).flatMap((s) => s.reads)], ALL_SENSE, { actuators: ACTUATORS, memLimit: 24 }), [d.program, d.sensors]);
  const setDesign = (p: Partial<SubDesign>) => { setState((s) => ({ ...s, design: { ...s.design, ...p } })); setRun(null); setStressText(null); };
  const toggle = (key: "sensors" | "extras", id: string) => setDesign({ [key]: d[key].includes(id) ? d[key].filter((x) => x !== id) : [...d[key], id] });

  const lift = st ? RHO_SEAWATER * st.volume - st.mass : 0;
  const crush = st ? ((st.hull.ratingAtm - 1) * ATM) / (RHO_SEAWATER * G0) : 0;

  const onBoard = state.uploaded !== null && state.uploaded === d.program;
  const uploadProblem = state.uploaded === null ? UPLOAD_MISSING : onBoard ? null : UPLOAD_STALE;
  const [flashing, setFlashing] = useState(false);
  const upload = () => {
    if (flashing) return;
    if (!compiled.ok) { setErrors(["Fix the errors first. The submersible will not accept a program that does not compile."]); return; }
    setErrors([]); setFlashing(true); sfx.select();
    setTimeout(() => { setState((s) => ({ ...s, uploaded: s.design.program })); setFlashing(false); sfx.start(true); }, 900);
  };
  const launch = () => {
    if (uploadProblem) { setErrors([uploadProblem]); setRun(null); setTab("dive"); return; }
    sfx.select();
    setBusy(true); setErrors([]); setStressText(null);
    setTimeout(() => {
      const out = ABYSS_PACK.run(d, { seed: 1 + Math.floor(Math.random() * 999999), challenge: c });
      setBusy(false);
      if (!out.ok) { setErrors(out.errors); setTab("dive"); return; }
      setRun(out.result); setFrame(0); setPlaying(true); setTab("dive");
    }, 30);
  };
  const runStress = () => {
    if (uploadProblem) { setErrors([uploadProblem]); setTab("dive"); return; }
    setBusy(true); setStressText(null);
    setTimeout(() => {
      const r = stress(ABYSS_PACK, d, c, 1 + Math.floor(Math.random() * 999999), 10);
      setBusy(false);
      if ("errors" in r) { setErrors(r.errors ?? []); setTab("dive"); return; }
      setStressText(`${r.wins} of ${r.runs} fresh seabeds cleared · ${Object.entries(r.causes).map(([k, v]) => `${k} ${v}`).join(", ")}`);
    }, 30);
  };

  // Playback.
  const frames = run?.frames ?? [];
  useEffect(() => {
    if (!playing || !run) return;
    const fr = run.frames;
    const dtFrame = fr.length > 1 ? fr[1].t - fr[0].t : 0.1;
    const id = setInterval(() => setFrame((i) => { const n = Math.min(fr.length - 1, i + Math.max(1, Math.round((speed * 0.05) / dtFrame))); if (n >= fr.length - 1) setPlaying(false); return n; }), 50);
    return () => clearInterval(id);
  }, [playing, run, speed]);
  // Drawing runs in its own animation loop (about 30 fps) so the water keeps moving while the replay is paused.
  const frameRef = useRef(0);
  useEffect(() => { frameRef.current = frame; }, [frame]);
  const tether = d.extras.includes("tether");
  useEffect(() => {
    const cv = canvas.current, el = box.current;
    if (!cv || !el || !run) return;
    const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    let raf = 0, last = 0, size = "";
    const draw = (now: number) => {
      raf = requestAnimationFrame(draw);
      if (now - last < 33 || document.hidden) return;
      last = now;
      const w = el.clientWidth, h = Math.max(260, Math.min(520, Math.round(w * 0.55)));
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const key = `${w}x${h}@${dpr}`;
      if (key !== size) { size = key; cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); cv.style.width = `${w}px`; cv.style.height = `${h}px`; }
      const ctx = cv.getContext("2d"); if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const index = Math.min(frameRef.current, run.frames.length - 1);
      const f = run.frames[index];
      drawDive(ctx, run.world, f, w, h, { tether, clock: still ? f.t : now / 1000, frames: run.frames, index });
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [run, tether, tab]);
  const f = frames[Math.min(frame, frames.length - 1)];

  const tabBtn = (id: Tab, label: string) => <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={`rounded-lg px-3 py-1.5 text-sm ${tab === id ? "bg-signal/20 text-foreground" : "text-muted hover:text-foreground"}`}>{label}</button>;

  return (
    <div data-wing="workshop" className="fixed inset-0 z-[80] flex flex-col overflow-hidden bg-[#030a10] text-foreground" style={{ paddingTop: "env(safe-area-inset-top)" }}>
      {title && <AbyssTitle onDone={endTitle} />}
      <FullscreenGate paused={!decided || title} title="Into the Abyss" />
      <header className="flex h-12 shrink-0 items-center gap-2 border-b border-signal/15 bg-black/40 px-2 sm:px-3">
        <Link href="/proving-ground" className="flex h-10 items-center gap-1 rounded-lg px-2 text-sm text-muted hover:text-foreground" aria-label="Back to the Proving Ground"><ArrowLeft size={16} /> <span className="hidden sm:inline">Proving Ground</span></Link>
        <Waves size={18} className="text-signal" aria-hidden />
        <span className="whitespace-nowrap font-display text-base sm:text-lg">Into the Abyss</span>
        <span className="hidden rounded-full border border-amber-400/40 px-2 py-0.5 text-[0.6rem] uppercase tracking-[0.15em] text-amber-200 sm:inline">Preview</span>
        <span className="flex-1" />
        <button type="button" onClick={() => setMuted(!muted)} aria-pressed={!muted} aria-label={muted ? "Turn sound on" : "Turn sound off"} className="flex h-10 w-10 items-center justify-center rounded-lg text-muted hover:bg-white/[0.05] hover:text-foreground">{muted ? <VolumeX size={16} /> : <Volume2 size={16} />}</button>
        <button type="button" className="btn-ghost btn-sm" disabled={busy} onClick={runStress}><Dices size={14} /> <span className="hidden sm:inline">Stress ×10</span></button>
        <button type="button" className="btn-gold btn-sm" disabled={busy} onClick={launch}><Rocket size={14} /> {busy ? "Diving…" : "Dive"}</button>
      </header>
      {stressText && <p role="status" className="border-b border-signal/15 bg-signal/10 px-4 py-2 text-center text-sm">{stressText}</p>}
      <div className="flex min-h-0 flex-1 flex-col md:flex-row">
        <nav aria-label="Dives" className="flex shrink-0 gap-2 overflow-x-auto border-b border-signal/15 p-3 md:w-60 md:flex-col md:overflow-y-auto md:border-b-0 md:border-r">
          {ABYSS_CHALLENGES.map((x, i) => (
            <button key={x.id} type="button" onClick={() => { setState((s) => ({ ...s, challenge: x.id })); setRun(null); setStressText(null); setErrors([]); setTab("briefing"); }} aria-current={x.id === c.id ? "true" : undefined}
              className={`shrink-0 rounded-xl border px-3 py-2 text-left text-sm md:w-full ${x.id === c.id ? "border-signal bg-signal/15 text-foreground" : "border-signal/20 text-muted hover:text-foreground"}`}>
              <span className="block text-[0.65rem] uppercase tracking-[0.2em] text-faint">Dive {i + 1}</span>{x.name}
            </button>
          ))}
        </nav>
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="flex shrink-0 gap-1 border-b border-white/10 px-3 py-1.5" role="tablist" aria-label="Dive steps">
            {tabBtn("briefing", "Briefing")}{tabBtn("build", "Build")}{tabBtn("program", "Program")}{tabBtn("dive", "Dive")}
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6">
            <div className="mx-auto max-w-4xl">
              {tab === "briefing" && (
                <div>
                  <p className="eyebrow mb-1">Dive briefing</p>
                  <h1 className="font-display text-3xl sm:text-4xl">{c.name}</h1>
                  <p className="mt-1 text-sm italic text-muted">{c.tagline}</p>
                  <p className="mt-4 text-sm leading-relaxed text-muted">{c.story}</p>
                  <div className="mt-5 grid grid-cols-2 gap-3 text-center">
                    {[["Time limit", fmtTime(c.limit)], ["Cost budget", String(c.budget.cost)]].map(([k, v]) => <div key={k} className="rounded-xl border border-signal/20 p-3"><p className="text-[0.65rem] uppercase tracking-[0.2em] text-faint">{k}</p><p className="font-display text-xl">{v}</p></div>)}
                  </div>
                  <div className="mt-6 grid gap-5 text-sm sm:grid-cols-3">
                    {([["Hazards", intel.hazards], ["Terrain", intel.terrain], ["Objectives and currents", intel.objects]] as const).map(([h, items]) => (
                      <div key={h}><p className="eyebrow mb-1">{h}</p>{items.length ? <ul className="space-y-1.5 text-xs leading-relaxed text-muted">{items.map((i) => <li key={i}>{i}</li>)}</ul> : <p className="text-xs text-faint">None.</p>}</div>
                    ))}
                  </div>
                  <p className="mt-6 text-xs text-faint">A new seabed is generated for every dive. The physics is real but simplified: weight against buoyancy, drag through moving water, and pressure of about one atmosphere per 10 m of seawater. Water density, temperature and the shape of the sub are kept simple; the Program tab lists exactly what is modelled.</p>
                  <div className="mt-6 flex flex-wrap gap-3">
                    <button type="button" className="btn-gold" onClick={() => setTab("build")}>Build the submersible</button>
                    <button type="button" className="btn-ghost" onClick={async () => { try { await navigator.clipboard.writeText(ABYSS_REFERENCE); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch { /* blocked */ } }}>{copied ? <Check size={16} /> : <Copy size={16} />} Copy the rules for my AI</button>
                  </div>
                </div>
              )}
              {tab === "build" && st && (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-2 text-center sm:grid-cols-4">
                    {[
                      ["Cost", `${st.cost} / ${c.budget.cost}`, st.cost > c.budget.cost],
                      ["Mass", `${st.mass.toFixed(1)} kg`, false],
                      ["Spare lift (tank empty)", `${lift >= 0 ? "+" : ""}${lift.toFixed(1)} kg`, lift < 0],
                      ["Crush depth", `about ${Math.round(crush)} m`, false],
                    ].map(([k, v, bad]) => <div key={String(k)} className={`rounded-xl border p-2 ${bad ? "border-red-400/60" : "border-signal/20"}`}><p className="text-[0.6rem] uppercase tracking-[0.15em] text-faint">{k}</p><p className="font-display text-lg">{v}</p></div>)}
                  </div>
                  <p className="text-xs leading-relaxed text-muted">Spare lift is how much the hull&apos;s buoyancy exceeds everything aboard. Positive floats with the tank empty; flooding the tank ({(st.tank.capacity * RHO_SEAWATER).toFixed(0)} kg of water) should make it negative so you can sink. Negative even when empty means it can only rise with its thrusters or by dropping weight.</p>
                  <Pick title="Hull" items={HULLS} value={d.hull} onPick={(id) => setDesign({ hull: id })} />
                  <Pick title="Thrusters" items={THRUSTERS} value={d.thrusters} onPick={(id) => setDesign({ thrusters: id })} />
                  <Pick title="Battery" items={SUB_BATTERIES} value={d.battery} onPick={(id) => setDesign({ battery: id })} />
                  <Pick title="Ballast tank" items={TANKS} value={d.tank} onPick={(id) => setDesign({ tank: id })} />
                  <Many title="Sensors" items={SUB_SENSORS} value={d.sensors} onToggle={(id) => toggle("sensors", id)} />
                  <Many title="Extras" items={SUB_EXTRAS} value={d.extras} onToggle={(id) => toggle("extras", id)} />
                </div>
              )}
              {tab === "program" && (
                <div className="grid gap-4 lg:grid-cols-[1fr_20rem]">
                  <div>
                    <textarea className="field min-h-[22rem] w-full font-mono text-xs leading-relaxed sm:text-sm" spellCheck={false} data-gramm="false" data-gramm_editor="false" data-enable-grammarly="false" autoCapitalize="off" autoCorrect="off" value={d.program} onChange={(e) => setDesign({ program: e.target.value })} aria-label="Submersible program" />
                    <p role="status" className={`mb-2 text-xs ${onBoard ? "text-signal" : "text-amber-200/90"}`}>{flashing ? "Writing the program to the submersible…" : onBoard ? "The submersible holds this program." : state.uploaded === null ? "No program on the submersible yet. It will not move until you upload one." : "You changed the program. The submersible still holds the previous upload."}</p>
                    {compiled.ok ? <p className="mt-2 text-xs text-signal">Compiles.</p> : <ul className="mt-2 space-y-1 text-xs text-red-300">{compiled.errors.map((e, i) => <li key={i}>Line {e.line}: {e.message}</li>)}</ul>}
                    <button type="button" className={`${onBoard ? "btn-ghost" : "btn-gold"} btn-sm mt-2 mr-2`} disabled={flashing} onClick={upload}>{flashing ? "Uploading…" : onBoard ? "Uploaded" : "Upload to submersible"}</button>
                    <button type="button" className="btn-ghost btn-sm mt-2" onClick={() => setDesign({ program: DEFAULT_SUB.program })}>Reset to the starter program</button>
                  </div>
                  <pre className="whitespace-pre-wrap rounded-xl border border-signal/20 p-3 text-[0.7rem] leading-relaxed text-muted">{ABYSS_REFERENCE}</pre>
                </div>
              )}
              {tab === "dive" && (
                <div>
                  {errors.length > 0 && <ul className="mb-3 space-y-1 rounded-xl border border-red-400/40 p-3 text-sm text-red-200">{errors.map((e) => <li key={e}>{e}</li>)}{errors.some((e) => e.startsWith("Please upload")) && <li><button type="button" className="btn-gold btn-sm mt-1" onClick={() => setTab("program")}>Open the Program tab</button></li>}</ul>}
                  {!run && errors.length === 0 && <p className="text-sm text-muted">Press <b>Dive</b> to launch on a freshly generated seabed.</p>}
                  {run && f && (
                    <>
                      <p className={`mb-2 text-sm ${run.ok ? "text-signal" : "text-amber-200"}`}>{run.summary} <span className="text-faint">Seed {run.seed}.</span></p>
                      <div ref={box} className="w-full overflow-hidden rounded-xl border border-signal/20">
                        <canvas ref={canvas} role="img" aria-label={`Replay of the dive: depth ${f.z.toFixed(0)} metres`} />
                      </div>
                      <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                        <button type="button" className="btn-ghost btn-sm" onClick={() => { if (frame >= frames.length - 1) setFrame(0); setPlaying((p) => !p); }} aria-label={playing ? "Pause" : "Play"}>{playing ? <Pause size={14} /> : <Play size={14} />}</button>
                        <input type="range" min={0} max={frames.length - 1} value={frame} onChange={(e) => { setPlaying(false); setFrame(Number(e.target.value)); }} className="min-w-40 flex-1" aria-label="Replay position" />
                        <label className="flex items-center gap-1 text-muted">Speed
                          <select className="field py-1 text-xs" value={speed} onChange={(e) => setSpeed(Number(e.target.value))}>{[1, 10, 60, 300].map((v) => <option key={v} value={v}>{v}×</option>)}</select>
                        </label>
                      </div>
                      <div className="mt-3 grid grid-cols-2 gap-2 text-center text-xs sm:grid-cols-6">
                        {[["Time", fmtTime(f.t)], ["Depth", `${f.z.toFixed(1)} m`], ["Pressure", `${(1 + f.z / 10.08).toFixed(1)} atm`], ["Ballast", `${Math.round(f.fill * 100)}%`], ["Battery", `${Math.round(f.bat * 100)}%`], ["Hull", `${Math.max(0, Math.round(f.hp))}`]].map(([k, v]) => (
                          <div key={k} className="rounded-lg border border-signal/20 p-2"><p className="text-[0.6rem] uppercase tracking-[0.15em] text-faint">{k}</p><p className="font-display text-base">{v}</p></div>
                        ))}
                      </div>
                      <div className="mt-4 grid gap-4 text-xs sm:grid-cols-2">
                        <div>
                          <p className="eyebrow mb-1">Event log</p>
                          {run.events.length ? <ul className="space-y-1 text-muted">{run.events.map((e, i) => <li key={i}><button type="button" className="text-left hover:text-foreground" onClick={() => { setPlaying(false); setFrame(Math.max(0, frames.findIndex((x) => x.t >= e.t))); }}>{fmtTime(e.t)}: {e.text}</button></li>)}</ul> : <p className="text-faint">Nothing notable.</p>}
                        </div>
                        <div>
                          <p className="eyebrow mb-1">Engineering numbers</p>
                          <ul className="space-y-1 text-muted">
                            <li>Deepest point: {run.stats.maxDepth.toFixed(0)} m ({run.stats.maxPressureAtm.toFixed(1)} atm)</li>
                            <li>Energy used: {run.stats.energyUsedWh.toFixed(0)} Wh, of which pumping ballast {run.stats.pumpWh.toFixed(1)} Wh</li>
                            <li>Impacts: {run.stats.hits}</li>
                          </ul>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
