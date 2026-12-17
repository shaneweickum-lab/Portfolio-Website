/** Deterministic simulation. Same blueprint + same seed = exactly the same run, every time. */
import { makeRng } from "./rng";
import { CHANNELS, MEM_LIMITS, compile, runTick, type ScriptError, type TickResult } from "./script";
import { compileSketch } from "../proving-ground/arduino/compiler";
import { DEFAULT_WIRING, Uno, type SerialLine } from "../proving-ground/arduino/board";
import { sketchHardwareErrors } from "../proving-ground/arduino/robot";
import { LEG_WIRING, Quadruped, pulseToAngle } from "../proving-ground/arduino/legs";
import { DRIVE_PHYS, SENSORS as ALL_SENSORS, senseNamesFor, statsOf, type Blueprint } from "./parts";
import {
  ARENA, BUTTON_R, CHARGE_MAX_SPEED, CHARGE_RATE, CHECKPOINT_R, CRATE_MASS, CRATE_R, CRUSHER_DAMAGE, GATE_OPEN_TIME, GRAB_REACH, gateRects, DRONE_R, ELEV_OPEN_TIME, ELEV_TRAVEL, GOAL_R, PAD_R, ROBOT_R, ROLLER_DAMAGE, SWEEPER_DAMAGE, beltDir,
  crusherRect, dronePos, elevatorRects, floodWet, floorOf, generate, innerPad, liftDoor, rollerPos, shutterRects, stairsFor,
  sweeperTip, windPush,
  type GenConfig, type World,
} from "./world";

export const DT = 0.05;

/** What the scout can read. */
export const SCOUT_SENSE = ["t", "battery", "x", "y", "heading", "goal_bearing", "goal_dist", "pit_bearing", "pit_dist", "rock_bearing", "rock_dist", "home_bearing", "home_dist"];
export const SCOUT_ENERGY = 45, SCOUT_SPEED = 4, SCOUT_RANGE = 25, SCOUT_DOCK = 2.5, SCOUT_CYCLES = 40, SCOUT_MEM = 8;

/** One recorded tick. `lvl` is fractional while riding the elevator; `ep` is the elevator's height in levels; `eo` is 1 when its doors are open. */
export interface Frame { x: number; y: number; theta: number; battery: number; integrity: number; l: number; r: number; lvl: number; ep: number; eo: number;
  /** Cargo crate position and whether it is being carried (only on cargo maps). */
  cx?: number; cy?: number; cc?: number;
  /** 1 when the gate's door is open (only on gate maps). */
  go?: number;
  /** Checkpoints reached so far (only on staged missions). */
  cp?: number;
  /** Scout position and state: 0 docked, 1 flying, 2 out of power (only with a scout bay). */
  sx?: number; sy?: number; ss?: number;
  /** 1 while charging at a station (only on maps with chargers). */
  ch?: number;
  /** Servo angles of a legged robot driven by a sketch: hips 0–3 then knees 0–3 (front-left, front-right, rear-left, rear-right). */
  lg?: number[] }
/** The HC-SR04 hears echoes inside a cone of roughly ±15° (provisional; see the fidelity audit). Out to 4 m (40 units). */
const ECHO_BEAM = [-15, -7.5, 0, 7.5, 15].map((d) => (d * Math.PI) / 180);
const ECHO_MAX_UNITS = 40;
/**
 * A legged robot running a real sketch walks at hobby-servo speed (a few cm/s), far slower than the classic model the
 * challenge limits were set for. Such runs get this many times the time limit, and battery drain per second is divided
 * by the same factor so a run uses a comparable share of the battery, as is flood-water damage per second. Moving
 * hazards (drones, rollers, belts, shutters) keep their real speed. The screens show the limit used.
 */
export const LEGGED_TIME_FACTOR = 3;
const LEG_SUBSTEPS = 5;
export interface RunEvent { t: number; text: string }
export type Cause = "goal" | "pit" | "battery" | "destroyed" | "timeout" | "cargo";

export interface RunResult {
  ok: boolean;
  cause: Cause;
  summary: string;
  seed: number;
  time: number;
  /** The time limit that applied to this run, in seconds. */
  limit: number;
  score: number;
  progress: number;
  world: World;
  frames: Frame[];
  events: RunEvent[];
  stats: { cyclesMax: number; truncatedTicks: number; energyUsed: number; integrityLeft: number; batteryLeft: number; topSpeedSeen: number; hits: number; charged: number };
  /** Present when an Arduino sketch drove the robot: what it printed, and how the simulated board fared. */
  board?: { serial: SerialLine[]; crashed: string | null; ramPeak: number; notes: string[]; approxTicks: number };
}
export type RunOutcome = { ok: true; result: RunResult } | { ok: false; errors: string[] };

export interface RunOptions {
  seed: number;
  limit: number;
  gen: GenConfig;
  budget: { cost: number; mass: number };
  /** Curriculum: extras the robot must carry for this mission (for example a scout bay). */
  require?: string[];
  /** Player-made challenges: the only parts allowed in each slot. A slot that is absent allows every part. */
  allow?: Partial<Record<PartSlot, string[]>>;
}

export type PartSlot = "chassis" | "drive" | "motor" | "battery" | "cpu" | "sensors" | "extras";
const label = (id: string) => id.replace(/_/g, " ");
/** Reasons a blueprint breaks a challenge's allowed-parts list, or an empty list. */
export function disallowedParts(bp: Blueprint, allow: RunOptions["allow"]): string[] {
  if (!allow) return [];
  const out: string[] = [];
  for (const slot of ["chassis", "drive", "motor", "battery", "cpu"] as const) {
    const ok = allow[slot];
    if (ok && !ok.includes(bp[slot])) out.push(`This challenge does not allow the ${label(bp[slot])} ${slot === "cpu" ? "computer" : slot}.`);
  }
  for (const slot of ["sensors", "extras"] as const) {
    const ok = allow[slot];
    if (ok) for (const id of bp[slot]) if (!ok.includes(id)) out.push(`This challenge does not allow the ${label(id)} ${slot === "sensors" ? "sensor" : "extra"}.`);
  }
  return out;
}

const sub = (a: number, b: number) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
type Rect = { x0: number; y0: number; x1: number; y1: number };
const nearestOnRect = (r: Rect, px: number, py: number) => {
  const cx = Math.max(r.x0, Math.min(px, r.x1)), cy = Math.max(r.y0, Math.min(py, r.y1));
  return { d: Math.hypot(px - cx, py - cy), cx, cy };
};
const distToSegment = (px: number, py: number, ax: number, ay: number, bx: number, by: number) => {
  const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1;
  const u = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l2));
  return { d: Math.hypot(px - (ax + u * dx), py - (ay + u * dy)), cx: ax + u * dx, cy: ay + u * dy };
};

export function runChallenge(bp: Blueprint, opt: RunOptions): RunOutcome {
  const st = statsOf(bp);
  const errors: string[] = [];
  for (const need of opt.require ?? []) if (!bp.extras.includes(need)) errors.push(`This mission needs a ${need.replace(/_/g, " ")} fitted.`);
  errors.push(...disallowedParts(bp, opt.allow));
  if (st.cost > opt.budget.cost) errors.push(`Over the cost budget: ${st.cost} of ${opt.budget.cost}.`);
  if (st.mass > opt.budget.mass) errors.push(`Over the mass limit: ${st.mass} of ${opt.budget.mass}.`);
  const allSense = ["t", "battery", "integrity", "level", ...ALL_SENSORS.flatMap((s) => s.reads)];
  const sketch = bp.arduino !== undefined ? compileSketch(bp.arduino) : null;
  if (sketch && !sketch.ok) errors.push(...sketch.errors.map((e) => `Sketch line ${e.line}: ${e.message}`));
  if (sketch?.ok) errors.push(...sketchHardwareErrors(sketch.program, bp));
  const compiled = compile(sketch ? "drive(0, 0);" : bp.program, senseNamesFor(bp), allSense, { memLimit: MEM_LIMITS[bp.cpu] ?? MEM_LIMITS.basic, grabber: bp.extras.includes("grabber"), scoutBay: bp.extras.includes("scout_bay") });
  if (!compiled.ok) errors.push(...compiled.errors.map((e: ScriptError) => `Line ${e.line}: ${e.message}`));
  const bay = bp.extras.includes("scout_bay");
  const scoutC = bay && bp.scoutProgram?.trim() ? compile(bp.scoutProgram, SCOUT_SENSE, SCOUT_SENSE, { role: "scout", memLimit: SCOUT_MEM }) : null;
  if (scoutC && !scoutC.ok) errors.push(...scoutC.errors.map((e: ScriptError) => `Scout, line ${e.line}: ${e.message}`));
  if (!bay && bp.scoutProgram?.trim()) errors.push("A scout program is written but no scout bay is fitted.");
  if (errors.length || !compiled.ok) return { ok: false, errors };

  const world = generate(opt.seed, opt.gen);
  let level = 0;
  let fl = floorOf(world, level);
  const el = world.elevator;
  const E = { pos: el ? el.levels - 1 : 0, target: 0, dir: 0, moving: false, openT: 0 };
  let riding = false;
  let gateWasOpen = false;
  // The scout: a small flyer launched from the bay. 0 docked, 1 flying, 2 out of power.
  const scout = { s: 0, x: 0, y: 0, th: 0, energy: SCOUT_ENERGY, mem: {} as Record<string, number> };
  const chToScout = new Array<number>(CHANNELS).fill(0), chToMain = new Array<number>(CHANNELS).fill(0);
  const gate = world.gate;
  let gateT = 0;
  const crate = world.crate ? { x: world.crate.x, y: world.crate.y, carried: false, lost: false } : null;
  const grabber = bp.extras.includes("grabber");
  let rideArmed = true; // the ride button must be left before it can be pressed again

  let maxLevel = 0;
  const bestXY: number[] = [];
  const noise = makeRng(opt.seed ^ 0x9e3779b9);
  const has = (id: string) => bp.sensors.includes(id);
  const phys = DRIVE_PHYS[bp.drive] ?? DRIVE_PHYS.wheels;
  const sealed = bp.chassis === "sealed";
  const floatProof = bp.extras.includes("float") || sealed || phys.waterproof;
  const shield = bp.extras.includes("shield");
  const solar = bp.extras.includes("solar");
  const bumper = bp.extras.includes("bumper");
  const repair = bp.extras.includes("repair");
  const hitMul = bumper ? 0.5 : 1;

  let x = world.start.x, y = world.start.y, th = world.start.theta;
  let vl = 0, vr = 0;
  let energy = st.capacity;
  let hp = st.hp;
  let travelled = 0;
  let speed = 0;
  let hitCooldown = 0, crashCooldown = 0;
  let bumped = 0, hits = 0, topSeen = 0;
  let slip = 0;
  let windNow = 0;
  const cps = world.checkpoints;
  let cpIdx = 0;
  const objective = () => (cpIdx < cps.length ? cps[cpIdx] : world.goal);
  let minGoal = Math.hypot(x - world.goal.x, y - world.goal.y);
  const startGoal = minGoal;
  let legStart = Math.hypot(x - objective().x, y - objective().y), legMin = legStart;
  const mem: Record<string, number> = {};
  const frames: Frame[] = [];
  const events: RunEvent[] = [];
  const logOnce = new Set<string>();
  const note = (t: number, key: string, text: string) => { if (!logOnce.has(key)) { logOnce.add(key); events.push({ t, text }); } };
  let cyclesMax = 0, truncated = 0, used = 0;
  let charging = false, charged = 0;
  let cause: Cause = "timeout";
  let t = 0;

  const hurt = (amount: number, text: string, kind: "hit" | "crash" = "hit") => {
    if (kind === "hit") { if (hitCooldown > 0) return; hitCooldown = 1; } else { if (crashCooldown > 0) return; crashCooldown = 0.4; }
    const dmg = Math.round(amount * hitMul);
    if (dmg <= 0) return;
    hp -= dmg; hits++; bumped = 1;
    events.push({ t, text: `${text} (${dmg} damage).` });
  };

  const windAt = (px: number, time: number) => {
    let w = 0;
    for (const wd of fl.winds) if (px > wd.x0 && px < wd.x0 + wd.w) w += windPush(wd, time);
    return w;
  };
  const elevLevel = () => Math.round(E.pos);
  const present = (lv: number) => !!el && !E.moving && elevLevel() === lv;
  const doorOpen = (lv: number) => present(lv) && E.openT > 0;
  const inCab = () => !!el && !riding && doorOpen(level) && Math.abs(x - el.x) < el.half - 0.4 && Math.abs(y - el.y) < el.half - 0.4;
  const inStairs = (px: number, py: number) => stairsFor(world, level).some((s) => px > s.x && px < s.x + s.w && py > s.y && py < s.y + s.h);
  const terrainAt = (px: number, py: number, time: number): number => {
    for (const p of fl.pits) if (Math.hypot(px - p.x, py - p.y) < p.r) return 2;
    for (const f of fl.floods) if (px > f.x0 && px < f.x0 + f.w && floodWet(f, time)) return 1;
    for (const b of fl.belts) if (px > b.x0 && px < b.x0 + b.w && py > b.y0 && py < b.y0 + b.h) return 3;
    if (inStairs(px, py)) return 4;
    if (el) {
      if (Math.hypot(px - el.pads[level]?.x, py - el.pads[level]?.y) < PAD_R) return 5;
      if (doorOpen(level) && Math.hypot(px - innerPad(el).x, py - innerPad(el).y) < PAD_R) return 5;
      if (doorOpen(level) && Math.abs(px - el.x) < el.half && Math.abs(py - el.y) < el.half) return 6;
    }
    return 0;
  };
  const solidRects = (time: number): Rect[] => [
    ...fl.shutters.flatMap((s) => shutterRects(s, time)),
    ...fl.crushers.map((c) => crusherRect(c, time)),
    ...(gate && level === 0 ? gateRects(gate, gateT > 0) : []),
    ...(el ? elevatorRects(el, present(level), doorOpen(level)) : []),
    // Robots that cannot climb treat a staircase as a wall.
    ...(phys.stairs <= 0 ? stairsFor(world, level).map((s) => ({ x0: s.x, y0: s.y, x1: s.x + s.w, y1: s.y + s.h })) : []),
  ];
  const ray = (ang: number, max = 12): number => {
    const dx = Math.cos(ang), dy = Math.sin(ang);
    const rects = solidRects(t);
    const rolls = fl.rollers.map((d) => ({ d, p: rollerPos(d, t) }));
    for (let s = 0.4; s <= max; s += 0.25) {
      const px = x + dx * s, py = y + dy * s;
      if (px < 0 || py < 0 || px > ARENA.w || py > ARENA.h) return s;
      if (fl.rocks.some((c) => Math.hypot(px - c.x, py - c.y) < c.r)) return s;
      if (rects.some((r) => px > r.x0 && px < r.x1 && py > r.y0 && py < r.y1)) return s;
      if (fl.drones.some((d) => { const p = dronePos(d, t); return Math.hypot(px - p.x, py - p.y) < DRONE_R; })) return s;
      if (rolls.some((q) => Math.hypot(px - q.p.x, py - q.p.y) < q.d.r)) return s;
    }
    return max;
  };
  const n = (sd: number) => (noise.next() - 0.5) * 2 * sd;
  // The Arduino Uno, when a sketch drives the robot. 1 unit = 10 cm; bearings in degrees, positive to the right.
  let portBump = false;
  const board = sketch?.ok ? new Uno(sketch.program, DEFAULT_WIRING, opt.seed, {
    echoCm: () => {
      if (!has("ranger_front")) return null;
      let d = ECHO_MAX_UNITS;
      for (const a of ECHO_BEAM) d = Math.min(d, ray(th + a, ECHO_MAX_UNITS));
      return d >= ECHO_MAX_UNITS ? null : Math.max(0, d * 10 + n(0.5));
    },
    bumped: () => has("bump") && portBump,
    beacon: () => {
      if (!has("beacon")) return null;
      const ob = objective();
      return { bearing: (sub(Math.atan2(ob.y - y, ob.x - x), th) * 180) / Math.PI + n(3), distCm: Math.hypot(ob.x - x, ob.y - y) * 10 + n(4) };
    },
    dock: () => {
      if (!has("dock") || level !== 0 || !world.chargers.length) return null;
      let best = Infinity, bearing = 0;
      for (const c of world.chargers) { const d = Math.hypot(c.x - x, c.y - y); if (d < best) { best = d; bearing = sub(Math.atan2(c.y - y, c.x - x), th); } }
      return { bearing: (bearing * 180) / Math.PI + n(2), distCm: best * 10 + n(1.5) };
    },
  }) : null;
  let boardDown = false;
  let smoothSpeed = 0;
  const legs = board && bp.drive === "legs" ? new Quadruped() : null;
  const limit = legs ? opt.limit * LEGGED_TIME_FACTOR : opt.limit;
  const legV = { fwd: 0, lat: 0, om: 0, effort: 0 };

  const maxTicks = Math.round(limit / DT);
  for (let tick = 0; tick < maxTicks; tick++) {
    t = tick * DT;
    windNow = windAt(x, t);
    // ---- elevator ----
    if (el) {
      if (E.moving) {
        E.pos += (E.dir * DT) / ELEV_TRAVEL;
        if ((E.dir > 0 && E.pos >= E.target) || (E.dir < 0 && E.pos <= E.target)) {
          E.pos = E.target; E.moving = false; E.openT = ELEV_OPEN_TIME;
          if (riding) { riding = false; level = E.target; fl = floorOf(world, level); maxLevel = Math.max(maxLevel, level); events.push({ t, text: `Elevator arrived: now on level ${level + 1}.` }); }
          else events.push({ t, text: `The elevator arrived at level ${E.target + 1}.` });
        }
      } else if (E.openT > 0 && !inCab()) {
        E.openT = Math.max(0, E.openT - DT);
        if (E.openT === 0) events.push({ t, text: `The elevator doors closed on level ${elevLevel() + 1}.` });
      }
    }
    // ---- sense ----
    const sense: Record<string, number> = { t, battery: (energy / st.capacity) * 100, integrity: (hp / st.hp) * 100, level };
    if (has("ranger_front")) sense.front = Math.max(0, ray(th) + n(0.25));
    if (has("ranger_sides")) { sense.left = Math.max(0, ray(th - 0.7) + n(0.25)); sense.right = Math.max(0, ray(th + 0.7) + n(0.25)); }
    if (has("ground")) {
      sense.under = terrainAt(x, y, t);
      sense.ahead = terrainAt(x + Math.cos(th) * 2.5, y + Math.sin(th) * 2.5, t);
    }
    if (has("beacon")) {
      const ob = objective();
      const gd = Math.hypot(ob.x - x, ob.y - y);
      sense.goal_stage = cpIdx;
      sense.goal_bearing = sub(Math.atan2(ob.y - y, ob.x - x), th) + n(0.06);
      sense.goal_dist = gd + n(0.4);
      sense.goal_level = world.goalLevel;
    }
    if (has("dock")) {
      let best = 99, bearing = 0;
      for (const c of world.chargers) {
        if (level !== 0) break;
        const d = Math.hypot(c.x - x, c.y - y);
        if (d < best) { best = d; bearing = sub(Math.atan2(c.y - y, c.x - x), th); }
      }
      sense.dock_dist = best < 99 ? best + n(0.15) : 99;
      sense.dock_bearing = best < 99 ? bearing + n(0.04) : 0;
      sense.charging = charging ? 1 : 0;
    }
    if (has("gyro")) sense.heading = Math.atan2(Math.sin(th), Math.cos(th)) + n(0.01);
    if (has("odometer")) { sense.speed = speed; sense.distance = travelled; }
    if (has("radar")) {
      let best = 99, bearing = 0;
      const movers = [
        ...fl.drones.map((d) => dronePos(d, t)),
        ...fl.rollers.map((d) => rollerPos(d, t)),
        ...fl.sweepers.map((s) => sweeperTip(s, t)),
      ];
      for (const p of movers) {
        const dd = Math.hypot(p.x - x, p.y - y);
        if (dd < best && dd <= 14) { best = dd; bearing = sub(Math.atan2(p.y - y, p.x - x), th); }
      }
      sense.drone_dist = best; sense.drone_bearing = bearing;
    }
    if (has("lidar")) {
      // 13 rays across 180 degrees; find the widest run of open rays.
      const N = 13, dists: number[] = [];
      for (let i = 0; i < N; i++) dists.push(ray(th - Math.PI / 2 + (i * Math.PI) / (N - 1)));
      let bestStart = 0, bestLen = 0, runStart = -1;
      for (let i = 0; i <= N; i++) {
        const open = i < N && dists[i] > 6;
        if (open && runStart < 0) runStart = i;
        if (!open && runStart >= 0) { if (i - runStart > bestLen) { bestLen = i - runStart; bestStart = runStart; } runStart = -1; }
      }
      if (bestLen === 0) {
        const far = dists.indexOf(Math.max(...dists));
        sense.gap_bearing = -Math.PI / 2 + (far * Math.PI) / (N - 1) + n(0.03); sense.gap_dist = dists[far];
      } else {
        const mid = bestStart + (bestLen - 1) / 2;
        sense.gap_bearing = -Math.PI / 2 + (mid * Math.PI) / (N - 1) + n(0.03);
        sense.gap_dist = Math.min(...dists.slice(bestStart, bestStart + bestLen));
      }
    }
    if (has("bump")) sense.bump = bumped;
    if (has("slip")) sense.slip = slip;
    if (has("gps")) { sense.pos_x = x + n(0.1); sense.pos_y = y + n(0.1); }
    if (has("wind")) { sense.wind_x = 0; sense.wind_y = windNow + n(0.05); }
    if (has("transit")) {
      const bearingTo = (px: number, py: number) => sub(Math.atan2(py - y, px - x), th);
      const distTo = (px: number, py: number) => Math.hypot(px - x, py - y);
      let sb = 0, sd = 99;
      for (const sf of world.stairs) if (sf.from === level) { const ex = sf.x - 0.8, ey = sf.y + sf.h / 2, d = distTo(ex, ey); if (d < sd) { sd = d; sb = bearingTo(ex, ey); } }
      sense.stair_bearing = sd < 99 ? sb + n(0.04) : 0; sense.stair_dist = sd < 99 ? sd + n(0.2) : 99;
      sense.lift_bearing = 0; sense.lift_dist = 99; sense.lift_state = 0; sense.pad_bearing = 0; sense.pad_dist = 99;
      if (el) {
        const door = liftDoor(el);
        sense.lift_bearing = bearingTo(door.x, door.y) + n(0.04); sense.lift_dist = distTo(door.x, door.y) + n(0.2);
        sense.lift_state = E.moving ? 2 : doorOpen(level) ? 1 : 0;
        const target = doorOpen(level) ? innerPad(el) : el.pads[level];
        if (target) { sense.pad_bearing = bearingTo(target.x, target.y) + n(0.04); sense.pad_dist = distTo(target.x, target.y) + n(0.2); }
      }
    }
    if (has("machine")) {
      const bt = (px: number, py: number) => sub(Math.atan2(py - y, px - x), th);
      const dt2 = (px: number, py: number) => Math.hypot(px - x, py - y);
      sense.crate_bearing = 0; sense.crate_dist = 99; sense.carrying = crate?.carried ? 1 : 0;
      if (crate && !crate.lost) { sense.crate_bearing = bt(crate.x, crate.y) + n(0.04); sense.crate_dist = dt2(crate.x, crate.y) + n(0.15); }
      sense.button_bearing = 0; sense.button_dist = 99; sense.door_bearing = 0; sense.door_dist = 99; sense.door_open = 0;
      if (gate) {
        sense.button_bearing = bt(gate.button.x, gate.button.y) + n(0.04); sense.button_dist = dt2(gate.button.x, gate.button.y) + n(0.15);
        sense.door_bearing = bt(gate.wx + gate.thick / 2, gate.y) + n(0.04); sense.door_dist = dt2(gate.wx + gate.thick / 2, gate.y) + n(0.2);
        sense.door_open = gateT > 0 ? 1 : 0;
      }
    }
    portBump = bumped === 1;
    bumped = 0;

    // ---- think ----
    const mainLink = bay && scout.s === 1 && Math.hypot(scout.x - x, scout.y - y) <= SCOUT_RANGE;
    let out: TickResult;
    if (board) {
      // The board runs its sketch in real (simulated) time up to the end of this tick; the motors follow its pins.
      if (legs) {
        // Servos are sampled several times a tick so a gait's quick moves are not lost. Without power they go limp.
        let dx = 0, dy = 0, dth = 0, effort = 0;
        for (let k = 1; k <= LEG_SUBSTEPS; k++) {
          board.run(Math.round((t + (k * DT) / LEG_SUBSTEPS) * 1e6));
          const target = [...LEG_WIRING.hip, ...LEG_WIRING.knee].map((p) => { const us = board.servoPulse(p); return us === null || energy <= 0 ? null : pulseToAngle(us); });
          const sstep = legs.step(DT / LEG_SUBSTEPS, target);
          // Turn the body-frame step into the world as it happens, so a turning stride curves.
          dth += sstep.dth; dx += sstep.dx * Math.cos(dth) - sstep.dy * Math.sin(dth); dy += sstep.dx * Math.sin(dth) + sstep.dy * Math.cos(dth);
          effort += sstep.effort / LEG_SUBSTEPS;
          if (sstep.support === "belly") note(t, "belly", "Fewer than two feet are on the ground, so the robot is resting on its belly and cannot push. A walking gait lifts one foot (or one diagonal pair) at a time.");
          if (sstep.support === "tipping") note(t, "tipping", "Only two feet on one side (or one end) are down, so the body tips and the feet slip. Keep three feet down, or a diagonal pair.");
        }
        legV.fwd = dx / 10 / DT; legV.lat = dy / 10 / DT; legV.om = dth / DT; legV.effort = effort;
      } else board.run(Math.round((t + DT) * 1e6));
      if (board.status.crashed && !boardDown) { boardDown = true; events.push({ t, text: `The Arduino crashed: ${board.status.crashed}` }); }
      const m = legs ? { left: legV.effort, right: legV.effort } : board.motors();
      out = { left: m.left, right: m.right, grip: 0, deploy: false, dock: false, outbox: [], cycles: 0, truncated: false };
    } else out = runTick(compiled.body, sense, mem, st.cycles, compiled, mainLink ? chToMain.slice() : new Array<number>(CHANNELS).fill(0));
    cyclesMax = Math.max(cyclesMax, out.cycles);
    if (out.truncated) { truncated++; note(t, "trunc", "Your program ran out of cycles in a tick and was cut off. A faster computer or a shorter program helps."); }

    // ---- scout and comms ----
    if (bay) {
      if (out.deploy && scout.s === 0) {
        scout.s = 1; scout.x = x; scout.y = y; scout.th = th; events.push({ t, text: "Scout deployed." });
      }
      if (out.dock) {
        if (scout.s !== 0 && Math.hypot(scout.x - x, scout.y - y) < SCOUT_DOCK) { scout.s = 0; scout.energy = SCOUT_ENERGY; chToMain.fill(0); chToScout.fill(0); events.push({ t, text: "Scout docked and recharged." }); }
        else if (scout.s !== 0) note(t, "farscout", "dock() was called but the scout is more than 2.5 units away.");
      }
      const link = scout.s === 1 && Math.hypot(scout.x - x, scout.y - y) <= SCOUT_RANGE;
      const scoutInbox = link ? chToScout.slice() : new Array<number>(CHANNELS).fill(0); // what the scout hears is last tick's message, and nothing when out of range
      for (const [ch, v] of out.outbox ?? []) if (link) chToScout[ch] = v;
      if (scout.s === 1) {
        const sb = (px: number, py: number) => sub(Math.atan2(py - scout.y, px - scout.x), scout.th);
        const sd = (px: number, py: number) => Math.hypot(px - scout.x, py - scout.y);
        const near = (list: { x: number; y: number; r: number }[]) => {
          let best: { x: number; y: number; r: number } | null = null, bd = 99;
          for (const c of list) { const d = Math.max(0, sd(c.x, c.y) - c.r); if (d < bd && d <= 12) { bd = d; best = c; } }
          return best ? { b: sb(best.x, best.y) + n(0.05), d: bd + n(0.3) } : { b: 0, d: 99 };
        };
        const pit = near(fl.pits), rock = near(fl.rocks);
        const ss: Record<string, number> = {
          t, battery: (scout.energy / SCOUT_ENERGY) * 100, x: scout.x + n(0.1), y: scout.y + n(0.1), heading: scout.th + n(0.01),
          goal_bearing: sb(objective().x, objective().y) + n(0.06), goal_dist: sd(objective().x, objective().y) + n(0.4),
          pit_bearing: pit.b, pit_dist: pit.d, rock_bearing: rock.b, rock_dist: rock.d,
          home_bearing: sb(x, y) + n(0.04), home_dist: sd(x, y) + n(0.2),
        };
        let sl = 0, sr = 0;
        if (scoutC && scoutC.ok) {
          const so = runTick(scoutC.body, ss, scout.mem, SCOUT_CYCLES, scoutC, scoutInbox);
          sl = so.left; sr = so.right;
          if (link) for (const [ch, v] of so.outbox ?? []) chToMain[ch] = v;
        }
        const thr = (Math.abs(sl) + Math.abs(sr)) / 2;
        scout.energy -= (0.4 + thr * 0.8) * DT;
        if (scout.energy <= 0) { scout.s = 2; events.push({ t, text: "The scout ran out of power." }); }
        else {
          scout.th += ((sl - sr) / 1.4) * DT;
          const v = ((sl + sr) / 2) * SCOUT_SPEED;
          scout.x = Math.max(0.3, Math.min(ARENA.w - 0.3, scout.x + Math.cos(scout.th) * v * DT));
          scout.y = Math.max(0.3, Math.min(ARENA.h - 0.3, scout.y + Math.sin(scout.th) * v * DT));
        }
      }
    }

    // ---- grabber ----
    if (crate && out.grip !== 0) {
      const fx = x + Math.cos(th) * 1.2, fy = y + Math.sin(th) * 1.2;
      if (out.grip > 0 && !crate.carried && !crate.lost) {
        if (!grabber) note(t, "nograb", "grab() was called but there is no grabber fitted.");
        else if (Math.hypot(crate.x - fx, crate.y - fy) < GRAB_REACH) { crate.carried = true; events.push({ t, text: "Picked up the crate." }); }
      } else if (out.grip < 0 && crate.carried) {
        crate.carried = false; crate.x = fx; crate.y = fy;
        events.push({ t, text: "Put the crate down." });
        if (fl.pits.some((p) => Math.hypot(crate.x - p.x, crate.y - p.y) < p.r)) { crate.lost = true; events.push({ t, text: "The crate fell into a pit." }); }
      }
    }

    // ---- power ----
    // Servos draw some current just holding the body up (estimate), and more while they move.
    const throttle = legs ? 0.25 + 0.75 * legV.effort : (Math.abs(out.left) + Math.abs(out.right)) / 2;
    // A walker's battery is sized for its longer run: drain per second is divided by the same factor as the time allowance.
    const drain = (throttle * st.motorDraw + st.sensorDraw + st.cpuDraw) / (legs ? LEGGED_TIME_FACTOR : 1) - (solar ? 0.8 : 0);
    energy = Math.min(st.capacity, energy - drain * DT);
    if (drain > 0) used += drain * DT;
    // A charging station refills the battery while the robot sits on it, nearly still.
    const onPad = level === 0 && world.chargers.some((c) => Math.hypot(c.x - x, c.y - y) < c.r);
    const wasCharging = charging;
    charging = onPad && smoothSpeed < CHARGE_MAX_SPEED && energy < st.capacity;
    if (charging) { const add = Math.min(st.capacity - energy, CHARGE_RATE * DT); energy += add; charged += add; }
    if (charging && !wasCharging) events.push({ t, text: `Charging at a station (battery ${Math.round((energy / st.capacity) * 100)}%).` });
    if (!charging && wasCharging) events.push({ t, text: `Stopped charging at ${Math.round((energy / st.capacity) * 100)}%.` });
    const powered = energy > 0;
    if (repair && powered && hp < st.hp) hp = Math.min(st.hp, hp + 1.5 * DT);

    // ---- move ----
    const terr = terrainAt(x, y, t);
    const wet = terr === 1 && !floatProof;
    const carryK = crate?.carried ? st.mass / (st.mass + CRATE_MASS) : 1;
    const k = 1 - Math.exp(-st.accel * carryK * DT);
    vl += ((powered ? out.left * st.topSpeed * carryK : 0) - vl) * k;
    vr += ((powered ? out.right * st.topSpeed * carryK : 0) - vr) * k;
    const slow = wet ? (bp.drive === "legs" ? 0.75 : 0.5) : 1;
    const climbing = phys.stairs > 0 && inStairs(x, y);
    if (legs) { vl = powered ? legV.fwd + legV.om * 0.7 : 0; vr = powered ? legV.fwd - legV.om * 0.7 : 0; }
    if (riding) { vl = 0; vr = 0; hitCooldown = 1; crashCooldown = 1; }
    const fwd = ((vl + vr) / 2) * slow * (climbing ? phys.stairs : 1);
    th += ((vl - vr) / 1.4) * slow * DT;
    const vx0 = Math.cos(th) * fwd, vy0 = Math.sin(th) * fwd;
    // A legged robot can also step sideways a little (feet are not wheels).
    const lat = legs && powered && !riding ? legV.lat * slow : 0;
    const vx = vx0 - Math.sin(th) * lat;
    let vy = vy0 + Math.cos(th) * lat;
    let push = 0;
    for (const b of fl.belts) {
      if (x > b.x0 && x < b.x0 + b.w && y > b.y0 && y < b.y0 + b.h) {
        const p = beltDir(b, t) * b.speed * phys.belt;
        vy += p; push += Math.abs(p);
        note(t, "belt", "Caught on a moving belt.");
      }
    }
    if (windNow !== 0) {
      // Wind pushes harder on light robots and on drives that sit loose on the ground.
      const p = windNow * Math.min(2.5, 24 / st.mass) * phys.wind;
      vy += p; push += Math.abs(p);
      note(t, "wind", "A gust of wind is shoving the robot sideways.");
    }
    slip = push + (wet ? Math.abs(fwd) * 0.5 : 0);
    if (riding) vy = 0;
    x += (riding ? 0 : vx) * DT; y += vy * DT;
    speed = Math.hypot(vx, vy);
    // A walker's body lurches within each step; impacts and docking go by its speed over about 0.3 s.
    smoothSpeed = legs ? smoothSpeed + (speed - smoothSpeed) * (1 - Math.exp(-DT / 0.3)) : speed;
    topSeen = Math.max(topSeen, speed);
    travelled += speed * DT;
    if (wet) { hp -= (18 * DT) / (legs ? LEGGED_TIME_FACTOR : 1); note(t, "wet", "Wading through flood water: taking damage."); }

    // ---- collisions ----
    hitCooldown = Math.max(0, hitCooldown - DT);
    crashCooldown = Math.max(0, crashCooldown - DT);
    const crashDamage = () => 0.04 * st.mass * Math.max(0, smoothSpeed * smoothSpeed - 2.25);
    x = Math.max(ROBOT_R, Math.min(ARENA.w - ROBOT_R, x));
    y = Math.max(ROBOT_R, Math.min(ARENA.h - ROBOT_R, y));
    for (const c of fl.rocks) {
      if (phys.stepsRocks && c.r <= 2.0) continue; // legs step over small boulders
      const d = Math.hypot(x - c.x, y - c.y), min = c.r + ROBOT_R;
      if (d < min && d > 1e-6) {
        x = c.x + ((x - c.x) / d) * min; y = c.y + ((y - c.y) / d) * min; vl *= 0.5; vr *= 0.5; bumped = 1;
        hurt(crashDamage(), "Crashed into a boulder", "crash");
      }
    }
    for (const r of solidRects(t)) {
      const { d, cx, cy } = nearestOnRect(r, x, y);
      if (d < ROBOT_R) {
        if (d > 1e-6) { x = cx + ((x - cx) / d) * ROBOT_R; y = cy + ((y - cy) / d) * ROBOT_R; } else x = r.x0 - ROBOT_R;
        vl *= 0.5; vr *= 0.5;
        if (r.y1 - r.y0 > 0.5) { bumped = 1; hurt(crashDamage(), "Hit a wall", "crash"); }
      }
    }
    for (const c of fl.crushers) {
      const r = crusherRect(c, t);
      if (r.y1 - r.y0 > 0.5 && nearestOnRect({ x0: r.x0 - 0.25, y0: r.y0 - 0.25, x1: r.x1 + 0.25, y1: r.y1 + 0.25 }, x, y).d < ROBOT_R) hurt(CRUSHER_DAMAGE, "Struck by a crusher");
    }
    for (const d of fl.drones) {
      const p = dronePos(d, t);
      const dd = Math.hypot(x - p.x, y - p.y);
      if (dd < ROBOT_R + DRONE_R) {
        if (dd > 1e-6) { x += ((x - p.x) / dd) * 0.6; y += ((y - p.y) / dd) * 0.6; }
        hurt(shield ? 12 : 25, "Hit by a patrol drone");
      }
    }
    for (const d of fl.rollers) {
      const p = rollerPos(d, t);
      const dd = Math.hypot(x - p.x, y - p.y), min = ROBOT_R + d.r;
      if (dd < min && dd > 1e-6) {
        x = p.x + ((x - p.x) / dd) * min; y = p.y + ((y - p.y) / dd) * min; bumped = 1;
        hurt(ROLLER_DAMAGE, "Struck by a rolling boulder");
      }
    }
    for (const s of fl.sweepers) {
      const tip = sweeperTip(s, t);
      const { d, cx, cy } = distToSegment(x, y, s.px, s.py, tip.x, tip.y);
      if (d < ROBOT_R + 0.3) {
        if (d > 1e-6) { x += ((x - cx) / d) * 0.5; y += ((y - cy) / d) * 0.5; }
        hurt(SWEEPER_DAMAGE, "Struck by a sweeper arm");
      }
    }
    x = Math.max(ROBOT_R, Math.min(ARENA.w - ROBOT_R, x));
    y = Math.max(ROBOT_R, Math.min(ARENA.h - ROBOT_R, y));

    // ---- gate and cargo ----
    if (gate && level === 0) {
      const wasOpen = gateT > 0;
      if (wasOpen) gateT = Math.max(0, gateT - DT);
      if (Math.hypot(x - gate.button.x, y - gate.button.y) < BUTTON_R + ROBOT_R * 0.5) {
        if (gateT <= 0) events.push({ t, text: "Pressed the floor button: the door is opening." });
        gateT = GATE_OPEN_TIME;
      }
      // The door never closes on a robot standing in the doorway.
      if (wasOpen && gateT < 0.5 && Math.abs(y - gate.y) < gate.half + 0.5 && x > gate.wx - 1 && x < gate.wx + gate.thick + 1) gateT = 0.5;
      if (gateT === 0 && gateWasOpen) events.push({ t, text: "The door closed." });
      gateWasOpen = gateT > 0;
    }
    if (crate?.carried) { crate.x = Math.max(CRATE_R, Math.min(ARENA.w - CRATE_R, x + Math.cos(th) * 1.3)); crate.y = Math.max(CRATE_R, Math.min(ARENA.h - CRATE_R, y + Math.sin(th) * 1.3)); }

    // ---- levels: stairs and elevator pads ----
    if (!riding) {
      for (const sf of stairsFor(world, level)) {
        if (phys.stairs <= 0) break;
        if (level === sf.from && x > sf.x + sf.w - 0.35 && y > sf.y && y < sf.y + sf.h) { level++; fl = floorOf(world, level); maxLevel = Math.max(maxLevel, level); events.push({ t, text: `Climbed the stairs to level ${level + 1}.` }); break; }
        if (level === sf.from + 1 && x < sf.x + 0.35 && y > sf.y && y < sf.y + sf.h) { level--; fl = floorOf(world, level); events.push({ t, text: `Went down the stairs to level ${level + 1}.` }); break; }
      }
      if (el && !E.moving) {
        const call = el.pads[level];
        if (call && Math.hypot(x - call.x, y - call.y) < PAD_R) {
          if (elevLevel() !== level) { E.target = level; E.dir = Math.sign(level - E.pos); E.moving = true; E.openT = 0; events.push({ t, text: `Pressed the call button on level ${level + 1}. The elevator is coming.` }); }
          else if (E.openT <= 0) { E.openT = ELEV_OPEN_TIME; events.push({ t, text: "Pressed the call button: the doors reopened." }); }
        }
        const ip = innerPad(el);
        const onRide = Math.hypot(x - ip.x, y - ip.y) < PAD_R;
        if (!onRide) rideArmed = true;
        if (inCab() && onRide && rideArmed) {
          rideArmed = false;
          E.target = (elevLevel() + 1) % el.levels; E.dir = Math.sign(E.target - E.pos); E.moving = true; E.openT = 0; riding = true;
          events.push({ t, text: `Pressed the ride button. Going to level ${E.target + 1}.` });
        }
      }
    }

    frames.push({ x, y, theta: th, lvl: riding ? E.pos : level, ep: E.pos, eo: doorOpen(elevLevel()) ? 1 : 0, battery: Math.max(0, (energy / st.capacity) * 100), integrity: Math.max(0, (hp / st.hp) * 100), l: out.left, r: out.right, ...(legs ? { lg: legs.angle.map((a) => Math.round(a)) } : {}), ...(crate ? { cx: crate.x, cy: crate.y, cc: crate.carried ? 1 : 0 } : {}), ...(gate ? { go: gateT > 0 ? 1 : 0 } : {}), ...(cps.length ? { cp: cpIdx } : {}), ...(bay ? { sx: scout.s === 0 ? x : scout.x, sy: scout.s === 0 ? y : scout.y, ss: scout.s } : {}), ...(world.chargers.length ? { ch: charging ? 1 : 0 } : {})});
    const gd = Math.hypot(x - world.goal.x, y - world.goal.y);
    minGoal = Math.min(minGoal, gd);
    if (cpIdx < cps.length) {
      const od = Math.hypot(x - cps[cpIdx].x, y - cps[cpIdx].y);
      legMin = Math.min(legMin, od);
      if (od < CHECKPOINT_R && level === 0) {
        cpIdx++;
        events.push({ t, text: `Reached checkpoint ${cpIdx} of ${cps.length}.` });
        const nx = objective(); legStart = Math.hypot(x - nx.x, y - nx.y); legMin = legStart;
      }
    }
    if (level === maxLevel) bestXY[maxLevel] = Math.min(bestXY[maxLevel] ?? Infinity, gd);

    const overPit = fl.pits.some((p) => Math.hypot(x - p.x, y - p.y) < p.r * 0.9);
    if (overPit && !(phys.hoversPits && speed >= 1.2 && powered)) { cause = "pit"; events.push({ t, text: "Fell into a pit." }); break; }
    if (hp <= 0) { cause = "destroyed"; events.push({ t, text: "Robot destroyed." }); break; }
    if (crate?.lost) { cause = "cargo"; events.push({ t, text: "The cargo was lost." }); break; }
    const delivered = !crate || Math.hypot(crate.x - world.goal.x, crate.y - world.goal.y) < GOAL_R + 0.8;
    const staged = cpIdx >= cps.length;
    if (gd < GOAL_R && level === world.goalLevel && !staged) note(t, "nocp", "Reached the goal zone before visiting every checkpoint.");
    if (gd < GOAL_R && level === world.goalLevel && !delivered) note(t, "nocargo", "Reached the goal zone without the cargo.");
    if (gd < GOAL_R && level === world.goalLevel && delivered && staged) { cause = "goal"; events.push({ t, text: "Reached the goal!" }); break; }
    if (!powered && speed < 0.05 && !onPad) { cause = "battery"; events.push({ t, text: "Out of battery and stopped." }); break; }
    if (tick === maxTicks - 1) events.push({ t, text: "Time ran out." });
  }

  const ok = cause === "goal";
  const xyProg = Math.max(0, Math.min(1, 1 - (bestXY[maxLevel] ?? minGoal) / startGoal));
  const legProg = Math.max(0, Math.min(1, 1 - legMin / Math.max(0.01, legStart)));
  const progress = cps.length ? Math.min(1, (cpIdx + legProg) / (cps.length + 1)) : world.levels > 1 ? Math.min(1, (maxLevel + xyProg) / world.levels) : Math.max(0, Math.min(1, 1 - minGoal / startGoal));
  const time = frames.length * DT;
  const budgetLeft = Math.max(0, opt.budget.cost - st.cost);
  const last = frames[frames.length - 1];
  const score = ok
    ? Math.round(500 + 300 * (1 - time / limit) + 2 * last.integrity + last.battery + 1.5 * budgetLeft)
    : Math.round(400 * progress);
  const summary = ok ? `Reached the goal in ${time.toFixed(1)}s.` : ({
    pit: "Fell into a pit.", cargo: "Lost the cargo.", battery: "Ran out of battery.", destroyed: "Destroyed by damage.", timeout: "Ran out of time.", goal: "",
  } as Record<Cause, string>)[cause];
  return {
    ok: true,
    result: {
      ok, cause, summary, seed: opt.seed, time, limit, score, progress, world, frames, events,
      stats: { cyclesMax, truncatedTicks: truncated, energyUsed: used, integrityLeft: last.integrity, batteryLeft: last.battery, topSpeedSeen: topSeen, hits, charged },
      ...(board ? { board: { serial: board.serial, crashed: board.status.crashed, ramPeak: board.status.ramPeak, notes: board.status.notes, approxTicks: board.status.approxTicks } } : {}),
    },
  };
}

export interface StressSummary { runs: number; wins: number; avgScore: number; causes: Record<string, number> }
export function stressTest(bp: Blueprint, opt: RunOptions, runs = 10): StressSummary | { errors: string[] } {
  const causes: Record<string, number> = {};
  let wins = 0, total = 0;
  for (let i = 0; i < runs; i++) {
    const out = runChallenge(bp, { ...opt, seed: opt.seed + i * 104729 });
    if (!out.ok) return { errors: out.errors };
    const r = out.result;
    if (r.ok) wins++;
    total += r.score;
    causes[r.cause] = (causes[r.cause] ?? 0) + 1;
  }
  return { runs, wins, avgScore: Math.round(total / runs), causes };
}
