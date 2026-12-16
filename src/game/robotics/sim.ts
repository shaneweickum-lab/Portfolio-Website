/** Deterministic simulation. Same blueprint + same seed = exactly the same run, every time. */
import { makeRng } from "./rng";
import { compile, runTick, type ScriptError } from "./script";
import { SENSORS as ALL_SENSORS, senseNamesFor, statsOf, type Blueprint } from "./parts";
import {
  ARENA, DRONE_R, GOAL_R, ROBOT_R, beltDir, dronePos, floodWet, generate, shutterRects,
  type GenConfig, type World,
} from "./world";

export const DT = 0.05;

export interface Frame { x: number; y: number; theta: number; battery: number; integrity: number; l: number; r: number }
export interface RunEvent { t: number; text: string }
export type Cause = "goal" | "pit" | "battery" | "destroyed" | "timeout";

export interface RunResult {
  ok: boolean;
  cause: Cause;
  summary: string;
  seed: number;
  time: number;
  score: number;
  progress: number;
  world: World;
  frames: Frame[];
  events: RunEvent[];
  stats: { cyclesMax: number; truncatedTicks: number; energyUsed: number; integrityLeft: number; batteryLeft: number };
}
export type RunOutcome = { ok: true; result: RunResult } | { ok: false; errors: string[] };

export interface RunOptions {
  seed: number;
  limit: number;
  gen: GenConfig;
  budget: { cost: number; mass: number };
}

const sub = (a: number, b: number) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

export function runChallenge(bp: Blueprint, opt: RunOptions): RunOutcome {
  const st = statsOf(bp);
  const errors: string[] = [];
  if (st.cost > opt.budget.cost) errors.push(`Over the cost budget: ${st.cost} of ${opt.budget.cost}.`);
  if (st.mass > opt.budget.mass) errors.push(`Over the mass limit: ${st.mass} of ${opt.budget.mass}.`);
  const allSense = ["t", "battery", "integrity", ...ALL_SENSORS.flatMap((s) => s.reads)];
  const compiled = compile(bp.program, senseNamesFor(bp), allSense);
  if (!compiled.ok) errors.push(...compiled.errors.map((e: ScriptError) => `Line ${e.line}: ${e.message}`));
  if (errors.length || !compiled.ok) return { ok: false, errors };

  const world = generate(opt.seed, opt.gen);
  const noise = makeRng(opt.seed ^ 0x9e3779b9);
  const has = (id: string) => bp.sensors.includes(id);
  const float = bp.extras.includes("float");
  const shield = bp.extras.includes("shield");
  const solar = bp.extras.includes("solar");
  const tracks = bp.drive === "tracks";

  let x = world.start.x, y = world.start.y, th = world.start.theta;
  let vl = 0, vr = 0;
  let energy = st.capacity;
  let hp = st.hp;
  let travelled = 0;
  let speed = 0;
  let hitCooldown = 0;
  let minGoal = Math.hypot(x - world.goal.x, y - world.goal.y);
  const startGoal = minGoal;
  const mem: Record<string, number> = {};
  const frames: Frame[] = [];
  const events: RunEvent[] = [];
  const logOnce = new Set<string>();
  const note = (t: number, key: string, text: string) => { if (!logOnce.has(key)) { logOnce.add(key); events.push({ t, text }); } };
  let cyclesMax = 0, truncated = 0, used = 0;
  let cause: Cause = "timeout";
  let t = 0;

  const terrainAt = (px: number, py: number, time: number): number => {
    for (const p of world.pits) if (Math.hypot(px - p.x, py - p.y) < p.r) return 2;
    for (const f of world.floods) if (px > f.x0 && px < f.x0 + f.w && floodWet(f, time)) return 1;
    for (const b of world.belts) if (px > b.x0 && px < b.x0 + b.w && py > b.y0 && py < b.y0 + b.h) return 3;
    return 0;
  };
  const dist = (r: { x0: number; y0: number; x1: number; y1: number }, px: number, py: number) => {
    const cx = Math.max(r.x0, Math.min(px, r.x1)), cy = Math.max(r.y0, Math.min(py, r.y1));
    return { d: Math.hypot(px - cx, py - cy), cx, cy };
  };
  const ray = (ang: number): number => {
    const dx = Math.cos(ang), dy = Math.sin(ang);
    for (let s = 0.4; s <= 12; s += 0.2) {
      const px = x + dx * s, py = y + dy * s;
      if (px < 0 || py < 0 || px > ARENA.w || py > ARENA.h) return s;
      if (world.rocks.some((c) => Math.hypot(px - c.x, py - c.y) < c.r)) return s;
      if (world.shutters.some((sh) => shutterRects(sh, t).some((r) => px > r.x0 && px < r.x1 && py > r.y0 && py < r.y1))) return s;
      if (world.drones.some((d) => { const p = dronePos(d, t); return Math.hypot(px - p.x, py - p.y) < DRONE_R; })) return s;
    }
    return 12;
  };
  const n = (sd: number) => (noise.next() - 0.5) * 2 * sd;

  const maxTicks = Math.round(opt.limit / DT);
  for (let tick = 0; tick < maxTicks; tick++) {
    t = tick * DT;
    // ---- sense ----
    const sense: Record<string, number> = { t, battery: (energy / st.capacity) * 100, integrity: (hp / st.hp) * 100 };
    if (has("ranger_front")) sense.front = Math.max(0, ray(th) + n(0.25));
    if (has("ranger_sides")) { sense.left = Math.max(0, ray(th - 0.7) + n(0.25)); sense.right = Math.max(0, ray(th + 0.7) + n(0.25)); }
    if (has("ground")) {
      sense.under = terrainAt(x, y, t);
      sense.ahead = terrainAt(x + Math.cos(th) * 2.5, y + Math.sin(th) * 2.5, t);
    }
    if (has("beacon")) {
      const gd = Math.hypot(world.goal.x - x, world.goal.y - y);
      sense.goal_bearing = sub(Math.atan2(world.goal.y - y, world.goal.x - x), th) + n(0.06);
      sense.goal_dist = gd + n(0.4);
    }
    if (has("gyro")) sense.heading = Math.atan2(Math.sin(th), Math.cos(th)) + n(0.01);
    if (has("odometer")) { sense.speed = speed; sense.distance = travelled; }
    if (has("radar")) {
      let best = 99, bearing = 0;
      for (const d of world.drones) {
        const p = dronePos(d, t), dd = Math.hypot(p.x - x, p.y - y);
        if (dd < best && dd <= 14) { best = dd; bearing = sub(Math.atan2(p.y - y, p.x - x), th); }
      }
      sense.drone_dist = best; sense.drone_bearing = bearing;
    }

    // ---- think ----
    const out = runTick(compiled.body, sense, mem, st.cycles);
    cyclesMax = Math.max(cyclesMax, out.cycles);
    if (out.truncated) { truncated++; note(t, "trunc", "Your program ran out of cycles in a tick and was cut off. A faster computer or a shorter program helps."); }

    // ---- power ----
    const throttle = (Math.abs(out.left) + Math.abs(out.right)) / 2;
    const drain = throttle * st.motorDraw + st.sensorDraw + st.cpuDraw - (solar ? 0.8 : 0);
    energy = Math.min(st.capacity, energy - drain * DT);
    if (drain > 0) used += drain * DT;
    const powered = energy > 0;

    // ---- move ----
    const terr = terrainAt(x, y, t);
    const wet = terr === 1 && !float;
    const k = 1 - Math.exp(-st.accel * DT);
    const topL = powered ? out.left * st.topSpeed : 0;
    const topR = powered ? out.right * st.topSpeed : 0;
    vl += (topL - vl) * k;
    vr += (topR - vr) * k;
    const slow = wet ? 0.5 : 1;
    const fwd = ((vl + vr) / 2) * slow;
    const turn = ((vl - vr) / 1.4) * slow;
    th += turn * DT;
    const vx = Math.cos(th) * fwd; let vy = Math.sin(th) * fwd;
    for (const b of world.belts) {
      if (x > b.x0 && x < b.x0 + b.w && y > b.y0 && y < b.y0 + b.h) {
        vy += beltDir(b, t) * b.speed * (tracks ? 0.4 : 1);
        note(t, "belt", "Caught on a moving belt.");
      }
    }
    x += vx * DT; y += vy * DT;
    speed = Math.hypot(vx, vy);
    travelled += speed * DT;
    if (wet) { hp -= 18 * DT; note(t, "wet", "Wading through flood water: taking damage."); }

    // ---- collisions ----
    x = Math.max(ROBOT_R, Math.min(ARENA.w - ROBOT_R, x));
    y = Math.max(ROBOT_R, Math.min(ARENA.h - ROBOT_R, y));
    for (const c of world.rocks) {
      const d = Math.hypot(x - c.x, y - c.y), min = c.r + ROBOT_R;
      if (d < min && d > 1e-6) { x = c.x + ((x - c.x) / d) * min; y = c.y + ((y - c.y) / d) * min; vl *= 0.5; vr *= 0.5; }
    }
    for (const s of world.shutters) {
      for (const r of shutterRects(s, t)) {
        const { d, cx, cy } = dist(r, x, y);
        if (d < ROBOT_R) {
          if (d > 1e-6) { x = cx + ((x - cx) / d) * ROBOT_R; y = cy + ((y - cy) / d) * ROBOT_R; }
          else x = r.x0 - ROBOT_R;
          vl *= 0.5; vr *= 0.5;
          if (r.y1 - r.y0 > 0.5) note(t, "shut", "Bumped a closing shutter.");
        }
      }
    }
    hitCooldown = Math.max(0, hitCooldown - DT);
    for (const d of world.drones) {
      const p = dronePos(d, t);
      const dd = Math.hypot(x - p.x, y - p.y);
      if (dd < ROBOT_R + DRONE_R) {
        if (dd > 1e-6) { x += ((x - p.x) / dd) * 0.6; y += ((y - p.y) / dd) * 0.6; }
        if (hitCooldown === 0) {
          hp -= shield ? 12 : 25; hitCooldown = 1;
          events.push({ t, text: `Hit by a patrol drone (${shield ? 12 : 25} damage).` });
        }
      }
    }

    frames.push({ x, y, theta: th, battery: Math.max(0, (energy / st.capacity) * 100), integrity: Math.max(0, (hp / st.hp) * 100), l: out.left, r: out.right });
    const gd = Math.hypot(x - world.goal.x, y - world.goal.y);
    minGoal = Math.min(minGoal, gd);

    if (world.pits.some((p) => Math.hypot(x - p.x, y - p.y) < p.r * 0.9)) { cause = "pit"; events.push({ t, text: "Fell into a pit." }); break; }
    if (hp <= 0) { cause = "destroyed"; events.push({ t, text: "Robot destroyed." }); break; }
    if (gd < GOAL_R) { cause = "goal"; events.push({ t, text: "Reached the goal!" }); break; }
    if (!powered && speed < 0.05) { cause = "battery"; events.push({ t, text: "Out of battery and stopped." }); break; }
    if (tick === maxTicks - 1) events.push({ t, text: "Time ran out." });
  }

  const ok = cause === "goal";
  const progress = Math.max(0, Math.min(1, 1 - minGoal / startGoal));
  const time = frames.length * DT;
  const budgetLeft = Math.max(0, opt.budget.cost - st.cost);
  const last = frames[frames.length - 1];
  const score = ok
    ? Math.round(500 + 300 * (1 - time / opt.limit) + 2 * last.integrity + last.battery + 1.5 * budgetLeft)
    : Math.round(400 * progress);
  const summary = ok ? `Reached the goal in ${time.toFixed(1)}s.` : ({
    pit: "Fell into a pit.", battery: "Ran out of battery.", destroyed: "Destroyed by damage.", timeout: "Ran out of time.", goal: "",
  } as Record<Cause, string>)[cause];
  return {
    ok: true,
    result: {
      ok, cause, summary, seed: opt.seed, time, score, progress, world, frames, events,
      stats: { cyclesMax, truncatedTicks: truncated, energyUsed: used, integrityLeft: last.integrity, batteryLeft: last.battery },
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
