import { BATTERIES, CHASSIS, CPUS, DRIVES, EXTRAS, MOTORS, SENSORS } from "@/game/robotics/parts";

/** Everything a robot is built from. Data only: the workshop, the validator and the stats all read this one table. */
export type Category = "frame" | "structure" | "drive" | "motor" | "battery" | "cpu" | "sensor" | "extra";
export type Size = readonly [number, number, number]; // cells: x forward, y up, z sideways

export interface ComponentDef {
  id: string;
  label: string;
  category: Category;
  /** Footprint in grid cells before rotation. */
  size: Size;
  mass: number;
  cost: number;
  /** Hull integrity this part adds (frames and structure only). */
  hp: number;
  material: string;
  /** Colour used in the workshop view. */
  color: string;
  note: string;
  /** Which classic slot this maps to, so a modular robot can run on the existing simulation. */
  legacy?: { slot: "chassis" | "drive" | "motor" | "battery" | "cpu" | "sensors" | "extras"; id: string };
  /** What the part physically does today. Honest labels: "diagnostic" means it only shows in the workshop for now. */
  behaviours: string[];
  /** Largest sum of all connected mass a frame is rated to carry (frames only). */
  rating?: number;
}

const SIZES: Record<string, Size> = {
  light: [4, 1, 3], standard: [5, 2, 3], heavy: [6, 2, 4], sealed: [5, 2, 3], armored: [6, 2, 4],
  wheels: [4, 1, 5], tracks: [5, 1, 5], legs: [4, 1, 5], hover: [5, 1, 4],
  small: [1, 1, 1], medium: [2, 1, 1], large: [2, 1, 2],
};
const COLORS: Record<Category, string> = {
  frame: "#8fa3a8", structure: "#6f8186", drive: "#c9a24b", motor: "#d46a4a", battery: "#5bbf7a", cpu: "#5aa6d6", sensor: "#b58ae0", extra: "#d6c15a",
};
const MATERIAL: Record<string, string> = { light: "alloy", standard: "steel", heavy: "steel", sealed: "sealed alloy", armored: "armour plate" };

const defs: ComponentDef[] = [];
for (const c of CHASSIS) defs.push({ id: `frame_${c.id}`, label: c.label, category: "frame", size: SIZES[c.id], mass: c.mass, cost: c.cost, hp: 0, material: MATERIAL[c.id] ?? "steel", color: COLORS.frame, note: c.note, legacy: { slot: "chassis", id: c.id }, behaviours: ["structure", "holds hit points"], rating: c.hp });
for (const d of DRIVES) defs.push({ id: `drive_${d.id}`, label: d.label, category: "drive", size: SIZES[d.id], mass: d.mass, cost: d.cost, hp: 0, material: "alloy", color: COLORS.drive, note: d.note, legacy: { slot: "drive", id: d.id }, behaviours: ["moves the robot"] });
for (const m of MOTORS) defs.push({ id: `motor_${m.id}`, label: m.label, category: "motor", size: m.id === "large" ? [2, 1, 2] : [2, 1, 1], mass: m.mass, cost: m.cost, hp: 0, material: "steel", color: COLORS.motor, note: m.note, legacy: { slot: "motor", id: m.id }, behaviours: ["adds thrust", "draws power"] });
for (const b of BATTERIES) defs.push({ id: `battery_${b.id}`, label: b.label, category: "battery", size: b.id === "small" ? [1, 1, 2] : b.id === "medium" ? [2, 1, 2] : [2, 1, 3], mass: b.mass, cost: b.cost, hp: 0, material: "cell pack", color: COLORS.battery, note: b.note, legacy: { slot: "battery", id: b.id }, behaviours: ["stores energy"] });
for (const c of CPUS) defs.push({ id: `cpu_${c.id}`, label: c.label, category: "cpu", size: c.id === "fast" ? [1, 1, 2] : [1, 1, 1], mass: c.mass, cost: c.cost, hp: 0, material: "circuit board", color: COLORS.cpu, note: c.note, legacy: { slot: "cpu", id: c.id }, behaviours: ["runs the program"] });
for (const s of SENSORS) defs.push({ id: `sensor_${s.id}`, label: s.label, category: "sensor", size: [1, 1, 1], mass: s.mass, cost: s.cost, hp: 0, material: "instrument", color: COLORS.sensor, note: s.note, legacy: { slot: "sensors", id: s.id }, behaviours: ["feeds the program", "draws power"] });
for (const e of EXTRAS) defs.push({ id: `extra_${e.id}`, label: e.label, category: "extra", size: e.id === "solar" ? [2, 1, 2] : [1, 1, 2], mass: e.mass, cost: e.cost, hp: 0, material: "mixed", color: COLORS.extra, note: e.note, legacy: { slot: "extras", id: e.id }, behaviours: ["special equipment"] });

/** Structural parts: no classic equivalent. They add mass, cost and hit points and let you reach where you need to. */
defs.push(
  { id: "beam_s", label: "Beam (short)", category: "structure", size: [3, 1, 1], mass: 1, cost: 1, hp: 6, material: "steel", color: COLORS.structure, note: "A light strut. Connects parts that do not touch.", behaviours: ["structure", "adds a little hit points"] },
  { id: "beam_l", label: "Beam (long)", category: "structure", size: [5, 1, 1], mass: 2, cost: 2, hp: 10, material: "steel", color: COLORS.structure, note: "A long strut for reaching out.", behaviours: ["structure", "adds a little hit points"] },
  { id: "plate", label: "Armour plate", category: "structure", size: [2, 1, 2], mass: 3, cost: 4, hp: 22, material: "armour plate", color: COLORS.structure, note: "Flat plating. Real protection, real weight.", behaviours: ["structure", "adds hit points"] },
  { id: "bracket", label: "Bracket", category: "structure", size: [1, 1, 1], mass: 1, cost: 1, hp: 4, material: "steel", color: COLORS.structure, note: "A small joiner for awkward gaps.", behaviours: ["structure"] },
  { id: "cargo_deck", label: "Cargo platform", category: "structure", size: [3, 1, 3], mass: 3, cost: 5, hp: 4, material: "alloy", color: COLORS.structure, note: "A flat deck for carrying things. Cargo is not simulated yet: it only counts as mass for now.", behaviours: ["structure", "diagnostic: cargo is not simulated yet"] },
);

export const REGISTRY: readonly ComponentDef[] = defs;
const BY_ID = new Map(defs.map((d) => [d.id, d]));
export const getDef = (id: string): ComponentDef | undefined => BY_ID.get(id);
export const CATEGORIES: { id: Category; label: string }[] = [
  { id: "frame", label: "Frames" }, { id: "structure", label: "Structure" }, { id: "drive", label: "Drives" }, { id: "motor", label: "Motors" },
  { id: "battery", label: "Batteries" }, { id: "cpu", label: "Computers" }, { id: "sensor", label: "Sensors" }, { id: "extra", label: "Extras" },
];
export const byCategory = (c: Category) => defs.filter((d) => d.category === c);
