/** Deterministic simulation. Same blueprint + same seed = exactly the same run, every time. */
import { makeRng } from "./rng";
import { compile, runTick, type ScriptError } from "./script";
import { DRIVE_PHYS, SENSORS as ALL_SENSORS, senseNamesFor, statsOf, type Blueprint } from "./parts";
import {
  ARENA, CRUSHER_DAMAGE, DRONE_R, GOAL_R, ROBOT_R, ROLLER_DAMAGE, SWEEPER_DAMAGE, beltDir, crusherRect, dronePos,
  floodWet, generate, rollerPos, shutterRects, sweeperTip, windPush,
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
  stats: { cyclesMax: number; truncatedTicks: number; energyUsed: number; integrityLeft: number; batteryLeft: number; topSpeedSeen: number; hits: number };
}
export type RunOutcome = { ok: true; result: RunResult } | { ok: false; errors: string[] };

export interface RunOptions {
  seed: number;
  limit: number;
  gen: GenConfig;
  budget: { cost: number; mass: number };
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
  if (st.cost > opt.budget.cost) errors.push(`Over the cost budget: ${st.cost} of ${opt.budget.cost}.`);
  if (st.mass > opt.budget.mass) errors.push(`Over the mass limit: ${st.mass} of ${opt.budget.mass}.`);
  const allSense = ["t", "battery", "integrity", ...ALL_SENSORS.flatMap((s) => s.reads)];
  const compiled = compile(bp.program, senseNamesFor(bp), allSense);
  if (!compiled.ok) errors.push(...compiled.errors.map((e: ScriptError) => `Line ${e.line}: ${e.message}`));
  if (errors.length || !compiled.ok) return { ok: false, errors };

  const world = generate(opt.seed, opt.gen);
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

  const hurt = (amount: number, text: string, kind: "hit" | "crash" = "hit") => {
    if (kind === "hit") { if (hitCooldown > 0) return; hitCooldown = 1; } else { if (crashCooldown > 0) return; crashCooldown = 0.4; }
    const dmg = Math.round(amount * hitMul);
    if (dmg <= 0) return;
    hp -= dmg; hits++; bumped = 1;
    events.push({ t, text: `${text} (${dmg} damage).` });
  };

  const windAt = (px: number, time: number) => {
    let w = 0;
    for (const wd of world.winds) if (px > wd.x0 && px < wd.x0 + wd.w) w += windPush(wd, time);
    return w;
  };
  const terrainAt = (px: number, py: number, time: number): number => {
    for (const p of world.pits) if (Math.hypot(px - p.x, py - p.y) < p.r) return 2;
    for (const f of world.floods) if (px > f.x0 && px < f.x0 + f.w && floodWet(f, time)) return 1;
    for (const b of world.belts) if (px > b.x0 && px < b.x0 + b.w && py > b.y0 && py < b.y0 + b.h) return 3;
    return 0;
  };
  const solidRects = (time: number): Rect[] => [
    ...world.shutters.flatMap((s) => shutterRects(s, time)),
    ...world.crushers.map((c) => crusherRect(c, time)),
  ];
  const ray = (ang: number, max = 12): number => {
    const dx = Math.cos(ang), dy = Math.sin(ang);
    const rects = solidRects(t);
    const rolls = world.rollers.map((d) => ({ d, p: rollerPos(d, t) }));
    for (let s = 0.4; s <= max; s += 0.25) {
      const px = x + dx * s, py = y + dy * s;
      if (px < 0 || py < 0 || px > ARENA.w || py > ARENA.h) return s;
      if (world.rocks.some((c) => Math.hypot(px - c.x, py - c.y) < c.r)) return s;
      if (rects.some((r) => px > r.x0 && px < r.x1 && py > r.y0 && py < r.y1)) return s;
      if (world.drones.some((d) => { const p = dronePos(d, t); return Math.hypot(px - p.x, py - p.y) < DRONE_R; })) return s;
      if (rolls.some((q) => Math.hypot(px - q.p.x, py - q.p.y) < q.d.r)) return s;
    }
    return max;
  };
  const n = (sd: number) => (noise.next() - 0.5) * 2 * sd;

  const maxTicks = Math.round(opt.limit / DT);
  for (let tick = 0; tick < maxTicks; tick++) {
    t = tick * DT;
    windNow = windAt(x, t);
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
      const movers = [
        ...world.drones.map((d) => dronePos(d, t)),
        ...world.rollers.map((d) => rollerPos(d, t)),
        ...world.sweepers.map((s) => sweeperTip(s, t)),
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
    bumped = 0;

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
    if (repair && powered && hp < st.hp) hp = Math.min(st.hp, hp + 1.5 * DT);

    // ---- move ----
    const terr = terrainAt(x, y, t);
    const wet = terr === 1 && !floatProof;
    const k = 1 - Math.exp(-st.accel * DT);
    vl += ((powered ? out.left * st.topSpeed : 0) - vl) * k;
    vr += ((powered ? out.right * st.topSpeed : 0) - vr) * k;
    const slow = wet ? (bp.drive === "legs" ? 0.75 : 0.5) : 1;
    const fwd = ((vl + vr) / 2) * slow;
    th += ((vl - vr) / 1.4) * slow * DT;
    const vx0 = Math.cos(th) * fwd, vy0 = Math.sin(th) * fwd;
    const vx = vx0;
    let vy = vy0;
    let push = 0;
    for (const b of world.belts) {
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
    x += vx * DT; y += vy * DT;
    speed = Math.hypot(vx, vy);
    topSeen = Math.max(topSeen, speed);
    travelled += speed * DT;
    if (wet) { hp -= 18 * DT; note(t, "wet", "Wading through flood water: taking damage."); }

    // ---- collisions ----
    hitCooldown = Math.max(0, hitCooldown - DT);
    crashCooldown = Math.max(0, crashCooldown - DT);
    const crashDamage = () => 0.04 * st.mass * Math.max(0, speed * speed - 2.25);
    x = Math.max(ROBOT_R, Math.min(ARENA.w - ROBOT_R, x));
    y = Math.max(ROBOT_R, Math.min(ARENA.h - ROBOT_R, y));
    for (const c of world.rocks) {
      if (phys.stepsRocks && c.r <= 1.3) continue; // legs step over small boulders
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
    for (const c of world.crushers) {
      const r = crusherRect(c, t);
      if (r.y1 - r.y0 > 0.5 && nearestOnRect({ x0: r.x0 - 0.25, y0: r.y0 - 0.25, x1: r.x1 + 0.25, y1: r.y1 + 0.25 }, x, y).d < ROBOT_R) hurt(CRUSHER_DAMAGE, "Struck by a crusher");
    }
    for (const d of world.drones) {
      const p = dronePos(d, t);
      const dd = Math.hypot(x - p.x, y - p.y);
      if (dd < ROBOT_R + DRONE_R) {
        if (dd > 1e-6) { x += ((x - p.x) / dd) * 0.6; y += ((y - p.y) / dd) * 0.6; }
        hurt(shield ? 12 : 25, "Hit by a patrol drone");
      }
    }
    for (const d of world.rollers) {
      const p = rollerPos(d, t);
      const dd = Math.hypot(x - p.x, y - p.y), min = ROBOT_R + d.r;
      if (dd < min && dd > 1e-6) {
        x = p.x + ((x - p.x) / dd) * min; y = p.y + ((y - p.y) / dd) * min; bumped = 1;
        hurt(ROLLER_DAMAGE, "Struck by a rolling boulder");
      }
    }
    for (const s of world.sweepers) {
      const tip = sweeperTip(s, t);
      const { d, cx, cy } = distToSegment(x, y, s.px, s.py, tip.x, tip.y);
      if (d < ROBOT_R + 0.3) {
        if (d > 1e-6) { x += ((x - cx) / d) * 0.5; y += ((y - cy) / d) * 0.5; }
        hurt(SWEEPER_DAMAGE, "Struck by a sweeper arm");
      }
    }
    x = Math.max(ROBOT_R, Math.min(ARENA.w - ROBOT_R, x));
    y = Math.max(ROBOT_R, Math.min(ARENA.h - ROBOT_R, y));

    frames.push({ x, y, theta: th, battery: Math.max(0, (energy / st.capacity) * 100), integrity: Math.max(0, (hp / st.hp) * 100), l: out.left, r: out.right });
    const gd = Math.hypot(x - world.goal.x, y - world.goal.y);
    minGoal = Math.min(minGoal, gd);

    const overPit = world.pits.some((p) => Math.hypot(x - p.x, y - p.y) < p.r * 0.9);
    if (overPit && !(phys.hoversPits && speed >= 1.2 && powered)) { cause = "pit"; events.push({ t, text: "Fell into a pit." }); break; }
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
      stats: { cyclesMax, truncatedTicks: truncated, energyUsed: used, integrityLeft: last.integrity, batteryLeft: last.battery, topSpeedSeen: topSeen, hits },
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
