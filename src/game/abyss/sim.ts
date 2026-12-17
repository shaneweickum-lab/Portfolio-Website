/**
 * Into the Abyss simulation. A submersible in a 2D side view, run at 10 steps a second with the same RoboScript interpreter
 * as the Proving Ground, using `thrust(forward, up)`, `ballast(level)` and `drop()` instead of `drive`.
 *
 * The physics, and what it leaves out:
 * - Weight against buoyancy (Archimedes) with the hull's displaced volume; the ballast tank floods to sink and is pumped out
 *   to rise. Pumping water out against the sea costs (pressure difference x volume) of energy at 50% pump efficiency, so
 *   blowing ballast deep down is expensive, which is why real deep submersibles drop weights instead.
 * - Quadratic drag relative to the moving water, with an added-mass term (half the displaced water, as for a sphere).
 * - Hydrostatic pressure; above the hull's rating it implodes.
 * - Thrusters draw their rated power per axis in proportion to the command; sensors and electronics draw a small constant.
 * - Left out: water compressibility, temperature and salinity changes with depth, pitch and roll, cable drag on the tether,
 *   turbulence, and sound travel time for sonar. Water density is constant (1025 kg/m^3).
 */
import { ATM, G0, RHO_SEAWATER as RHO } from "@/engine/core/units";
import { pressureAtDepth } from "@/engine/physics/fluid";
import type { Outcome, RunSummary } from "@/engine/pack";
import { compile, runTick, type ScriptError } from "@/game/robotics/script";
import { subStats, SUB_SENSORS, type SubDesign } from "./parts";
import { currentAt, generateAbyss, seabedAt, type AbyssSpec, type AbyssWorld } from "./world";

export const DT = 0.1;
export const SUB_R = 0.7;
export const CYCLES = 200;
export const PUMP_RATE = 0.004; // m^3/s
export const PUMP_BASE_W = 60;
export const IMPACT_SAFE = 1.5; // m/s
export const REACH = 4; // m
export const ACTUATORS = { thrust: 2, ballast: 1, drop: 0 };

export type AbyssCause = "goal" | "implosion" | "destroyed" | "timeout";
export interface AbyssFrame { t: number; x: number; z: number; fill: number; hp: number; bat: number; th: number; tv: number }
export interface AbyssEvent { t: number; kind: string; text: string }
export interface AbyssResult extends RunSummary {
  cause: AbyssCause;
  time: number;
  world: AbyssWorld;
  frames: AbyssFrame[];
  events: AbyssEvent[];
  stats: { maxDepth: number; maxPressureAtm: number; energyUsedWh: number; pumpWh: number; hits: number; reached: boolean };
}

export interface AbyssRunOptions { seed: number; limit: number; spec: AbyssSpec; budget: { cost: number; mass?: number } }

export const FREE_SENSE = ["t", "battery", "integrity", "ballast"];
export const ALL_SENSE = [...FREE_SENSE, ...SUB_SENSORS.flatMap((s) => s.reads)];

export function runDive(d: SubDesign, opt: AbyssRunOptions): Outcome<AbyssResult> {
  const st = subStats(d);
  if (!st) return { ok: false, errors: ["The design names a part that does not exist."] };
  const errors: string[] = [];
  if (st.cost > opt.budget.cost) errors.push(`Over the cost budget: ${st.cost} of ${opt.budget.cost}.`);
  if (opt.budget.mass !== undefined && st.mass > opt.budget.mass) errors.push(`Over the mass limit: ${st.mass} of ${opt.budget.mass} kg.`);
  for (const need of opt.spec.requires ?? []) if (!d.extras.includes(need)) errors.push(`This dive needs a ${need.replace(/_/g, " ")} fitted.`);
  const allowed = [...FREE_SENSE, ...st.sensors.flatMap((s) => s.reads)];
  const prog = compile(d.program, allowed, ALL_SENSE, { actuators: ACTUATORS, memLimit: 24 });
  if (!prog.ok) errors.push(...prog.errors.map((e: ScriptError) => `Line ${e.line}: ${e.message}`));
  if (errors.length || !prog.ok) return { ok: false, errors };

  const w = generateAbyss(opt.seed, opt.spec);
  const has = (s: string) => d.sensors.includes(s);
  const tether = d.extras.includes("tether");
  const tetherLen = opt.spec.tetherLength ?? 400;
  const cap = st.tank.capacity;
  const ratingPa = st.hull.ratingAtm * ATM;
  const capJ = st.battery.wh * 3600;
  let dropMass = d.extras.includes("drop_weight") ? 25 : 0;
  let x = w.start.x, z = w.start.z, vx = 0, vz = 0, fill = 0, facing = 1, bat = capJ, hp = st.hull.hp, reached = false;
  let used = 0, pumpJ = 0, hits = 0, maxZ = z, maxP = 0;
  let th = 0, tv = 0, want = 0;
  const mem: Record<string, number> = {};
  const frames: AbyssFrame[] = [], events: AbyssEvent[] = [];
  const steps = Math.ceil(opt.limit / DT);
  const every = Math.max(1, Math.ceil(steps / 2500));
  const note = (t: number, kind: string, text: string) => { if (events.length < 200 && !events.some((e) => e.kind === kind && t - e.t < 5)) events.push({ t, kind, text }); };
  let cause: AbyssCause = "timeout";
  let t = 0;

  const frontDistance = () => {
    for (let s = 0.5; s <= 60; s += 0.5) {
      const px = x + facing * s;
      if (px < 0 || px > w.width) return s;
      if (seabedAt(w, px) <= z) return s;
      if (w.outcrops.some((o) => Math.hypot(o.x - px, o.z - z) < o.r)) return s;
    }
    return 60;
  };

  for (let i = 0; i < steps; i++) {
    t = i * DT;
    const floor = seabedAt(w, x);
    const cur = currentAt(w, z, t);
    const sense: Record<string, number> = { t, battery: tether ? 100 : (100 * bat) / capJ, integrity: hp, ballast: fill };
    if (has("depth")) { sense.depth = z; sense.pressure = pressureAtDepth(z) / ATM; sense.vspeed = -vz; }
    if (has("altimeter")) sense.altitude = Math.min(80, floor - z);
    if (has("sonar")) sense.front = frontDistance();
    if (has("pinger")) { sense.target_dx = w.target.x - x; sense.target_dy = w.target.z - z; sense.target_dist = Math.hypot(sense.target_dx, sense.target_dy); }
    if (has("current")) sense.current = cur;
    const out = runTick(prog.body, sense, mem, CYCLES, prog);
    const a = out.act ?? {};
    const powered = tether || bat > 0;
    if (a.thrust) { th = a.thrust[0]; tv = a.thrust[1]; }
    if (a.ballast) want = Math.max(0, a.ballast[0]);
    if (a.drop && dropMass > 0) { dropMass = 0; note(t, "drop", "Drop weight released."); }
    if (!powered) { th = 0; tv = 0; }
    if (th !== 0) facing = Math.sign(th);

    // Ballast: flooding is free (the sea pushes water in); pumping out works against the outside pressure.
    if (want > fill) fill = Math.min(want, fill + (PUMP_RATE * DT) / cap);
    else if (want < fill && powered) {
      const dV = Math.min((fill - want) * cap, PUMP_RATE * DT);
      const joules = ((pressureAtDepth(z) - ATM) * dV) / 0.5 + PUMP_BASE_W * DT;
      if (tether || bat >= joules) { fill -= dV / cap; if (!tether) { bat -= joules; used += joules; } pumpJ += joules; }
    }
    // Power for thrusters and electronics.
    if (!tether) {
      const e = (st.thruster.power * (Math.abs(th) + Math.abs(tv)) + st.hotelPower) * DT;
      bat = Math.max(0, bat - e); used += e;
      if (bat === 0) note(t, "battery", "Battery flat. Thrusters and pump stopped.");
    }

    // Forces (z is down).
    const mass = st.mass - (d.extras.includes("drop_weight") ? 25 : 0) + dropMass + fill * cap * RHO;
    const inertia = mass + 0.5 * RHO * st.volume;
    const rx = vx - cur, rz = vz, rs = Math.hypot(rx, rz);
    const k = 0.5 * RHO * st.hull.cd * st.hull.area * rs;
    const fx = th * st.thruster.thrust - k * rx;
    const fz = mass * G0 - RHO * G0 * st.volume - tv * st.thruster.thrust - k * rz;
    vx += (fx / inertia) * DT; vz += (fz / inertia) * DT;
    x += vx * DT; z += vz * DT;

    // The surface, the course ends and the seabed.
    if (z < 0) { z = 0; if (vz < 0) vz = 0; }
    if (x < 0) { x = 0; vx = Math.max(0, vx); }
    if (x > w.width) { x = w.width; vx = Math.min(0, vx); }
    const fl = seabedAt(w, x);
    if (z > fl - SUB_R) {
      if (vz > IMPACT_SAFE) { hp -= (vz - IMPACT_SAFE) * 40; hits++; note(t, "impact", `Hit the seabed at ${vz.toFixed(1)} m/s.`); }
      z = fl - SUB_R; vz = Math.min(0, vz); vx *= 1 - 0.5 * DT; // sliding on silt
    }
    for (const o of w.outcrops) {
      const dx = x - o.x, dz = z - o.z, dist = Math.hypot(dx, dz);
      if (dist < o.r + SUB_R && dist > 0) {
        const nx = dx / dist, nz = dz / dist, into = -(vx * nx + vz * nz);
        if (into > IMPACT_SAFE) { hp -= (into - IMPACT_SAFE) * 40; hits++; note(t, "impact", `Hit a rock at ${into.toFixed(1)} m/s.`); }
        if (into > 0) { vx += into * nx; vz += into * nz; }
        x = o.x + nx * (o.r + SUB_R); z = o.z + nz * (o.r + SUB_R);
      }
    }
    if (tether) {
      const dx = x - w.ship.x, dz = z - w.ship.z, dist = Math.hypot(dx, dz);
      if (dist > tetherLen) {
        const nx = dx / dist, nz = dz / dist, out2 = vx * nx + vz * nz;
        x = w.ship.x + nx * tetherLen; z = w.ship.z + nz * tetherLen;
        if (out2 > 0) { vx -= out2 * nx; vz -= out2 * nz; }
        note(t, "tether", "The tether is at full length.");
      }
    }
    maxZ = Math.max(maxZ, z);
    const p = pressureAtDepth(z);
    maxP = Math.max(maxP, p);
    if (i % every === 0) frames.push({ t, x, z, fill, hp, bat: tether ? 1 : bat / capJ, th, tv });
    if (p > ratingPa) { cause = "implosion"; note(t, "implosion", `The hull imploded at ${z.toFixed(0)} m (${(p / ATM).toFixed(0)} atm; rated ${st.hull.ratingAtm} atm).`); break; }
    if (hp <= 0) { cause = "destroyed"; note(t, "destroyed", "The hull was breached by impacts."); break; }
    if (!reached && Math.hypot(x - w.target.x, z - w.target.z) < REACH) { reached = true; note(t, "target", "Reached the target."); if (!opt.spec.returnToSurface) { cause = "goal"; break; } }
    if (reached && opt.spec.returnToSurface && z < 2) { cause = "goal"; note(t, "surface", "Back at the surface."); break; }
  }
  frames.push({ t, x, z, fill, hp, bat: tether ? 1 : bat / capJ, th, tv });
  const ok = cause === "goal";
  const SUM: Record<AbyssCause, string> = {
    goal: opt.spec.returnToSurface ? `Reached the target and surfaced in ${t.toFixed(0)} s.` : `Reached the target in ${t.toFixed(0)} s.`,
    implosion: `Imploded at ${maxZ.toFixed(0)} m.`,
    destroyed: "Breached by impacts.",
    timeout: reached ? "Reached the target but did not surface in time." : `Out of time. Deepest point ${maxZ.toFixed(0)} m.`,
  };
  const progress = reached ? 1 : Math.max(0, 1 - Math.hypot(x - w.target.x, z - w.target.z) / Math.hypot(w.target.x - w.start.x, w.target.z - w.start.z));
  const score = Math.round(ok ? 1000 + 500 * (1 - t / opt.limit) + Math.max(0, hp) : 800 * progress);
  return {
    ok: true,
    result: {
      ok, cause, summary: SUM[cause], score, seed: opt.seed, time: t, world: w, frames, events,
      stats: { maxDepth: maxZ, maxPressureAtm: maxP / ATM, energyUsedWh: used / 3600, pumpWh: pumpJ / 3600, hits, reached },
    },
  };
}
