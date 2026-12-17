/**
 * Into the Abyss worlds: a side view of the sea, x along the course (metres), z depth below the surface (metres, down is
 * positive). A seed fully determines the seabed, rocks, currents and the target. Nothing here knows about drawing.
 */
import { makeRng } from "@/engine/core/rng";

export type Range = [number, number];
export interface AbyssSpec {
  width: Range;
  depth: Range;
  /** A trench in the second half of the course, reaching this depth. */
  trench?: Range;
  outcrops?: Range;
  currents?: Range;
  /** Peak current speed, m/s. */
  currentSpeed?: Range;
  /** Every current layer flows back toward the ship. */
  currentAgainst?: boolean;
  /** Where the target is: resting on the seabed, or hanging in open water at a depth in this range. */
  target: "seabed" | { midwater: Range };
  returnToSurface?: boolean;
  tetherLength?: number;
  requires?: string[];
}
export interface Outcrop { x: number; z: number; r: number }
export interface Current { top: number; bottom: number; speed: number; period: number; phase: number }
export interface AbyssWorld {
  seed: number;
  width: number;
  step: number;
  /** Seabed depth sampled every `step` metres from x = 0. */
  seabed: number[];
  outcrops: Outcrop[];
  currents: Current[];
  start: { x: number; z: number };
  target: { x: number; z: number };
  ship: { x: number; z: number };
  maxDepth: number;
}

export const SHIP_X = 6;

export function seabedAt(w: AbyssWorld, x: number): number {
  const f = Math.max(0, Math.min(w.seabed.length - 1.0001, x / w.step));
  const i = Math.floor(f), t = f - i;
  return w.seabed[i] * (1 - t) + w.seabed[i + 1] * t;
}

export function currentAt(w: AbyssWorld, z: number, t: number): number {
  let c = 0;
  for (const k of w.currents) if (z >= k.top && z <= k.bottom) c += k.speed * (0.6 + 0.4 * Math.sin((2 * Math.PI * t) / k.period + k.phase));
  return c;
}

export function generateAbyss(seed: number, spec: AbyssSpec): AbyssWorld {
  const rng = makeRng(seed ^ 0x2c1b3c6d);
  const r = (x: Range) => rng.range(x[0], x[1]);
  const ri = (x: Range | undefined) => (x ? rng.int(x[0], x[1]) : 0);
  const width = Math.round(r(spec.width));
  const base = r(spec.depth);
  const step = Math.max(1, width / 400);
  const n = Math.ceil(width / step) + 1;
  const waves = Array.from({ length: 4 }, (_, k) => ({ amp: base * rng.range(0.02, 0.08) / (k + 1), len: width / rng.range(1 + k, 3 + 2 * k), ph: rng.range(0, Math.PI * 2) }));
  const trenchDepth = spec.trench ? r(spec.trench) : 0;
  const tx = width * rng.range(0.62, 0.82), tw = width * rng.range(0.08, 0.14);
  const seabed: number[] = [];
  for (let i = 0; i < n; i++) {
    const x = i * step;
    // A gentle shelf near the ship, then the open seabed.
    const shelf = Math.min(1, x / (width * 0.15));
    let z = base * (0.35 + 0.65 * shelf);
    for (const wv of waves) z += wv.amp * Math.sin((2 * Math.PI * x) / wv.len + wv.ph) * shelf;
    if (trenchDepth) z += (trenchDepth - base) * Math.exp(-((x - tx) ** 2) / (2 * tw * tw));
    seabed.push(Math.max(8, z));
  }
  const w: AbyssWorld = { seed, width, step, seabed, outcrops: [], currents: [], start: { x: SHIP_X, z: 1 }, target: { x: 0, z: 0 }, ship: { x: SHIP_X, z: 0 }, maxDepth: Math.max(...seabed) };
  // Target: on the seabed (in the trench if there is one) or hanging in open water.
  const targetX = trenchDepth ? tx : width * rng.range(0.7, 0.9);
  const floor = seabedAt(w, targetX);
  w.target = spec.target === "seabed" ? { x: targetX, z: floor - 1.5 } : { x: targetX, z: Math.min(floor - 5, r(spec.target.midwater)) };
  // Rock outcrops rise from the seabed between the shelf and the target, never on top of it.
  for (let k = 0, tries = 0; k < ri(spec.outcrops) && tries < 200; tries++) {
    const x = rng.range(width * 0.2, width * 0.95);
    if (Math.abs(x - w.target.x) < 15) continue;
    const rad = rng.range(4, Math.min(14, base * 0.25));
    const z = seabedAt(w, x) - rad * rng.range(0.4, 1.1);
    if (w.outcrops.some((o) => Math.hypot(o.x - x, o.z - z) < o.r + rad + 4)) continue;
    w.outcrops.push({ x, z, r: rad });
    k++;
  }
  for (let k = 0; k < ri(spec.currents); k++) {
    const top = rng.range(0, w.maxDepth * 0.8), thick = rng.range(w.maxDepth * 0.1, w.maxDepth * 0.35);
    const s = spec.currentSpeed ? r(spec.currentSpeed) : 0.3;
    w.currents.push({ top, bottom: top + thick, speed: spec.currentAgainst || rng.chance(0.5) ? -s : s, period: rng.range(20, 60), phase: rng.range(0, Math.PI * 2) });
  }
  return w;
}
