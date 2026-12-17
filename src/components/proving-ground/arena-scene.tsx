"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, ChevronUp, ClipboardList, Pause, Play } from "lucide-react";
import { ARENA } from "@/game/robotics/world";
import { DT, type RunResult } from "@/game/robotics/sim";
import { CHALLENGES, getChallenge } from "@/game/robotics/briefing";
import { NO_OVERLAYS, type OverlayFlags } from "@/game/geometry/overlays";
import { OverlayChips } from "@/components/robotics/overlay-chips";
import { drawArena } from "@/components/robotics/draw-arena";
import type { CameraMode } from "@/game/proving-ground/session";
import { getStore, useSession } from "./use-session";

import { ViewBoundary, prefers2d, remember2d } from "./view-boundary";

const ArenaView = dynamic(() => import("@/components/robotics/voxel-scene").then((m) => m.ArenaView), { ssr: false });

const MODES: { id: CameraMode; label: string }[] = [
  { id: "follow", label: "Follow" }, { id: "orbit", label: "Orbit" }, { id: "iso", label: "Isometric" }, { id: "top", label: "Top-down" },
];

function Bar({ label, value, tone }: { label: string; value: number; tone: string }) {
  return (
    <div>
      <div className="flex justify-between text-[0.65rem] uppercase tracking-[0.18em] text-muted"><span>{label}</span><span>{Math.round(value)}%</span></div>
      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/10"><div className={`h-full ${tone}`} style={{ width: `${Math.max(0, Math.min(100, value))}%` }} /></div>
    </div>
  );
}

/** The simulation arena: the whole viewport is the 3D world; instruments are overlays you can collapse. */
export function ArenaScene() {
  const s = useSession();
  const run = s.run;
  if (!run) return <NoRun />;
  return <Playback key={run.result.seed + ":" + run.result.frames.length} res={run.result} challengeId={run.challengeId} />;
}

function NoRun() {
  const st = getStore();
  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 p-6 text-center">
      <p className="font-display text-2xl text-foreground">No mission is running</p>
      <p className="max-w-sm text-sm text-muted">Launch from the workshop to send your robot into a freshly generated map.</p>
      <button type="button" className="btn-gold" onClick={() => st.go("workshop")}>Go to the workshop</button>
    </div>
  );
}

function Playback({ res, challengeId }: { res: RunResult; challengeId: string }) {
  const s = useSession();
  const st = getStore();
  const c = getChallenge(challengeId) ?? CHALLENGES[0];
  const last = res.frames.length - 1;
  const [frame, setFrame] = useState(() => (s.seekTime != null ? Math.min(last, Math.round(s.seekTime / DT)) : 0));
  const [playing, setPlaying] = useState(s.seekTime == null);
  const [speed, setSpeed] = useState(2);
  const [panel, setPanel] = useState(() => typeof window === "undefined" || window.innerWidth >= 640);
  const [flat, setFlat] = useState(prefers2d);
  const [viewError, setViewError] = useState<string | null>(null);
  const [ov, setOv] = useState<OverlayFlags>(NO_OVERLAYS);
  const [revealed, setRevealed] = useState(false);
  const hidden = s.blind && !revealed;
  const canvas = useRef<HTMLCanvasElement>(null);
  const ended = frame >= last;

  useEffect(() => { if (s.seekTime != null) st.set({ seekTime: null }); }, [s.seekTime, st]);

  useEffect(() => {
    if (!playing) return;
    let raf = 0, prev = performance.now(), acc = frame;
    const step = (now: number) => {
      acc += (Math.max(0, now - prev) / 1000) * 20 * speed; prev = now;
      const n = Math.max(0, Math.min(last, Math.floor(acc)));
      setFrame(n);
      if (n >= last) { setPlaying(false); return; }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, speed, last]);

  useEffect(() => {
    const cv = canvas.current;
    if (!flat || !cv) return;
    const ctx = cv.getContext("2d");
    if (ctx) drawArena(ctx, res, frame, cv.width / ARENA.w);
  }, [flat, res, frame]);

  const f = res.frames[Math.min(frame, last)];
  const prevF = res.frames[Math.max(0, Math.min(frame, last) - 1)];
  const speedNow = Math.hypot(f.x - prevF.x, f.y - prevF.y) / DT;
  const t = frame * DT;
  const events = res.events.filter((e) => e.t <= t + 0.001);

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#0d1a1b]">
      {hidden
        ? (
          <div className="flex h-full flex-col items-center justify-end gap-2 px-4 pb-28 text-center">
            <p className="font-display text-2xl text-foreground">Blind run</p>
            <p className="max-w-sm text-sm text-muted">The map is hidden. Watch the instruments and the log, then reveal the map when it ends.</p>
            <ul aria-label="Event log" className="mt-3 max-h-48 w-full max-w-md space-y-0.5 overflow-y-auto text-left font-mono text-xs text-muted">
              {events.map((e, i) => <li key={i}><span className="text-faint">{e.t.toFixed(1)}s</span> {e.text}</li>)}
            </ul>
          </div>
        )
        : flat
        ? <div className="flex h-full items-center justify-center p-2"><canvas ref={canvas} width={960} height={480} className="max-h-full max-w-full rounded-lg" aria-label="2D replay of the run" /></div>
        : <ViewBoundary onFail={(m) => { remember2d(); setViewError(m); setFlat(true); }}><ArenaView res={res} bp={s.blueprint} frame={frame} mode={s.camera} quality={s.quality} overlays={ov} onFail={(m) => { remember2d(); if (m) { setViewError(m); fetch("/api/log-error", { method: "POST", headers: { "content-type": "application/json" }, keepalive: true, body: JSON.stringify({ message: `Arena 3D view: ${m}`.slice(0, 500), path: location.pathname }) }).catch(() => {}); } setFlat(true); }} /></ViewBoundary>}
      {viewError && (
        <p role="alert" className="absolute left-1/2 top-3 z-20 max-w-md -translate-x-1/2 rounded-lg border border-amber-300/30 bg-black/80 px-3 py-2 text-center text-xs text-amber-100">
          The 3D view hit a problem, so this replay is shown in 2D. Your run is intact. If you tell Shane, include this: <span className="font-mono">{viewError}</span>
        </p>
      )}

      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-3 p-3">
        <div className="pointer-events-auto rounded-xl bg-black/50 px-3 py-2 backdrop-blur-md">
          <p className="text-[0.65rem] uppercase tracking-[0.2em] text-signal">{c.name}</p>
          <p className="text-xs text-foreground">{res.world.checkpoints.length ? `Visit ${res.world.checkpoints.length} checkpoints in order, then the goal` : res.world.crate ? "Deliver the crate to the goal zone" : res.world.levels > 1 ? `Reach the goal on floor ${res.world.goalLevel + 1}` : "Reach the goal beacon"}</p>
          <p className="mt-0.5 font-mono text-xs text-muted">T {t.toFixed(1)}s / {res.limit ?? c.limit}s{res.world.levels > 1 ? ` · floor ${Math.round(f.lvl) + 1}/${res.world.levels}` : ""}</p>
        </div>
        <div className="pointer-events-auto w-56 rounded-xl bg-black/50 p-3 backdrop-blur-md">
          <button type="button" onClick={() => setPanel((p) => !p)} className="flex w-full items-center justify-between text-[0.65rem] uppercase tracking-[0.2em] text-signal" aria-expanded={panel}>
            Telemetry {panel ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
          {panel && (
            <div className="mt-2 space-y-2">
              <Bar label="Battery" value={f.battery} tone="bg-signal" />
              {f.ch === 1 && <p className="-mt-1 mb-1 text-[0.65rem] uppercase tracking-[0.2em] text-[#7cf0a0]" role="status">⚡ Charging</p>}
              <Bar label="Integrity" value={f.integrity} tone="bg-red-400" />
              <p className="font-mono text-xs text-muted">Speed {speedNow.toFixed(1)} u/s · wheels {f.l.toFixed(1)} / {f.r.toFixed(1)}</p>
              <ul className="max-h-24 space-y-0.5 overflow-hidden text-[0.7rem] text-muted">
                {events.slice(-4).map((e, i) => <li key={i}><span className="text-faint">{e.t.toFixed(1)}s</span> {e.text}</li>)}
              </ul>
              {res.board && (
                <div aria-label="Serial monitor" className="rounded border border-white/10 bg-black/40 p-1.5">
                  <p className="text-[0.6rem] uppercase tracking-[0.2em] text-faint">Serial monitor</p>
                  <ul className="max-h-20 space-y-0 overflow-hidden font-mono text-[0.68rem] text-signal/90">
                    {res.board.serial.filter((l) => l.t <= t + 0.001).slice(-4).map((l, i) => <li key={i} className="truncate">{l.text}</li>)}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {ended && (
        <div className="absolute inset-x-0 top-1/3 flex flex-col items-center gap-3 px-4 text-center">
          <p className={`font-display text-3xl drop-shadow ${res.ok ? "text-signal" : "text-red-300"}`}>{res.ok ? "Mission complete" : "Mission failed"}</p>
          <p className="max-w-md text-sm text-foreground drop-shadow">{res.summary}</p>
          <div className="flex flex-wrap justify-center gap-2">
            <button type="button" className="btn-gold" onClick={() => st.go("debrief")}><ClipboardList size={16} /> Engineering debrief</button>
            {hidden && <button type="button" className="btn-ghost" onClick={() => setRevealed(true)}>Reveal the map</button>}
          </div>
        </div>
      )}

      <div className="absolute inset-x-0 bottom-0 space-y-2 bg-gradient-to-t from-black/70 to-transparent p-3 pt-8">
        <div className="mx-auto flex max-w-3xl items-center gap-3">
          <button type="button" className="btn-ghost btn-sm" aria-label={playing ? "Pause" : "Play"} onClick={() => { if (ended) setFrame(0); setPlaying((p) => !p); }}>{playing ? <Pause size={14} /> : <Play size={14} />}</button>
          <input type="range" min={0} max={last} value={frame} className="flex-1" aria-label="Scrub the replay" onChange={(e) => { setPlaying(false); setFrame(Number(e.target.value)); }} />
          <select className="field !w-auto !py-1 text-xs" value={speed} onChange={(e) => setSpeed(Number(e.target.value))} aria-label="Simulation speed">
            {[0.5, 1, 2, 4, 8].map((v) => <option key={v} value={v}>{v}×</option>)}
          </select>
        </div>
        {!flat && !hidden && (
          <div className="mx-auto flex max-w-3xl flex-wrap justify-center gap-1.5" role="group" aria-label="Camera">
            {MODES.map((m) => (
              <button key={m.id} type="button" onClick={() => st.set({ camera: m.id })} aria-pressed={s.camera === m.id}
                className={`rounded-full border px-3 py-1 text-xs backdrop-blur-sm ${s.camera === m.id ? "border-signal bg-signal/25 text-foreground" : "border-signal/25 bg-black/30 text-muted"}`}>{m.label}</button>
            ))}
            <OverlayChips value={ov} onChange={setOv} className="justify-center" />
          </div>
        )}
      </div>
    </div>
  );
}
