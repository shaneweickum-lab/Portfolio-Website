"use client";

/**
 * Game sound, synthesised with the Web Audio API: no audio files. One shared context, created on the first user
 * gesture (browsers block sound before one). The player's mute choice is kept in localStorage; sound is on by default
 * at a low level and every screen that makes sound shows a mute button.
 */
import { useSyncExternalStore } from "react";

const KEY = "pg-sound-muted";
type Ambience = "pad" | "deep";

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let ambience: { kind: Ambience; stop: () => void } | null = null;
let wantAmbience: Ambience | null = null;
let muted = false;
let loaded = false;
const listeners = new Set<() => void>();

function readMuted() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try { muted = localStorage.getItem(KEY) === "1"; } catch { /* storage blocked: default on */ }
}

function ensure(): AudioContext | null {
  if (typeof window === "undefined") return null;
  readMuted();
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    try { ctx = new AC(); } catch { return null; }
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.6;
    master.connect(ctx.destination);
  }
  if (ctx.state === "suspended") void ctx.resume().catch(() => {});
  return ctx;
}

function noiseBuffer(c: AudioContext, seconds = 2): AudioBuffer {
  const b = c.createBuffer(1, Math.floor(c.sampleRate * seconds), c.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return b;
}

function tone(freq: number, dur: number, opts: { type?: OscillatorType; gain?: number; to?: number; delay?: number } = {}) {
  const c = ensure(); if (!c || !master || muted) return;
  const t = c.currentTime + (opts.delay ?? 0);
  const o = c.createOscillator(), g = c.createGain();
  o.type = opts.type ?? "sine";
  o.frequency.setValueAtTime(freq, t);
  if (opts.to) o.frequency.exponentialRampToValueAtTime(opts.to, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(opts.gain ?? 0.05, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master);
  o.start(t); o.stop(t + dur + 0.05);
}

/** Short interface sounds. */
export const sfx = {
  hover: () => tone(1320, 0.05, { gain: 0.018 }),
  select: () => { tone(660, 0.09, { type: "triangle", gain: 0.05 }); tone(990, 0.14, { type: "triangle", gain: 0.045, delay: 0.06 }); },
  back: () => tone(520, 0.12, { type: "triangle", gain: 0.04, to: 330 }),
  /** The swell when the player presses a key on a title screen. */
  start: (deep = false) => {
    const c = ensure(); if (!c || !master || muted) return;
    const t = c.currentTime;
    const n = c.createBufferSource(); n.buffer = noiseBuffer(c, 2.5);
    const f = c.createBiquadFilter(); f.type = "bandpass"; f.Q.value = 1.2;
    f.frequency.setValueAtTime(deep ? 120 : 200, t); f.frequency.exponentialRampToValueAtTime(deep ? 900 : 2400, t + 1.4);
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.12, t + 0.9); g.gain.exponentialRampToValueAtTime(0.0001, t + 2.2);
    n.connect(f).connect(g).connect(master); n.start(t); n.stop(t + 2.4);
    tone(deep ? 55 : 82, 1.8, { gain: 0.12, to: deep ? 41 : 61 });
    tone(deep ? 220 : 330, 1.2, { type: "triangle", gain: 0.03, delay: 0.5 });
  },
};

function startAmbience(kind: Ambience) {
  const c = ensure(); if (!c || !master) return;
  const out = c.createGain(); out.gain.setValueAtTime(0.0001, c.currentTime); out.gain.exponentialRampToValueAtTime(1, c.currentTime + 2.5);
  out.connect(master);
  const nodes: AudioScheduledSourceNode[] = [];
  const lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = kind === "deep" ? 260 : 420; lp.Q.value = 4;
  lp.connect(out);
  // A slow filter sweep keeps the drone breathing.
  const lfo = c.createOscillator(), lfoGain = c.createGain();
  lfo.frequency.value = kind === "deep" ? 0.05 : 0.08; lfoGain.gain.value = kind === "deep" ? 120 : 180;
  lfo.connect(lfoGain).connect(lp.frequency); lfo.start(); nodes.push(lfo);
  const base = kind === "deep" ? 41.2 : 55;
  for (const [mult, detune, type, level] of [[1, -6, "sawtooth", 0.05], [1, 7, "sawtooth", 0.05], [1.5, 0, "sine", 0.04], [2, 3, "triangle", 0.025]] as const) {
    const o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.value = base * mult; o.detune.value = detune; g.gain.value = level;
    o.connect(g).connect(lp); o.start(); nodes.push(o);
  }
  // Air (or water) moving: filtered noise.
  const n = c.createBufferSource(); n.buffer = noiseBuffer(c, 4); n.loop = true;
  const bp = c.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = kind === "deep" ? 180 : 700; bp.Q.value = 0.7;
  const ng = c.createGain(); ng.gain.value = kind === "deep" ? 0.05 : 0.018;
  n.connect(bp).connect(ng).connect(out); n.start(); nodes.push(n);
  // Underwater: occasional bubble chirps.
  let timer: ReturnType<typeof setInterval> | null = null;
  if (kind === "deep") timer = setInterval(() => { if (Math.random() < 0.5) tone(300 + Math.random() * 500, 0.12, { gain: 0.012, to: 900 + Math.random() * 600 }); }, 1400);
  ambience = {
    kind,
    stop: () => {
      if (timer) clearInterval(timer);
      const t = c.currentTime;
      out.gain.cancelScheduledValues(t); out.gain.setValueAtTime(Math.max(0.0001, out.gain.value), t); out.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);
      nodes.forEach((x) => { try { x.stop(t + 1.3); } catch { /* already stopped */ } });
      setTimeout(() => out.disconnect(), 1500);
    },
  };
}

/** Start (or switch to) a looping ambience. Needs a user gesture first; call again from one if it was blocked. */
export function playAmbience(kind: Ambience) {
  wantAmbience = kind;
  if (ambience?.kind === kind) { ensure(); return; }
  ambience?.stop(); ambience = null;
  startAmbience(kind);
}
export function stopAmbience() { wantAmbience = null; ambience?.stop(); ambience = null; }

export function setMuted(m: boolean) {
  readMuted();
  muted = m;
  try { localStorage.setItem(KEY, m ? "1" : "0"); } catch { /* storage blocked */ }
  if (ctx && master) master.gain.setTargetAtTime(m ? 0 : 0.6, ctx.currentTime, 0.05);
  if (!m && wantAmbience && !ambience) startAmbience(wantAmbience);
  listeners.forEach((l) => l());
}

export function useMuted(): boolean {
  return useSyncExternalStore(
    (l) => { listeners.add(l); return () => listeners.delete(l); },
    () => { readMuted(); return muted; },
    () => false,
  );
}
