import type { RunResult } from "@/game/robotics/sim";
import { DT } from "@/game/robotics/sim";

export interface RunMetrics {
  timeSeconds: number;
  distance: number;
  straightLine: number;
  routeEfficiency: number; // straight-line distance / distance driven, 0..1
  maxSpeed: number;
  energyUsed: number;
  batteryLeft: number;
  integrityLeft: number;
  collisions: number;
  floorsVisited: number;
  cyclesMax: number;
  truncatedTicks: number;
}

/** Measurements for the debrief, derived only from what the run recorded. */
export function metricsOf(r: RunResult): RunMetrics {
  let distance = 0, maxSpeed = 0, floors = 0;
  for (let i = 1; i < r.frames.length; i++) {
    const a = r.frames[i - 1], b = r.frames[i];
    const d = Math.hypot(b.x - a.x, b.y - a.y);
    distance += d;
    maxSpeed = Math.max(maxSpeed, d / DT);
  }
  for (const f of r.frames) floors = Math.max(floors, Math.round(f.lvl) + 1);
  const first = r.frames[0], last = r.frames[r.frames.length - 1];
  const straight = first && last ? Math.hypot(last.x - first.x, last.y - first.y) : 0;
  return {
    timeSeconds: r.time,
    distance,
    straightLine: straight,
    routeEfficiency: distance > 0.01 ? Math.min(1, straight / distance) : 0,
    maxSpeed,
    energyUsed: r.stats.energyUsed,
    batteryLeft: r.stats.batteryLeft,
    integrityLeft: r.stats.integrityLeft,
    collisions: r.stats.hits,
    floorsVisited: floors,
    cyclesMax: r.stats.cyclesMax,
    truncatedTicks: r.stats.truncatedTicks,
  };
}
