/**
 * Player-made challenges. A challenge is a small recipe (which hazards, how many, the clock, the budget and the parts allowed)
 * and the world is generated from it fresh for every run, exactly like the built-in missions. The recipe is stored inside the
 * challenge id itself ("custom~" + base64url JSON), so a custom challenge needs no database: it survives reloads, works in the
 * Arena, Debrief and Stress runs, and can be shared as a link. Everything decoded is treated as untrusted and clamped.
 */
import type { Challenge } from "./briefing";
import { BATTERIES, CHASSIS, CPUS, DRIVES, EXTRAS, MOTORS, SENSORS } from "./parts";
import type { PartSlot } from "./sim";
import { intelFor } from "./intel";
import type { GenConfig, Range } from "./world";

export const CUSTOM_PREFIX = "custom~";

/** The hazard counts a player can set, with the most of each a map may hold. */
export const HAZARDS = [
  { key: "rocks", label: "Boulders", max: 8 },
  { key: "pits", label: "Pits", max: 6 },
  { key: "floods", label: "Tide channels", max: 4 },
  { key: "belts", label: "Conveyor belts", max: 3 },
  { key: "shutters", label: "Sliding shutters", max: 2 },
  { key: "drones", label: "Patrol drones", max: 3 },
  { key: "rollers", label: "Rolling boulders", max: 3 },
  { key: "crushers", label: "Crushers", max: 3 },
  { key: "sweepers", label: "Sweeper arms", max: 3 },
  { key: "winds", label: "Wind belts", max: 2 },
] as const;
export type HazardKey = (typeof HAZARDS)[number]["key"];

export const SLOT_PARTS: Record<PartSlot, { id: string; label: string }[]> = {
  chassis: CHASSIS, drive: DRIVES, motor: MOTORS, battery: BATTERIES, cpu: CPUS, sensors: SENSORS, extras: EXTRAS,
};
export const SLOTS: PartSlot[] = ["chassis", "drive", "motor", "battery", "cpu", "sensors", "extras"];

export interface CustomSpec {
  v: 1;
  name: string;
  story: string;
  hazards: Partial<Record<HazardKey, Range>>;
  levels: 1 | 2 | 3;
  stairs: boolean;
  elevator: boolean;
  gate: boolean;
  cargo: boolean;
  checkpoints: number;
  /** Charging stations (single-floor maps). */
  chargers: number;
  limit: number;
  budget: { cost: number; mass: number };
  /** Extras the robot must carry. */
  requires: string[];
  /** Parts allowed in each slot; a slot left out allows everything. */
  allow: Partial<Record<PartSlot, string[]>>;
  blind: boolean;
}

export const DEFAULT_SPEC: CustomSpec = {
  v: 1, name: "My challenge", story: "", hazards: { rocks: [2, 3], pits: [1, 1] }, levels: 1, stairs: false, elevator: false,
  gate: false, cargo: false, checkpoints: 0, chargers: 0, limit: 60, budget: { cost: 100, mass: 40 }, requires: [], allow: {}, blind: false,
};

export const LIMITS = { limit: [10, 300], cost: [30, 400], mass: [10, 150], checkpoints: [0, 4], chargers: [0, 3] } as const;

const int = (v: unknown, lo: number, hi: number, d: number) => {
  const n = typeof v === "number" && Number.isFinite(v) ? Math.round(v) : d;
  return Math.min(hi, Math.max(lo, n));
};
const text = (v: unknown, max: number, d: string) => {
  const s = typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, max) : "";
  return s || d;
};
const ids = (v: unknown, valid: { id: string }[]) => {
  const ok = new Set(valid.map((p) => p.id));
  return Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === "string" && ok.has(x)))] : [];
};

/** Makes any decoded object into a safe, playable recipe. Never throws. */
export function normalizeSpec(raw: unknown): CustomSpec {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const hz = (r.hazards && typeof r.hazards === "object" ? r.hazards : {}) as Record<string, unknown>;
  const hazards: CustomSpec["hazards"] = {};
  for (const h of HAZARDS) {
    const v = hz[h.key];
    if (!Array.isArray(v)) continue;
    const lo = int(v[0], 0, h.max, 0), hi = int(v[1], 0, h.max, lo);
    if (Math.max(lo, hi) > 0) hazards[h.key] = [Math.min(lo, hi), Math.max(lo, hi)];
  }
  const levels = int(r.levels, 1, 3, 1) as 1 | 2 | 3;
  const multi = levels > 1;
  const stairs = multi && r.stairs === true;
  let elevator = multi && r.elevator === true;
  if (multi && !stairs && !elevator) elevator = true;
  // Three floors need the elevator: the generator only joins the top floor by lift.
  if (levels === 3) elevator = true;
  const b = (r.budget && typeof r.budget === "object" ? r.budget : {}) as Record<string, unknown>;
  const al = (r.allow && typeof r.allow === "object" ? r.allow : {}) as Record<string, unknown>;
  const requires = ids(r.requires, EXTRAS);
  const allow: CustomSpec["allow"] = {};
  for (const slot of SLOTS) {
    if (!Array.isArray(al[slot])) continue;
    const list = ids(al[slot], SLOT_PARTS[slot]);
    if (slot === "extras") for (const need of requires) if (!list.includes(need)) list.push(need);
    // A single-part slot needs at least one choice; an empty sensor or extra list is a real rule ("none allowed").
    if (list.length || slot === "sensors" || slot === "extras") allow[slot] = list;
  }
  return {
    v: 1,
    name: text(r.name, 40, DEFAULT_SPEC.name),
    story: text(r.story, 280, ""),
    hazards, levels, stairs, elevator,
    gate: !multi && r.gate === true,
    cargo: !multi && r.cargo === true,
    checkpoints: multi ? 0 : int(r.checkpoints, LIMITS.checkpoints[0], LIMITS.checkpoints[1], 0),
    chargers: multi ? 0 : int(r.chargers, LIMITS.chargers[0], LIMITS.chargers[1], 0),
    limit: int(r.limit, LIMITS.limit[0], LIMITS.limit[1], DEFAULT_SPEC.limit),
    budget: { cost: int(b.cost, LIMITS.cost[0], LIMITS.cost[1], DEFAULT_SPEC.budget.cost), mass: int(b.mass, LIMITS.mass[0], LIMITS.mass[1], DEFAULT_SPEC.budget.mass) },
    requires, allow,
    blind: r.blind === true,
  };
}

export function genOf(s: CustomSpec): GenConfig {
  const z: Range = [0, 0];
  const h = (k: HazardKey) => s.hazards[k] ?? z;
  return {
    rocks: h("rocks"), pits: h("pits"), floods: h("floods"), belts: h("belts"), shutters: h("shutters"), drones: h("drones"),
    rollers: h("rollers"), crushers: h("crushers"), sweepers: h("sweepers"), winds: h("winds"),
    ...(s.levels > 1 ? { levels: s.levels, stairs: s.stairs, elevator: s.elevator } : {}),
    ...(s.gate ? { gate: true } : {}), ...(s.cargo ? { cargo: true } : {}), ...(s.checkpoints ? { checkpoints: s.checkpoints } : {}),
    ...(s.chargers ? { chargers: s.chargers } : {}),
  };
}

const toB64Url = (str: string) => {
  const bytes = new TextEncoder().encode(str);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};
const fromB64Url = (s: string) => {
  const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/"));
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
};

/** Only the fields that differ from "nothing" are kept, so ids stay short enough for a link. */
export function encodeSpec(spec: CustomSpec): string {
  const s = normalizeSpec(spec);
  const slim: Record<string, unknown> = { v: 1, name: s.name, hazards: s.hazards, limit: s.limit, budget: s.budget };
  if (s.story) slim.story = s.story;
  if (s.levels > 1) Object.assign(slim, { levels: s.levels, stairs: s.stairs, elevator: s.elevator });
  if (s.gate) slim.gate = true;
  if (s.cargo) slim.cargo = true;
  if (s.checkpoints) slim.checkpoints = s.checkpoints;
  if (s.chargers) slim.chargers = s.chargers;
  if (s.requires.length) slim.requires = s.requires;
  if (Object.keys(s.allow).length) slim.allow = s.allow;
  if (s.blind) slim.blind = true;
  return CUSTOM_PREFIX + toB64Url(JSON.stringify(slim));
}

export const isCustomId = (id: string) => id.startsWith(CUSTOM_PREFIX);

/** The recipe inside a custom id, or null when the id is not a readable custom challenge. */
export function decodeSpec(id: string): CustomSpec | null {
  if (!isCustomId(id) || id.length > 4000) return null;
  try { return normalizeSpec(JSON.parse(fromB64Url(id.slice(CUSTOM_PREFIX.length)))); } catch { return null; }
}

export function challengeFromSpec(spec: CustomSpec): Challenge {
  const s = normalizeSpec(spec);
  const gen = genOf(s);
  return {
    id: encodeSpec(s), name: s.name, tagline: "A challenge made in the Challenge Editor.",
    story: s.story || "A player-made challenge. The map is generated fresh for every run from the recipe below.",
    limit: s.limit, budget: s.budget, gen, intel: intelFor(gen),
    ...(s.requires.length ? { requires: s.requires } : {}),
    ...(Object.keys(s.allow).length ? { allow: s.allow } : {}),
    ...(s.blind ? { blind: true } : {}),
  };
}

const cache = new Map<string, Challenge | null>();
/** Looks up (and caches) the challenge an id describes. */
export function customChallenge(id: string): Challenge | null {
  if (!isCustomId(id)) return null;
  if (!cache.has(id)) { const s = decodeSpec(id); cache.set(id, s ? challengeFromSpec(s) : null); if (cache.size > 50) cache.delete(cache.keys().next().value!); }
  return cache.get(id) ?? null;
}
