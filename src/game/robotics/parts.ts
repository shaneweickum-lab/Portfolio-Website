/** The parts catalogue, budgets, and the copy-and-paste blueprint format. */

export interface Part {
  id: string;
  label: string;
  cost: number;
  mass: number;
  note: string;
}
export interface Chassis extends Part { hp: number }
export interface Motor extends Part { thrust: number; draw: number }
export interface Battery extends Part { capacity: number }
export interface Cpu extends Part { cycles: number; draw: number }

export const CHASSIS: Chassis[] = [
  { id: "light", label: "Light hull", cost: 8, mass: 6, hp: 70, note: "Cheap and nimble, breaks easily. Pushed around by wind." },
  { id: "standard", label: "Standard hull", cost: 14, mass: 10, hp: 100, note: "A sensible middle." },
  { id: "heavy", label: "Heavy hull", cost: 24, mass: 16, hp: 150, note: "Tough, but every kilogram slows you and makes crashes hurt more." },
  { id: "sealed", label: "Sealed hull", cost: 18, mass: 11, hp: 100, note: "Waterproof: immune to flood damage and slowdown (no flotation skirts needed)." },
  { id: "armored", label: "Armored hull", cost: 30, mass: 22, hp: 240, note: "Very tough and very heavy. Needs a strong motor." },
];
export const DRIVES: Part[] = [
  { id: "wheels", label: "Wheels", cost: 6, mass: 2, note: "Fast and light. Slip badly on moving belts. Cannot climb stairs." },
  { id: "tracks", label: "Treads", cost: 12, mass: 5, note: "About 25% slower, but grip moving belts (40% of the slip) and climb stairs at 60% speed." },
  { id: "legs", label: "Legs", cost: 16, mass: 7, note: "A fifth slower, with only a little extra power draw, but step over boulders up to 2.0 radius, climb stairs at 75% speed, barely slip on belts and resist wind." },
  { id: "hover", label: "Hover pads", cost: 22, mass: 6, note: "Ignore belts and flood water and cross a pit if moving faster than 1.2 units/s. Burn extra power, cannot climb stairs and are shoved hard by wind." },
];
/** How each drive behaves. Speed and draw multipliers, belt slip, wind sensitivity, and special abilities. */
export const DRIVE_PHYS: Record<string, { speed: number; draw: number; belt: number; wind: number; baseDraw: number; stepsRocks: boolean; waterproof: boolean; hoversPits: boolean; stairs: number }> = {
  wheels: { speed: 1, draw: 1, belt: 1, wind: 1, baseDraw: 0, stepsRocks: false, waterproof: false, hoversPits: false, stairs: 0 },
  tracks: { speed: 0.75, draw: 1, belt: 0.4, wind: 0.8, baseDraw: 0, stepsRocks: false, waterproof: false, hoversPits: false, stairs: 0.6 },
  legs: { speed: 0.8, draw: 1.0, belt: 0.1, wind: 0.25, baseDraw: 0, stepsRocks: true, waterproof: false, hoversPits: false, stairs: 0.75 },
  hover: { speed: 1, draw: 1.3, belt: 0, wind: 2.5, baseDraw: 0.8, stepsRocks: false, waterproof: true, hoversPits: true, stairs: 0 },
};

export const MOTORS: Motor[] = [
  { id: "small", label: "Small motor", cost: 8, mass: 3, thrust: 14, draw: 1.2, note: "Frugal with power." },
  { id: "medium", label: "Medium motor", cost: 14, mass: 5, thrust: 22, draw: 2.1, note: "Balanced." },
  { id: "large", label: "Large motor", cost: 24, mass: 8, thrust: 34, draw: 3.6, note: "Strong, hungry, heavy." },
];
export const BATTERIES: Battery[] = [
  { id: "small", label: "Small battery", cost: 6, mass: 4, capacity: 60, note: "60 energy units." },
  { id: "medium", label: "Medium battery", cost: 12, mass: 8, capacity: 120, note: "120 energy units." },
  { id: "large", label: "Large battery", cost: 22, mass: 14, capacity: 220, note: "220 energy units." },
];
export const CPUS: Cpu[] = [
  { id: "basic", label: "Basic computer", cost: 6, mass: 1, cycles: 40, draw: 0.3, note: "40 cycles per tick." },
  { id: "fast", label: "Fast computer", cost: 16, mass: 2, cycles: 120, draw: 1, note: "120 cycles per tick." },
];

export interface Sensor extends Part {
  reads: string[];
  draw: number;
}
export const SENSORS: Sensor[] = [
  { id: "ranger_front", label: "Front rangefinder", cost: 5, mass: 1, draw: 0.3, reads: ["front"], note: "Distance to the nearest solid thing straight ahead (max 12, noisy)." },
  { id: "ranger_sides", label: "Side rangefinders", cost: 8, mass: 2, draw: 0.5, reads: ["left", "right"], note: "Distance to solids about 40° left and right (max 12, noisy)." },
  { id: "ground", label: "Ground scanner", cost: 6, mass: 1, draw: 0.3, reads: ["under", "ahead"], note: "Terrain code under you and 2.5 units ahead: FLOOR, WATER, PIT or BELT." },
  { id: "beacon", label: "Goal beacon", cost: 8, mass: 1, draw: 0.3, reads: ["goal_bearing", "goal_dist", "goal_level", "goal_stage"], note: "On staged missions it points at your current objective, and goal_stage says how many checkpoints you have already reached. Noisy bearing in radians (positive means the goal is to your right, negative to your left) and distance to the goal on the map, plus which level the goal is on." },
  { id: "gyro", label: "Gyroscope", cost: 4, mass: 1, draw: 0.1, reads: ["heading"], note: "Your heading in radians (0 = east, turns clockwise on the map)." },
  { id: "odometer", label: "Odometer", cost: 3, mass: 1, draw: 0.1, reads: ["speed", "distance"], note: "Current speed and total distance travelled." },
  { id: "radar", label: "Motion radar", cost: 10, mass: 2, draw: 0.6, reads: ["drone_dist", "drone_bearing"], note: "Nearest moving drone, rolling boulder or sweeper tip within 14 units (99 and 0 if none)." },
  { id: "lidar", label: "Lidar scanner", cost: 14, mass: 2, draw: 0.9, reads: ["gap_bearing", "gap_dist"], note: "Scans 180 degrees ahead and reports the bearing of the widest open direction and how far it stays clear (max 12)." },
  { id: "bump", label: "Bump sensor", cost: 2, mass: 1, draw: 0.05, reads: ["bump"], note: "1 if you hit something solid last tick, else 0." },
  { id: "slip", label: "Slip meter", cost: 5, mass: 1, draw: 0.1, reads: ["slip"], note: "How much you are being pushed or slowed by belts, wind or water (0 when nothing is acting on you)." },
  { id: "gps", label: "Positioning unit", cost: 15, mass: 1, draw: 0.5, reads: ["pos_x", "pos_y"], note: "Your x and y on the map (x runs east 0 to 48, y runs south 0 to 24), slightly noisy." },
  { id: "transit", label: "Transit scanner", cost: 10, mass: 1, draw: 0.4, reads: ["stair_bearing", "stair_dist", "lift_bearing", "lift_dist", "lift_state", "pad_bearing", "pad_dist"], note: "On multi-level maps: bearing and distance to the foot of the nearest staircase going up, the elevator door, and the button you need next (the call button, or the ride button inside the cab). lift_state: 0 away or closed, 1 open here, 2 moving. 99 and 0 if none on this level." },
  { id: "machine", label: "Cargo and switch scanner", cost: 10, mass: 1, draw: 0.4, reads: ["crate_bearing", "crate_dist", "carrying", "button_bearing", "button_dist", "door_bearing", "door_dist", "door_open"], note: "Bearing and distance to a crate, a floor button and a door (99 when there is none), whether you are carrying cargo, and whether the door is open (1) or shut (0)." },
  { id: "dock", label: "Dock finder", cost: 6, mass: 1, draw: 0.1, reads: ["dock_bearing", "dock_dist", "charging"], note: "A mission instrument, like the goal beacon: homes on the infrared signal of the nearest charging station. Bearing in radians and distance (99 and 0 when the map has none), and charging = 1 while the station is filling your battery. Park on a station, nearly still, to charge." },
  { id: "wind", label: "Anemometer", cost: 6, mass: 1, draw: 0.1, reads: ["wind_x", "wind_y"], note: "The wind pushing on you right now (only the y part is ever non-zero: positive pushes south)." },
];
export const EXTRAS: Part[] = [
  { id: "solar", label: "Solar panel", cost: 10, mass: 3, note: "Trickle-charges the battery (+0.8 per second)." },
  { id: "shield", label: "Shield plating", cost: 10, mass: 4, note: "Halves drone collision damage." },
  { id: "float", label: "Flotation skirts", cost: 8, mass: 3, note: "No damage or slowdown from flood water." },
  { id: "bumper", label: "Crash bumpers", cost: 6, mass: 3, note: "Halve damage from collisions and hits by rolling boulders, sweepers and crushers." },
  { id: "repair", label: "Repair nanites", cost: 14, mass: 3, note: "Slowly repair the hull (+1.5 integrity per second) for a little power." },
  { id: "grabber", label: "Grabber", cost: 12, mass: 4, note: "A claw on the front. grab() picks up a crate within 2.2 units ahead; release() drops it. Carrying cargo adds weight." },
  { id: "scout_bay", label: "Scout bay", cost: 18, mass: 5, note: "Carries a small flying scout with its own program. deploy() launches it, dock() recovers and recharges it, send()/recv() pass numbers between you. It flies over everything for about 45 energy." },
  { id: "ballast", label: "Ballast", cost: 3, mass: 6, note: "Dead weight. Resists wind and gives momentum, at the cost of speed and acceleration." },
];

/** Telemetry every robot gets for free. */
export const FREE_SENSE = ["t", "battery", "integrity", "level"];
export const CONSTANTS: Record<string, number> = { PI: Math.PI, FLOOR: 0, WATER: 1, PIT: 2, BELT: 3, STAIRS: 4, PAD: 5, LIFT: 6 };

export interface Blueprint {
  chassis: string;
  drive: string;
  motor: string;
  battery: string;
  cpu: string;
  sensors: string[];
  extras: string[];
  program: string;
  /** Arduino-style C++ source for the main controller, when the player writes in C++. `program` then holds its RoboScript translation, which is what runs. */
  cpp?: string;
  /** A real Arduino sketch for an Uno R3 wired to the robot (see proving-ground/arduino). When present it runs instead of `program`. */
  arduino?: string;
  /** The scout's own program, if a scout bay is fitted. */
  scoutProgram?: string;
  /** Extra parts added by a modular (graph) build: more beams, a second battery and so on. Absent for classic builds. */
  mods?: { cost: number; mass: number; hp: number; thrust: number; motorDraw: number; capacity: number };
}

export const DEFAULT_PROGRAM = `// runs once every tick (20 times a second)
// try: drive toward the goal, steer round obstacles
let turn = sense.goal_bearing * 1.5;
if (sense.front < 3) {
  turn = 1;
}
drive(0.8 + turn, 0.8 - turn);
`;

export const DEFAULT_BLUEPRINT: Blueprint = {
  chassis: "standard",
  drive: "wheels",
  motor: "medium",
  battery: "medium",
  cpu: "basic",
  sensors: ["ranger_front", "beacon"],
  extras: [],
  program: DEFAULT_PROGRAM,
};

/** A working example for Tidal Crossing. It clears most maps but fails on some, which leaves room to improve it. */
export const STARTER_PROGRAM = `// Steer toward the goal beacon at full speed.
let turn = clamp(sense.goal_bearing * 1.5, -1, 1);
let speed = 1;
if (mem.hold > 0) {
  // Committed to dodging: keep turning the same way for a moment.
  mem.hold = mem.hold - 1;
  turn = mem.dir;
  speed = 0.6;
} else {
  // Something solid ahead, or a pit: pick a side and commit.
  if (sense.front < 4 || sense.ahead == PIT) {
    if (sense.goal_bearing > 0) { mem.dir = 1; } else { mem.dir = -1; }
    mem.hold = 10;
  }
}
drive(clamp(speed + turn * 0.5, -1, 1), clamp(speed - turn * 0.5, -1, 1));`;

export const STARTER_BLUEPRINT: Blueprint = {
  chassis: "light",
  drive: "wheels",
  motor: "medium",
  battery: "medium",
  cpu: "fast",
  sensors: ["ranger_front", "ground", "beacon"],
  extras: ["float"],
  program: STARTER_PROGRAM,
};

const find = <T extends Part>(list: T[], id: string) => list.find((p) => p.id === id);

export interface Stats {
  cost: number;
  mass: number;
  hp: number;
  thrust: number;
  motorDraw: number;
  capacity: number;
  cycles: number;
  cpuDraw: number;
  sensorDraw: number;
  topSpeed: number;
  accel: number;
}

export function statsOf(bp: Blueprint): Stats {
  const ch = find(CHASSIS, bp.chassis) ?? CHASSIS[1];
  const dr = find(DRIVES, bp.drive) ?? DRIVES[0];
  const mo = find(MOTORS, bp.motor) ?? MOTORS[1];
  const ba = find(BATTERIES, bp.battery) ?? BATTERIES[1];
  const cp = find(CPUS, bp.cpu) ?? CPUS[0];
  const sens = bp.sensors.map((s) => find(SENSORS, s)).filter(Boolean) as Sensor[];
  const ext = bp.extras.map((s) => find(EXTRAS, s)).filter(Boolean) as Part[];
  const all: Part[] = [ch, dr, mo, ba, cp, ...sens, ...ext];
  const cost = all.reduce((a, p) => a + p.cost, 0);
  const mass = all.reduce((a, p) => a + p.mass, 0);
  const drive = (DRIVE_PHYS[bp.drive] ?? DRIVE_PHYS.wheels).speed;
  const topSpeed = Math.min(6, (4.5 * (mo.thrust + (bp.mods?.thrust ?? 0))) / (mass + (bp.mods?.mass ?? 0))) * drive;
  const m = bp.mods;
  const cost2 = cost + (m?.cost ?? 0);
  const mass2 = mass + (m?.mass ?? 0);
  const thrust2 = mo.thrust + (m?.thrust ?? 0);
  return {
    cost: cost2, mass: mass2, hp: ch.hp + (m?.hp ?? 0), thrust: thrust2, motorDraw: mo.draw * (DRIVE_PHYS[bp.drive] ?? DRIVE_PHYS.wheels).draw + (m?.motorDraw ?? 0), capacity: ba.capacity + (m?.capacity ?? 0),
    cycles: cp.cycles, cpuDraw: cp.draw, sensorDraw: sens.reduce((a, s) => a + s.draw, 0) + (bp.extras.includes("repair") ? 0.4 : 0) + (DRIVE_PHYS[bp.drive] ?? DRIVE_PHYS.wheels).baseDraw,
    topSpeed, accel: Math.max(0.6, Math.min(6, (thrust2 / mass2) * 1.6)),
  };
}

export function senseNamesFor(bp: Blueprint): string[] {
  const out = [...FREE_SENSE];
  for (const id of bp.sensors) {
    const s = find(SENSORS, id);
    if (s) out.push(...s.reads);
  }
  return out;
}

export function validate(bp: Blueprint, budget: { cost: number; mass: number }): string[] {
  const errs: string[] = [];
  const st = statsOf(bp);
  if (st.cost > budget.cost) errs.push(`Over the cost budget: ${st.cost} of ${budget.cost}.`);
  if (st.mass > budget.mass) errs.push(`Over the mass limit: ${st.mass} of ${budget.mass}.`);
  return errs;
}

export function serialize(bp: Blueprint): string {
  return [
    `chassis: ${bp.chassis}`,
    `drive: ${bp.drive}`,
    `motor: ${bp.motor}`,
    `battery: ${bp.battery}`,
    `cpu: ${bp.cpu}`,
    `sensors: ${bp.sensors.join(", ")}`,
    `extras: ${bp.extras.join(", ")}`,
    `program:`,
    bp.program.trimEnd(),
    ...(bp.scoutProgram?.trim() ? ["", "scout program:", bp.scoutProgram.trimEnd()] : []),
    "",
  ].join("\n");
}

export type ParseResult = { ok: true; blueprint: Blueprint } | { ok: false; errors: string[] };

const ONE: [keyof Blueprint, Part[]][] = [
  ["chassis", CHASSIS], ["drive", DRIVES], ["motor", MOTORS], ["battery", BATTERIES], ["cpu", CPUS],
];

/** Parse a pasted blueprint. Tolerant of code fences, case and spacing; strict about part names. */
export function parseBlueprint(text: string): ParseResult {
  const errors: string[] = [];
  const lines = text.replace(/\r/g, "").split("\n").filter((l) => !/^\s*```/.test(l));
  const progAt = lines.findIndex((l) => /^\s*program\s*:?\s*$/i.test(l));
  const scoutAt = lines.findIndex((l, i) => i > progAt && /^\s*scout\s+program\s*:?\s*$/i.test(l));
  const head = progAt === -1 ? lines : lines.slice(0, progAt);
  const program = progAt === -1 ? "" : lines.slice(progAt + 1, scoutAt === -1 ? undefined : scoutAt).join("\n").trimEnd();
  const scoutProgram = scoutAt === -1 ? "" : lines.slice(scoutAt + 1).join("\n").trimEnd();
  if (progAt === -1) errors.push('No "program:" line found. Put the code after a line that says program:');
  const kv: Record<string, string> = {};
  for (const raw of head) {
    const line = raw.trim();
    if (!line || line.startsWith("//") || line.startsWith("#")) continue;
    const m = /^([a-z_]+)\s*:\s*(.*)$/i.exec(line);
    if (!m) { errors.push(`Could not read the line: "${line}"`); continue; }
    const key = m[1].toLowerCase() === "hull" ? "chassis" : m[1].toLowerCase();
    kv[key] = m[2].trim().toLowerCase();
  }
  if (kv.drive === "treads" || kv.drive === "tread") kv.drive = "tracks";
  const bp: Blueprint = { ...DEFAULT_BLUEPRINT, sensors: [], extras: [], program, ...(scoutProgram ? { scoutProgram } : {}) };
  for (const [key, list] of ONE) {
    const v = kv[key];
    if (!v) { errors.push(`Missing "${key}:". Choose one of: ${list.map((p) => p.id).join(", ")}.`); continue; }
    if (!list.some((p) => p.id === v)) { errors.push(`Unknown ${key} "${v}". Choose one of: ${list.map((p) => p.id).join(", ")}.`); continue; }
    (bp as unknown as Record<string, string>)[key] = v;
  }
  const many = (key: string, list: Part[]) => {
    const raw = kv[key] ?? "";
    const ids = raw.split(/[,\s]+/).filter((s) => s && s !== "none");
    const out: string[] = [];
    for (const id of ids) {
      if (!list.some((p) => p.id === id)) errors.push(`Unknown ${key.replace(/s$/, "")} "${id}". Choose from: ${list.map((p) => p.id).join(", ")}.`);
      else if (!out.includes(id)) out.push(id);
    }
    return out;
  };
  bp.sensors = many("sensors", SENSORS);
  bp.extras = many("extras", EXTRAS);
  const known = new Set(["chassis", "drive", "motor", "battery", "cpu", "sensors", "extras"]);
  for (const k of Object.keys(kv)) if (!known.has(k)) errors.push(`Unknown setting "${k}".`);
  return errors.length ? { ok: false, errors } : { ok: true, blueprint: bp };
}
