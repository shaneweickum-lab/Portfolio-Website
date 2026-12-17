/** Procedural arena generation. A seed fully determines a map; the generator guarantees a safe route exists. */
import { makeRng, type Rng } from "./rng";

export const ARENA = { w: 48, h: 24 };
export const ROBOT_R = 0.8;
export const GOAL_R = 2;

export interface Circle { x: number; y: number; r: number }
export interface Flood { x0: number; w: number; period: number; phase: number; wetFrac: number }
export interface Belt { x0: number; y0: number; w: number; h: number; period: number; phase: number; speed: number }
export interface Shutter { x: number; w: number; c: number; amp: number; gap: number; period: number; phase: number }
export interface Drone { ax: number; ay: number; bx: number; by: number; speed: number; phase: number }

/** A boulder that rolls back and forth along a lane. Solid, and it hurts. */
export interface Roller { ax: number; ay: number; bx: number; by: number; r: number; speed: number; phase: number }
/** A stamping piston that drops from the top or rises from the bottom of the arena on a cycle. */
export interface Crusher { x: number; w: number; len: number; fromTop: boolean; period: number; phase: number }
/** A rotating beam on a fixed post. */
export interface Sweeper { px: number; py: number; len: number; omega: number; phase: number }
/** A column of gusting wind that pushes things sideways (up or down the map). */
export interface Wind { x0: number; w: number; strength: number; period: number; phase: number }

/** A staircase between level `from` and `from + 1`, climbed by driving east through the rectangle. */
export interface Stairs { x: number; y: number; w: number; h: number; from: number }
/** An elevator shaft (square, opening to the west) serving every level, with a call pad on each level. */
export interface Elevator { x: number; y: number; half: number; levels: number; pads: { x: number; y: number }[] }

/** A button-and-door machine: a wall across the arena with one doorway. Driving onto the button opens the door for a while. */
export interface Gate { wx: number; thick: number; y: number; half: number; button: { x: number; y: number } }
export interface Crate { x: number; y: number }

export interface World {
  seed: number;
  start: { x: number; y: number; theta: number };
  goal: Circle;
  rocks: Circle[];
  pits: Circle[];
  floods: Flood[];
  belts: Belt[];
  shutters: Shutter[];
  drones: Drone[];
  rollers: Roller[];
  crushers: Crusher[];
  sweepers: Sweeper[];
  winds: Wind[];
  /** Number of floors (1 for ordinary maps). This object is floor 0; floors 1 and up are in `upper`. */
  levels: number;
  goalLevel: number;
  upper: World[];
  stairs: Stairs[];
  elevator: Elevator | null;
  gate: Gate | null;
  /** Cargo to carry to the goal zone. When present, the goal only counts with the crate inside it. */
  crate: Crate | null;
  /** Stages: zones to visit in order before the goal counts. The beacon points at the current one. */
  checkpoints: Circle[];
  /** Charging stations: park on one, nearly still, and the battery refills. */
  chargers: Circle[];
}

export type Range = [number, number];
export interface GenConfig {
  rocks: Range;
  pits: Range;
  floods: Range;
  belts: Range;
  shutters: Range;
  drones: Range;
  rollers?: Range;
  crushers?: Range;
  sweepers?: Range;
  winds?: Range;
  /** Multi-level maps: floors, and which connectors exist. The goal is on the top floor. */
  levels?: number;
  stairs?: boolean;
  elevator?: boolean;
  /** A wall with a button-operated door across the arena. */
  gate?: boolean;
  /** A crate that must be carried to the goal. */
  cargo?: boolean;
  /** Number of checkpoints to visit in order before the goal (single floor). */
  checkpoints?: number;
  /** Charging stations on the floor (single-floor maps). */
  chargers?: number;
  /** Start and goal share a height, so driving straight east reaches the goal. For the gentlest lessons. */
  align?: boolean;
}

export const floorOf = (w: World, k: number): World => (k <= 0 ? w : w.upper[k - 1] ?? w);
export const stairsFor = (w: World, level: number) => w.stairs.filter((s) => s.from === level || s.from + 1 === level);
export const ELEV_OPEN_TIME = 16;
export const ELEV_TRAVEL = 2.5;
export const PAD_R = 0.9;
export const innerPad = (e: Elevator) => ({ x: e.x + 1.1, y: e.y });
export const liftDoor = (e: Elevator) => ({ x: e.x - e.half - 0.9, y: e.y });
/** Solid pieces of the elevator on a floor: the whole door when the cab is away or closed, otherwise three walls. */
export function elevatorRects(e: Elevator, present: boolean, open: boolean): { x0: number; y0: number; x1: number; y1: number }[] {
  const h = e.half;
  if (!(present && open)) return [{ x0: e.x - h, y0: e.y - h, x1: e.x + h, y1: e.y + h }];
  return [
    { x0: e.x - h, y0: e.y - h - 0.25, x1: e.x + h, y1: e.y - h },
    { x0: e.x - h, y0: e.y + h, x1: e.x + h, y1: e.y + h + 0.25 },
  ];
}

export function generate(seed: number, cfg: GenConfig): World {
  const multi = (cfg.levels ?? 1) > 1;
  for (let attempt = 0; attempt < 60; attempt++) {
    const sd = seed + attempt * 7919;
    const shrunk = attempt > 30 ? shrink(cfg) : cfg;
    const rng = makeRng(sd);
    const w = multi ? buildMulti(sd, seed, shrunk) : build(rng, seed, shrunk);
    if (!multi && (cfg.gate || cfg.cargo || cfg.checkpoints) && !addMachines(w, makeRng(sd ^ 0x5bd1e995), cfg)) continue;
    // Chargers use their own random stream, so maps without them are exactly as before.
    if (!multi && cfg.chargers && !addChargers(w, makeRng(sd ^ 0x27d4eb2f), cfg.chargers)) continue;
    if (multi ? multiValid(w) : routeExists(w)) return w;
  }
  return build(makeRng(seed), seed, { rocks: [0, 0], pits: [0, 0], floods: [0, 0], belts: [0, 0], shutters: [0, 0], drones: [0, 0] });
}

export const CHECKPOINT_R = 2;
export const CHARGER_R = 1.4;
/** Energy units per second a station puts back while the robot sits on it, nearly still. */
export const CHARGE_RATE = 12;
export const CHARGE_MAX_SPEED = 0.4;

/** Places charging stations spread across the middle of the map, each reachable from the start and with a route on to the goal. */
function addChargers(w: World, rng: Rng, count: number): boolean {
  const n = Math.max(1, Math.min(3, count));
  const keep: Circle[] = [];
  const lo = 9, hi = 39, step = (hi - lo) / n;
  for (let i = 0; i < n; i++) {
    let placed = false;
    for (let k = 0; k < 40 && !placed; k++) {
      const x = lo + step * (i + rng.range(0.15, 0.85)), y = rng.range(3, 21);
      const c = { x, y, r: CHARGER_R };
      if (Math.hypot(x - w.goal.x, y - w.goal.y) < 6 || Math.hypot(x - w.start.x, y - w.start.y) < 5) continue;
      if ([...w.checkpoints, ...keep].some((q) => Math.hypot(x - q.x, y - q.y) < q.r + CHARGER_R + 2)) continue;
      if (spanOf(w).some(([a, b]) => x + CHARGER_R > a - 0.6 && x - CHARGER_R < b + 0.6)) continue;
      if (w.gate && Math.abs(x - (w.gate.wx + 0.5)) < 3) continue;
      if (w.crate && Math.hypot(x - w.crate.x, y - w.crate.y) < 3) continue;
      if (w.gate && Math.hypot(x - w.gate.button.x, y - w.gate.button.y) < 3) continue;
      keep.push(c); placed = true;
    }
    if (!placed) return false;
  }
  const hit = (c: Circle) => keep.some((k) => Math.hypot(c.x - k.x, c.y - k.y) < c.r + k.r + 1.2);
  w.rocks = w.rocks.filter((c) => !hit(c));
  w.pits = w.pits.filter((c) => !hit(c));
  w.chargers = keep;
  return keep.every((c) => routeBetween(w, w.start, c, 1.6) && routeBetween(w, c, w.goal, 1.6));
}
export const GATE_OPEN_TIME = 14;
export const BUTTON_R = 1.1;
export const CRATE_R = 0.7;
export const CRATE_MASS = 5;
export const GRAB_REACH = 2.2;

/** The solid parts of a gate. The door is only solid while closed. */
export function gateRects(g: Gate, open: boolean): { x0: number; y0: number; x1: number; y1: number }[] {
  const x0 = g.wx, x1 = g.wx + g.thick;
  const r = [{ x0, y0: 0, x1, y1: g.y - g.half }, { x0, y0: g.y + g.half, x1, y1: ARENA.h }];
  if (!open) r.push({ x0, y0: g.y - g.half, x1, y1: g.y + g.half });
  return r;
}

/** Adds a gate and/or crate to a single-floor map, clearing whatever would sit in the way. False if it will not fit. */
function addMachines(w: World, rng: Rng, cfg: GenConfig): boolean {
  const free = (x0: number, x1: number) => !spanOf(w).some(([a, b]) => x1 + 1.5 > a && x0 - 1.5 < b);
  const keep: Circle[] = [];
  if (cfg.gate) {
    let wx = 0, ok = false;
    for (let i = 0; i < 40 && !ok; i++) { wx = rng.range(17, 33); ok = free(wx, wx + 1); }
    if (!ok) return false;
    const half = 2.4, y = rng.range(5, 19);
    const button = { x: rng.range(Math.max(9, wx - 9), wx - 4), y: rng.range(3, 21) };
    w.gate = { wx, thick: 1, y, half, button };
    keep.push({ x: button.x, y: button.y, r: 2.6 });
    // A clear approach on both sides of the doorway.
    keep.push({ x: wx + 0.5, y, r: 4.2 });
  }
  if (cfg.cargo) {
    for (let i = 0; i < 40; i++) {
      const x = rng.range(8, 15), y = rng.range(3, 21);
      if (Math.hypot(x - w.start.x, y - w.start.y) < 4) continue;
      if (w.gate && Math.abs(x - w.gate.button.x) < 3 && Math.abs(y - w.gate.button.y) < 3) continue;
      w.crate = { x, y };
      keep.push({ x, y, r: 2.4 });
      break;
    }
    if (!w.crate) return false;
  }
  if (cfg.checkpoints) {
    const n = Math.max(1, Math.min(4, cfg.checkpoints));
    const lo = 10, hi = 40, step = (hi - lo) / n;
    let prev = { x: w.start.x, y: w.start.y };
    for (let i = 0; i < n; i++) {
      let placed = false;
      for (let k = 0; k < 30 && !placed; k++) {
        const x = lo + step * (i + rng.range(0.2, 0.9)), y = rng.range(3.5, 20.5);
        if (Math.hypot(x - w.goal.x, y - w.goal.y) < 6 || Math.hypot(x - w.start.x, y - w.start.y) < 6) continue;
        if (Math.abs(y - prev.y) < 3 && i > 0) continue;
        w.checkpoints.push({ x, y, r: CHECKPOINT_R }); keep.push({ x, y, r: CHECKPOINT_R + 1.2 }); prev = { x, y }; placed = true;
      }
      if (!placed) return false;
    }
  }
  const hit = (c: Circle) => keep.some((k) => Math.hypot(c.x - k.x, c.y - k.y) < c.r + k.r);
  w.rocks = w.rocks.filter((c) => !hit(c));
  w.pits = w.pits.filter((c) => !hit(c));
  // The gate must not trap the start or the goal on the wrong side of a wall they cannot pass.
  if (w.checkpoints.length) {
    let a: { x: number; y: number } = w.start;
    for (const c of [...w.checkpoints, w.goal]) { if (!routeBetween(w, a, c, c.r === CHECKPOINT_R ? 1.5 : 1.7)) return false; a = c; }
  }
  if (w.gate && (w.start.x > w.gate.wx - 2 || w.goal.x < w.gate.wx + 3)) return false;
  return true;
}

const spanOf = (w: World): [number, number][] => [
  ...w.floods.map((f): [number, number] => [f.x0, f.x0 + f.w]),
  ...w.belts.map((b): [number, number] => [b.x0, b.x0 + b.w]),
  ...w.shutters.map((s): [number, number] => [s.x, s.x + s.w]),
  ...w.crushers.map((c): [number, number] => [c.x, c.x + c.w]),
  ...w.winds.map((x): [number, number] => [x.x0, x.x0 + x.w]),
];

function buildMulti(sd: number, seed: number, cfg: GenConfig): World {
  const rng = makeRng(sd);
  const levels = Math.max(2, Math.min(3, cfg.levels ?? 2));
  const base = build(rng, seed, cfg);
  base.levels = levels; base.goalLevel = levels - 1;
  for (let k = 1; k < levels; k++) {
    const up = build(makeRng(sd + 104729 * k), seed + k, cfg);
    up.levels = 1;
    base.upper.push(up);
  }
  const floors = [base, ...base.upper];
  const spans = floors.flatMap(spanOf);
  const free = (x0: number, x1: number) => !spans.some(([a, b]) => x1 + 1 > a && x0 - 1 < b);
  const reserve: { x0: number; y0: number; x1: number; y1: number }[] = [];
  const pick = (w: number, h: number, xmin: number, xmax: number, ymargin = 2) => {
    for (let i = 0; i < 60; i++) {
      const x = rng.range(xmin, xmax), y = rng.range(ymargin, ARENA.h - h - ymargin);
      if (!free(x, x + w)) continue;
      const r = { x0: x - 2.5, y0: y - 2.5, x1: x + w + 2.5, y1: y + h + 2.5 };
      if (reserve.some((q) => r.x0 < q.x1 && r.x1 > q.x0 && r.y0 < q.y1 && r.y1 > q.y0)) continue;
      reserve.push(r);
      return { x, y };
    }
    return null;
  };
  if (cfg.stairs !== false && (cfg.stairs || !cfg.elevator)) {
    const p = pick(5, 4, 10, 24);
    if (p) base.stairs.push({ x: p.x, y: p.y, w: 5, h: 4, from: 0 });
  }
  if (cfg.elevator) {
    const half = 2.2;
    const p = pick(half * 2, half * 2, 30, 38, 3);
    if (p) {
      const e: Elevator = { x: p.x + half, y: p.y + half, half, levels, pads: [] };
      for (let k = 0; k < levels; k++) {
        const q = pick(1.6, 1.6, 8, 30, 2);
        e.pads.push(q ? { x: q.x + 0.8, y: q.y + 0.8 } : { x: 10, y: 3 + k * 3 });
      }
      base.elevator = e;
    }
  }
  // Clear anything that would sit on a connector, on the floors it touches.
  const overlaps = (c: Circle, rs: typeof reserve) => rs.some((q) => c.x + c.r > q.x0 && c.x - c.r < q.x1 && c.y + c.r > q.y0 && c.y - c.r < q.y1);
  for (const f of floors) { f.rocks = f.rocks.filter((c) => !overlaps(c, reserve)); f.pits = f.pits.filter((c) => !overlaps(c, reserve)); }
  // The goal sits on the top floor; the start is on the ground floor.
  return base;
}

/** Every connector must be reachable on foot, and the goal reachable from where the robot arrives on the top floor. */
function multiValid(w: World): boolean {
  if (w.stairs.length === 0 && !w.elevator) return false;
  const top = w.levels - 1;
  const here = (k: number) => floorOf(w, k);
  const targets0: { x: number; y: number }[] = [];
  for (const s of w.stairs) targets0.push({ x: s.x - 1, y: s.y + s.h / 2 });
  if (w.elevator) targets0.push(liftDoor(w.elevator), w.elevator.pads[0]);
  const from = (k: number, a: { x: number; y: number }, b: { x: number; y: number }) => routeBetween(here(k), a, b);
  if (!targets0.every((t) => from(0, { x: w.start.x, y: w.start.y }, t))) return false;
  // Upper floors: from each arrival point to the next connector and the goal.
  for (let k = 1; k <= top; k++) {
    const arrivals: { x: number; y: number }[] = [];
    for (const s of w.stairs) if (s.from === k - 1) arrivals.push({ x: s.x + s.w + 1, y: s.y + s.h / 2 });
    if (w.elevator) arrivals.push(liftDoor(w.elevator));
    const goals: { x: number; y: number }[] = [];
    if (k === top) goals.push({ x: w.goal.x, y: w.goal.y });
    else {
      for (const s of w.stairs) if (s.from === k) goals.push({ x: s.x - 1, y: s.y + s.h / 2 });
      if (w.elevator) goals.push(liftDoor(w.elevator));
    }
    if (w.elevator) goals.push(w.elevator.pads[k]);
    if (!arrivals.some((a) => goals.every((g) => from(k, a, g)))) return false;
  }
  // Without stairs to the top, the elevator must exist to reach it.
  if (w.levels > 1 && !w.elevator && w.stairs.length < w.levels - 1) return false;
  return true;
}

function shrink(c: GenConfig): GenConfig {
  const half = (r: Range): Range => [0, Math.max(0, Math.floor(r[1] / 2))];
  return { ...c, rocks: half(c.rocks), pits: half(c.pits) };
}

function build(rng: Rng, seed: number, cfg: GenConfig): World {
  const sy = rng.range(7, 17);
  const gy0 = rng.range(6, 18);
  const gy = cfg.align ? sy : gy0;
  const start = { x: 3, y: sy, theta: 0 };
  const goal = { x: 45, y: gy, r: GOAL_R };
  const w: World = { seed, start, goal, rocks: [], pits: [], floods: [], belts: [], shutters: [], drones: [], rollers: [], crushers: [], sweepers: [], winds: [], levels: 1, goalLevel: 0, upper: [], stairs: [], elevator: null, gate: null, crate: null, checkpoints: [], chargers: [] };

  // Column features (flood channels, belts, shutters) are laid out left to right with gaps.
  type Col = "flood" | "belt" | "shutter" | "crusher" | "wind";
  const cols: Col[] = [];
  const n = (r: Range) => rng.int(r[0], r[1]);
  for (let i = n(cfg.floods); i > 0; i--) cols.push("flood");
  for (let i = n(cfg.belts); i > 0; i--) cols.push("belt");
  for (let i = n(cfg.shutters); i > 0; i--) cols.push("shutter");
  const nOpt = (r?: Range) => (r ? n(r) : 0);
  for (let i = nOpt(cfg.crushers); i > 0; i--) cols.push("crusher");
  for (let i = nOpt(cfg.winds); i > 0; i--) cols.push("wind");
  for (let i = cols.length - 1; i > 0; i--) { const j = rng.int(0, i); [cols[i], cols[j]] = [cols[j], cols[i]]; }
  let cx = 8;
  const tight = cols.length >= 4;
  const gap = (a: number, b: number) => (tight ? rng.range(1.4, 2.2) : rng.range(a, b));
  const spans: [number, number][] = [];
  const solidSpans: [number, number][] = []; // crushers and shutters: nothing else may sit in their column
  for (const c of cols) {
    if (c === "flood") {
      const fw = rng.range(3.5, 6);
      if (cx + fw > 42) continue;
      w.floods.push({ x0: cx, w: fw, period: rng.range(8, 16), phase: rng.range(0, 16), wetFrac: 0.55 });
      spans.push([cx, cx + fw]); cx += fw + gap(2, 4.5);
    } else if (c === "belt") {
      const bw = rng.range(5, 8);
      if (cx + bw > 42) continue;
      const bh = rng.range(9, 15);
      w.belts.push({ x0: cx, y0: rng.range(0, ARENA.h - bh), w: bw, h: bh, period: rng.range(5, 11), phase: rng.range(0, 11), speed: rng.range(3, 4.5) });
      spans.push([cx, cx + bw]); cx += bw + gap(2, 4.5);
    } else if (c === "crusher") {
      const cw = 2.2;
      if (cx + cw > 42) continue;
      w.crushers.push({ x: cx, w: cw, len: rng.range(14, 19), fromTop: rng.chance(0.5), period: rng.range(4.5, 8), phase: rng.range(0, 8) });
      spans.push([cx, cx + cw]); solidSpans.push([cx, cx + cw]); cx += cw + gap(2.5, 5);
    } else if (c === "wind") {
      const ww = tight ? rng.range(5, 6.5) : rng.range(6, 9);
      if (cx + ww > 42) continue;
      w.winds.push({ x0: cx, w: ww, strength: rng.range(4, 6), period: rng.range(5, 10), phase: rng.range(0, 10) });
      spans.push([cx, cx + ww]); cx += ww + gap(1.5, 3.5);
    } else {
      const sw = 0.9;
      if (cx + sw > 42) continue;
      w.shutters.push({ x: cx, w: sw, c: 12, amp: rng.range(5, 8), gap: rng.range(5, 6.5), period: rng.range(5, 9), phase: rng.range(0, 9) });
      spans.push([cx, cx + sw]); solidSpans.push([cx, cx + sw]); cx += sw + gap(2.5, 5);
    }
  }

  const inSpan = (x: number, r: number) => spans.some(([a, b]) => x + r > a - 0.5 && x - r < b + 0.5);
  const inSolid = (x: number, r: number) => solidSpans.some(([a, b]) => x + r > a - 0.5 && x - r < b + 0.5);
  const clear = (x: number, y: number, r: number) =>
    Math.hypot(x - start.x, y - start.y) > r + 4 && Math.hypot(x - goal.x, y - goal.y) > r + 3.5;

  for (let i = n(cfg.rocks), guard = 0; i > 0 && guard < 200; guard++) {
    const r = rng.range(0.9, 2.2), x = rng.range(7, 42), y = rng.range(1, ARENA.h - 1);
    if (!clear(x, y, r) || inSpan(x, r)) continue;
    w.rocks.push({ x, y, r }); i--;
  }
  for (let i = n(cfg.pits), guard = 0; i > 0 && guard < 200; guard++) {
    const r = rng.range(1.5, 3), x = rng.range(9, 41), y = rng.range(2, ARENA.h - 2);
    if (!clear(x, y, r + 1) || inSpan(x, r)) continue;
    w.pits.push({ x, y, r }); i--;
  }
  for (let i = n(cfg.drones); i > 0; i--) {
    const ax = rng.range(10, 38), ay = rng.range(3, 21);
    const horizontal = rng.chance(0.5);
    const len = rng.range(6, 12);
    const bx = horizontal ? Math.min(42, ax + len) : ax;
    const by = horizontal ? ay : Math.min(21, ay + len);
    w.drones.push({ ax, ay, bx, by, speed: rng.range(2, 3.8), phase: rng.range(0, 20) });
  }
  for (let i = nOpt(cfg.rollers), guard = 0; i > 0 && guard < 400; guard++) {
    const r = rng.range(1, 1.6), ax = rng.range(10, 40), ay = rng.range(3, 21);
    if (!clear(ax, ay, r + 2) || inSolid(ax, r)) continue;
    const horizontal = rng.chance(0.5), len = rng.range(7, 13);
    const bx = horizontal ? Math.min(42, ax + len) : ax, by = horizontal ? ay : Math.min(21, ay + len);
    w.rollers.push({ ax, ay, bx, by, r, speed: rng.range(2.5, 4.5), phase: rng.range(0, 20) }); i--;
  }
  for (let i = nOpt(cfg.sweepers), guard = 0; i > 0 && guard < 400; guard++) {
    const len = rng.range(4.5, 6.5), px = rng.range(10, 40), py = rng.range(6.5, 17.5);
    if (!clear(px, py, len + 1) || inSolid(px, 1.4)) continue;
    w.sweepers.push({ px, py, len, omega: rng.range(0.6, 1.2) * (rng.chance(0.5) ? 1 : -1), phase: rng.range(0, 6.28) });
    w.rocks.push({ x: px, y: py, r: 1.4 }); i--; // the post
  }
  return w;
}

/** BFS over a coarse grid that treats rocks and pits as blocked. Moving things are ignored (they open and close). */
export function routeExists(w: World): boolean {
  return routeBetween(w, w.start, w.goal, w.goal.r - 0.3);
}

export function routeBetween(w: World, from: { x: number; y: number }, to: { x: number; y: number }, reach = 0.8): boolean {
  const cell = 0.5;
  const cols = Math.ceil(ARENA.w / cell), rows = Math.ceil(ARENA.h / cell);
  const margin = ROBOT_R + 0.35;
  const blocked = (x: number, y: number) =>
    x < ROBOT_R || y < ROBOT_R || x > ARENA.w - ROBOT_R || y > ARENA.h - ROBOT_R ||
    w.rocks.some((c) => Math.hypot(x - c.x, y - c.y) < c.r + margin) ||
    w.pits.some((c) => Math.hypot(x - c.x, y - c.y) < c.r + margin);
  const seen = new Uint8Array(cols * rows);
  const idx = (cx: number, cy: number) => cy * cols + cx;
  const q: number[] = [];
  const s = [Math.max(0, Math.min(cols - 1, Math.floor(from.x / cell))), Math.max(0, Math.min(rows - 1, Math.floor(from.y / cell)))];
  q.push(idx(s[0], s[1])); seen[q[0]] = 1;
  for (let h = 0; h < q.length; h++) {
    const c = q[h], cx = c % cols, cy = Math.floor(c / cols);
    const px = (cx + 0.5) * cell, py = (cy + 0.5) * cell;
    if (Math.hypot(px - to.x, py - to.y) < reach) return true;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cx + dx, ny = cy + dy;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
      const ni = idx(nx, ny);
      if (seen[ni] || blocked((nx + 0.5) * cell, (ny + 0.5) * cell)) continue;
      seen[ni] = 1; q.push(ni);
    }
  }
  return false;
}

// ---- time-varying parts of the world, all pure functions of t ----

export const floodWet = (f: Flood, t: number) => (((t + f.phase) % f.period) + f.period) % f.period / f.period < f.wetFrac;
/** +1 pushes toward the bottom of the map, -1 toward the top. */
export const beltDir = (b: Belt, t: number) => (Math.floor((t + b.phase) / b.period) % 2 === 0 ? 1 : -1);
export const shutterCentre = (s: Shutter, t: number) => s.c + s.amp * Math.sin((2 * Math.PI * (t + s.phase)) / s.period);
export function dronePos(d: Drone, t: number): { x: number; y: number } {
  const len = Math.hypot(d.bx - d.ax, d.by - d.ay) || 1;
  const s = (((d.speed * (t + d.phase)) % (2 * len)) + 2 * len) % (2 * len);
  const f = (s < len ? s : 2 * len - s) / len;
  return { x: d.ax + (d.bx - d.ax) * f, y: d.ay + (d.by - d.ay) * f };
}
export const DRONE_R = 0.9;

/** Shutter walls as rectangles at time t. */
export function shutterRects(s: Shutter, t: number): { x0: number; y0: number; x1: number; y1: number }[] {
  const c = shutterCentre(s, t);
  return [
    { x0: s.x, y0: 0, x1: s.x + s.w, y1: Math.max(0, c - s.gap / 2) },
    { x0: s.x, y0: Math.min(ARENA.h, c + s.gap / 2), x1: s.x + s.w, y1: ARENA.h },
  ];
}

export const ROLLER_DAMAGE = 20;
export const SWEEPER_DAMAGE = 30;
export const CRUSHER_DAMAGE = 35;
export function rollerPos(d: Roller, t: number): { x: number; y: number } {
  return dronePos({ ax: d.ax, ay: d.ay, bx: d.bx, by: d.by, speed: d.speed, phase: d.phase }, t);
}
export const sweeperAngle = (s: Sweeper, t: number) => s.phase + s.omega * t;
export function sweeperTip(s: Sweeper, t: number): { x: number; y: number } {
  const a = sweeperAngle(s, t);
  return { x: s.px + Math.cos(a) * s.len, y: s.py + Math.sin(a) * s.len };
}
/** Fraction extended 0..1: dwell retracted, push out, dwell extended, pull back. */
export function crusherExt(c: Crusher, t: number): number {
  const u = (((t + c.phase) % c.period) + c.period) % c.period / c.period;
  if (u < 0.35) return 0;
  if (u < 0.5) return (u - 0.35) / 0.15;
  if (u < 0.8) return 1;
  return 1 - (u - 0.8) / 0.2;
}
export function crusherRect(c: Crusher, t: number): { x0: number; y0: number; x1: number; y1: number } {
  const e = crusherExt(c, t) * c.len;
  return c.fromTop ? { x0: c.x, y0: 0, x1: c.x + c.w, y1: e } : { x0: c.x, y0: ARENA.h - e, x1: c.x + c.w, y1: ARENA.h };
}
/** Wind push (map units/sec of drift before mass scaling): signed along y, pulsing. */
export function windPush(wd: Wind, t: number): number {
  const ph = ((t + wd.phase) % wd.period) / wd.period;
  const dir = Math.floor((t + wd.phase) / wd.period) % 2 === 0 ? 1 : -1;
  return dir * wd.strength * Math.sin(Math.PI * ph);
}
