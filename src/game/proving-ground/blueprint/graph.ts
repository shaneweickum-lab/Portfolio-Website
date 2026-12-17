import { DEFAULT_BLUEPRINT, type Blueprint } from "@/game/robotics/parts";
import { REGISTRY, getDef, type ComponentDef, type Size } from "./registry";

/** A modular robot: parts placed on a grid. Positions are the part's minimum corner, in cells. y is up. */
export interface Placed { id: string; def: string; x: number; y: number; z: number; rot: 0 | 1 | 2 | 3 }
export interface RobotGraph { parts: Placed[]; nextId: number }

export const GRID = { x: 16, y: 8, z: 15 } as const; // build volume; z is centred on 0..14 so mirroring has a middle line (z=7)
const MID_Z = (GRID.z - 1) / 2;

export const emptyGraph = (): RobotGraph => ({ parts: [], nextId: 1 });

/** Footprint after rotating about the vertical axis (quarter turns swap x and z). */
export function sizeOf(def: ComponentDef, rot: number): Size {
  return rot % 2 === 0 ? def.size : [def.size[2], def.size[1], def.size[0]];
}
interface Box { x0: number; y0: number; z0: number; x1: number; y1: number; z1: number }
export function boxOf(p: Placed): Box | null {
  const d = getDef(p.def);
  if (!d) return null;
  const [sx, sy, sz] = sizeOf(d, p.rot);
  return { x0: p.x, y0: p.y, z0: p.z, x1: p.x + sx, y1: p.y + sy, z1: p.z + sz };
}
const overlap = (a: Box, b: Box) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1 && a.z0 < b.z1 && b.z0 < a.z1;
/** True if the boxes share a face (touch without overlapping). */
const touching = (a: Box, b: Box) => {
  if (overlap(a, b)) return false;
  const ox = a.x0 < b.x1 && b.x0 < a.x1, oy = a.y0 < b.y1 && b.y0 < a.y1, oz = a.z0 < b.z1 && b.z0 < a.z1;
  const fx = a.x1 === b.x0 || b.x1 === a.x0, fy = a.y1 === b.y0 || b.y1 === a.y0, fz = a.z1 === b.z0 || b.z1 === a.z0;
  return (fx && oy && oz) || (fy && ox && oz) || (fz && ox && oy);
};
const inBounds = (b: Box) => b.x0 >= 0 && b.y0 >= 0 && b.z0 >= 0 && b.x1 <= GRID.x && b.y1 <= GRID.y && b.z1 <= GRID.z;

export type PlaceResult = { ok: true; graph: RobotGraph; id: string } | { ok: false; reason: string };

/** Why a part cannot go here, or null if it can. A frame is the root: the first part, and only one. */
export function placementProblem(g: RobotGraph, def: ComponentDef, x: number, y: number, z: number, rot: 0 | 1 | 2 | 3, ignoreId?: string): string | null {
  const cand: Placed = { id: "?", def: def.id, x, y, z, rot };
  const b = boxOf(cand)!;
  if (!inBounds(b)) return "That is outside the build area.";
  const others = g.parts.filter((p) => p.id !== ignoreId);
  for (const o of others) { const ob = boxOf(o); if (ob && overlap(b, ob)) return "That space is already taken.";
  }
  const hasFrame = others.some((p) => getDef(p.def)?.category === "frame");
  if (def.category === "frame") {
    if (hasFrame) return "A robot has one frame. Remove the first before adding another.";
    return null;
  }
  if (!hasFrame) return "Place a frame first. Everything attaches to it.";
  if (!others.some((o) => { const ob = boxOf(o); return ob && touching(b, ob); })) return "It must touch the robot to attach.";
  return null;
}

export function placePart(g: RobotGraph, defId: string, x: number, y: number, z: number, rot: 0 | 1 | 2 | 3 = 0): PlaceResult {
  const def = getDef(defId);
  if (!def) return { ok: false, reason: "Unknown part." };
  const bad = placementProblem(g, def, x, y, z, rot);
  if (bad) return { ok: false, reason: bad };
  const id = `p${g.nextId}`;
  return { ok: true, id, graph: { parts: [...g.parts, { id, def: defId, x, y, z, rot }], nextId: g.nextId + 1 } };
}

/** Removes a part and anything that would be left floating without it. */
export function removePart(g: RobotGraph, id: string): RobotGraph {
  const keep = g.parts.filter((p) => p.id !== id);
  return { ...g, parts: connected(keep) };
}

/** Moves a part (keeping its identity). Returns the reason if it cannot go there. */
export function movePart(g: RobotGraph, id: string, dx: number, dy: number, dz: number): PlaceResult {
  const p = g.parts.find((q) => q.id === id);
  const def = p && getDef(p.def);
  if (!p || !def) return { ok: false, reason: "No such part." };
  const bad = placementProblem(g, def, p.x + dx, p.y + dy, p.z + dz, p.rot, id);
  if (bad) return { ok: false, reason: bad };
  const moved = g.parts.map((q) => (q.id === id ? { ...q, x: p.x + dx, y: p.y + dy, z: p.z + dz } : q));
  if (connected(moved).length !== moved.length) return { ok: false, reason: "That would leave something unattached." };
  return { ok: true, id, graph: { ...g, parts: moved } };
}

/** Moves several parts together. All or nothing. */
export function moveParts(g: RobotGraph, ids: string[], dx: number, dy: number, dz: number): PlaceResult {
  const set = new Set(ids);
  const moved = g.parts.map((p) => (set.has(p.id) ? { ...p, x: p.x + dx, y: p.y + dy, z: p.z + dz } : p));
  const next = { ...g, parts: moved };
  for (const p of moved) {
    if (!set.has(p.id)) continue;
    const def = getDef(p.def)!;
    const others = { ...g, parts: moved.filter((q) => q.id !== p.id) };
    const bad = placementProblem(others, def, p.x, p.y, p.z, p.rot);
    // Parts moved together may only touch each other; the frame check below catches floating groups.
    if (bad && bad !== "It must touch the robot to attach." && bad !== "Place a frame first. Everything attaches to it.") return { ok: false, reason: bad };
  }
  if (connected(moved).length !== moved.length) return { ok: false, reason: "That would leave something unattached." };
  return { ok: true, id: ids[0] ?? "", graph: next };
}

export function rotatePart(g: RobotGraph, id: string): PlaceResult {
  const p = g.parts.find((q) => q.id === id);
  const def = p && getDef(p.def);
  if (!p || !def) return { ok: false, reason: "No such part." };
  const rot = (((p.rot + 1) % 4) as 0 | 1 | 2 | 3);
  const bad = placementProblem(g, def, p.x, p.y, p.z, rot, id);
  if (bad) return { ok: false, reason: bad };
  const parts = g.parts.map((q) => (q.id === id ? { ...q, rot } : q));
  if (connected(parts).length !== parts.length) return { ok: false, reason: "That would leave something unattached." };
  return { ok: true, id, graph: { ...g, parts } };
}

/** Mirror position of a part across the robot's centre line (left to right). */
export function mirrorOf(p: Placed): Placed {
  const b = boxOf(p)!;
  const z = GRID.z - 1 - (b.z1 - 1) ; // reflect the far edge
  return { ...p, z };
}
/** Adds the mirror image of a part if it can go there. A part that sits on the centre line is its own mirror. */
export function mirrorPart(g: RobotGraph, id: string): PlaceResult {
  const p = g.parts.find((q) => q.id === id);
  if (!p) return { ok: false, reason: "No such part." };
  const m = mirrorOf(p);
  if (m.z === p.z) return { ok: false, reason: "That part is on the centre line already." };
  return placePart(g, p.def, m.x, m.y, m.z, p.rot);
}
export { MID_Z };

/** The parts reachable from the frame through touching faces. Anything else is floating and is dropped. */
export function connected(parts: Placed[]): Placed[] {
  const frame = parts.find((p) => getDef(p.def)?.category === "frame");
  if (!frame) return [];
  const boxes = new Map(parts.map((p) => [p.id, boxOf(p)!]));
  const seen = new Set([frame.id]);
  const queue = [frame.id];
  while (queue.length) {
    const cur = boxes.get(queue.pop()!)!;
    for (const p of parts) if (!seen.has(p.id) && touching(cur, boxes.get(p.id)!)) { seen.add(p.id); queue.push(p.id); }
  }
  return parts.filter((p) => seen.has(p.id));
}

export interface Diagnostics {
  count: number;
  mass: number;
  cost: number;
  hp: number;
  /** Centre of mass in cells (x forward, y up, z sideways), or null for an empty robot. */
  com: [number, number, number] | null;
  /** Centre of thrust (the drive parts' centre) in cells. */
  cot: [number, number, number] | null;
  capacity: number;
  thrust: number;
  /** Energy per second at full drive, from motors, computer and sensors. */
  draw: number;
  runtime: number;
  warnings: string[];
  errors: string[];
}

const SLOTS = ["chassis", "drive", "motor", "battery", "cpu"] as const;

/** Rules that stop a graph being a robot at all. They are errors: the robot will not launch. */
export function graphErrors(g: RobotGraph): string[] {
  const errs: string[] = [];
  const defs = g.parts.map((p) => getDef(p.def));
  if (defs.some((d) => !d)) errs.push("It contains a part that does not exist.");
  const cat = (c: string) => defs.filter((d) => d?.category === c).length;
  if (cat("frame") === 0) errs.push("It needs a frame.");
  if (cat("frame") > 1) errs.push("It has more than one frame.");
  if (cat("drive") === 0) errs.push("It needs a drive (wheels, treads, legs or hover pads).");
  if (cat("motor") === 0) errs.push("It needs a motor.");
  if (cat("battery") === 0) errs.push("It needs a battery.");
  if (cat("cpu") === 0) errs.push("It needs a computer.");
  const kinds = new Set(defs.filter((d) => d?.category === "drive").map((d) => d!.legacy!.id));
  if (kinds.size > 1) errs.push("Mixed drive types are not supported yet. Use one kind of drive.");
  if (connected(g.parts).length !== g.parts.length) errs.push("Some parts are not attached to the frame.");
  return errs;
}

export function diagnostics(g: RobotGraph): Diagnostics {
  const ps = g.parts.filter((p) => getDef(p.def));
  let mass = 0, cost = 0, hp = 0, capacity = 0, thrust = 0, draw = 0;
  const com: [number, number, number] = [0, 0, 0];
  const cot: [number, number, number] = [0, 0, 0];
  let driveN = 0;
  let rating = 0;
  for (const p of ps) {
    const d = getDef(p.def)!;
    const b = boxOf(p)!;
    const c = [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, (b.z0 + b.z1) / 2];
    mass += d.mass; cost += d.cost; hp += d.hp;
    for (let i = 0; i < 3; i++) com[i] += c[i] * d.mass;
    if (d.category === "frame") { hp += d.rating ?? 0; rating = d.rating ?? 0; }
    if (d.legacy?.slot === "battery") capacity += BAT(d);
    if (d.legacy?.slot === "motor") { thrust += MOT(d).thrust; draw += MOT(d).draw; }
    if (d.legacy?.slot === "cpu") draw += CPU(d);
    if (d.legacy?.slot === "sensors") draw += SENS(d);
    if (d.category === "drive") { driveN++; for (let i = 0; i < 3; i++) cot[i] += c[i]; }
  }
  const out: Diagnostics = {
    count: ps.length, mass, cost, hp, capacity, thrust, draw,
    com: mass ? [com[0] / mass, com[1] / mass, com[2] / mass] : null,
    cot: driveN ? [cot[0] / driveN, cot[1] / driveN, cot[2] / driveN] : null,
    runtime: draw > 0 ? capacity / draw : 0, warnings: [], errors: graphErrors(g),
  };
  if (out.com && out.cot) {
    const off = Math.hypot(out.com[0] - out.cot[0], out.com[2] - out.cot[2]);
    if (off > 1.5) out.warnings.push(`Centre of mass is ${off.toFixed(1)} cells from the drive centre. A real robot would tip or veer; the simulation does not model that yet.`);
    const mid = out.com[2] - (MID_Z + 0.5);
    if (Math.abs(mid) > 0.6) out.warnings.push(`Weight is lopsided by ${Math.abs(mid).toFixed(1)} cells. Not simulated yet: shown so you can plan for it.`);
  }
  if (rating && mass > rating * 0.6) out.warnings.push(`The frame is rated for about ${Math.round(rating * 0.6)} mass; this robot is ${mass}. Not enforced yet.`);
  if (out.runtime > 0 && out.runtime < 20) out.warnings.push(`Only about ${out.runtime.toFixed(0)} seconds of battery at full power.`);
  return out;
}

import { BATTERIES, CPUS, MOTORS, SENSORS } from "@/game/robotics/parts";
const BAT = (d: ComponentDef) => BATTERIES.find((b) => b.id === d.legacy!.id)!.capacity;
const MOT = (d: ComponentDef) => MOTORS.find((m) => m.id === d.legacy!.id)!;
const CPU = (d: ComponentDef) => CPUS.find((c) => c.id === d.legacy!.id)!.draw;
const SENS = (d: ComponentDef) => SENSORS.find((s) => s.id === d.legacy!.id)!.draw;

/**
 * Turns a valid graph into the classic blueprint the simulation understands. The first part of each kind fills the classic slot;
 * every additional part is added as a modifier, so extra batteries, motors and armour all count.
 */
export function graphToBlueprint(g: RobotGraph, program: string, scoutProgram?: string): Blueprint | null {
  if (graphErrors(g).length) return null;
  const bp: Blueprint = { ...DEFAULT_BLUEPRINT, sensors: [], extras: [], program, ...(scoutProgram ? { scoutProgram } : {}) };
  const mods = { cost: 0, mass: 0, hp: 0, thrust: 0, motorDraw: 0, capacity: 0 };
  const taken = new Set<string>();
  // A stable order so the same graph always gives the same blueprint.
  const ordered = [...g.parts].sort((a, b) => a.y - b.y || a.x - b.x || a.z - b.z || a.id.localeCompare(b.id, "en", { numeric: true }));
  for (const p of ordered) {
    const d = getDef(p.def)!;
    const l = d.legacy;
    if (l && (SLOTS as readonly string[]).includes(l.slot) && !taken.has(l.slot)) {
      taken.add(l.slot);
      (bp as unknown as Record<string, string>)[l.slot] = l.id;
    } else if (l && l.slot === "sensors") {
      if (!bp.sensors.includes(l.id)) bp.sensors.push(l.id);
      else { mods.cost += d.cost; mods.mass += d.mass; }
    } else if (l && l.slot === "extras") {
      if (!bp.extras.includes(l.id)) bp.extras.push(l.id);
      else { mods.cost += d.cost; mods.mass += d.mass; }
    } else {
      // A second drive, motor, battery or computer, or a structural part: counts as weight, cost and its own contribution.
      mods.cost += d.cost; mods.mass += d.mass; mods.hp += d.hp;
      if (l?.slot === "motor") { const m = MOT(d); mods.thrust += m.thrust; mods.motorDraw += m.draw; }
      if (l?.slot === "battery") mods.capacity += BAT(d);
    }
  }
  if (mods.cost || mods.mass || mods.hp || mods.thrust || mods.capacity || mods.motorDraw) bp.mods = mods;
  return bp;
}

/** The classic blueprint as a tidy starting graph (frame, drive under it, motor, battery, computer and sensors on top). */
export function blueprintToGraph(bp: Blueprint): RobotGraph {
  let g = emptyGraph();
  const def = (kind: string, id: string) => getDef(`${kind}_${id}`);
  const frame = def("frame", bp.chassis);
  const drive = def("drive", bp.drive);
  if (!frame) return g;
  const fz = Math.floor(MID_Z - (frame.size[2] - 1) / 2);
  const fx = 4, fy = 1;
  const add = (id: string, x: number, y: number, z: number, rot: 0 | 1 | 2 | 3 = 0) => { const r = placePart(g, id, x, y, z, rot); if (r.ok) g = r.graph; };
  add(frame.id, fx, fy, fz);
  if (drive) add(drive.id, fx, fy - 1, Math.floor(MID_Z - (drive.size[2] - 1) / 2));
  // Components go on the roof in the first free spot, stacking upward if the roof is full.
  const top = fy + frame.size[1];
  const row = (d: ComponentDef | undefined) => {
    if (!d) return;
    for (let y = top; y < top + 3; y++) for (let z = fz; z < fz + frame.size[2]; z++) for (let x = fx; x < fx + frame.size[0]; x++) {
      const r = placePart(g, d.id, x, y, z, 0);
      if (r.ok) { g = r.graph; return; }
    }
  };
  row(def("motor", bp.motor));
  row(def("battery", bp.battery));
  row(def("cpu", bp.cpu));
  for (const s of bp.sensors) row(def("sensor", s));
  for (const e of bp.extras) row(def("extra", e));
  return g;
}

/** Copy-and-paste text for a graph. Lines: `part <id> <x> <y> <z> <rot>`. */
export function serializeGraph(g: RobotGraph): string {
  return ["modular-v1", ...g.parts.map((p) => `part ${p.def} ${p.x} ${p.y} ${p.z} ${p.rot}`), ""].join("\n");
}
export type GraphParse = { ok: true; graph: RobotGraph } | { ok: false; errors: string[] };
export function parseGraph(text: string): GraphParse {
  const lines = text.replace(/\r/g, "").split("\n").map((l) => l.trim()).filter((l) => l && !l.startsWith("```") && !l.startsWith("#") && !l.startsWith("//"));
  if (lines[0] !== "modular-v1") return { ok: false, errors: ['Expected the first line to be "modular-v1".'] };
  let g = emptyGraph();
  const errors: string[] = [];
  // Frames first so everything else has something to attach to; then repeat passes until nothing more can be placed.
  const pending = lines.slice(1).map((l, i) => ({ l, i: i + 2 }));
  const parsed: { def: string; n: [number, number, number, number]; line: number }[] = [];
  for (const { l, i } of pending) {
    const m = /^part\s+([a-z0-9_]+)\s+(-?\d+)\s+(-?\d+)\s+(-?\d+)\s+([0-3])$/i.exec(l);
    if (!m) { errors.push(`Line ${i}: could not read "${l}".`); continue; }
    if (!getDef(m[1].toLowerCase())) { errors.push(`Line ${i}: unknown part "${m[1]}".`); continue; }
    parsed.push({ def: m[1].toLowerCase(), n: [+m[2], +m[3], +m[4], +m[5]], line: i });
  }
  if (errors.length) return { ok: false, errors };
  if (parsed.length > 200) return { ok: false, errors: ["Too many parts (limit 200)."] };
  let todo = parsed.sort((a, b) => Number(getDef(b.def)!.category === "frame") - Number(getDef(a.def)!.category === "frame"));
  let progress = true;
  while (todo.length && progress) {
    progress = false;
    const rest: typeof todo = [];
    for (const t of todo) {
      const r = placePart(g, t.def, t.n[0], t.n[1], t.n[2], t.n[3] as 0 | 1 | 2 | 3);
      if (r.ok) { g = r.graph; progress = true; } else rest.push(t);
    }
    todo = rest;
  }
  for (const t of todo) errors.push(`Line ${t.line}: ${t.def} at ${t.n[0]},${t.n[1]},${t.n[2]} cannot be placed (overlap, outside the build area or not attached).`);
  return errors.length ? { ok: false, errors } : { ok: true, graph: g };
}

export { REGISTRY };
