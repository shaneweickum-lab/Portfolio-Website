/**
 * Engineering overlay data. Takes ONLY the blueprint: no world, no map, no run, so an overlay cannot reveal hidden
 * information in Blind Mode (a test checks this module imports nothing from the world or simulation).
 * All values are diagnostics derived from the same parts the simulation uses; centre of mass is an estimate from
 * part masses placed at each part's visual centre, not a measured or simulated quantity.
 */
import { BATTERIES, CHASSIS, CPUS, DRIVES, EXTRAS, MOTORS, SENSORS, type Blueprint } from "../robotics/parts";
import { sculptRobot, shapeBounds } from "./sculpt";
import type { Vec3 } from "./mesh";

export interface SensorCone { id: string; label: string; origin: Vec3; /** heading in degrees, 0 = forward */ heading: number; /** full opening angle in degrees; 360 = all round */ fov: number; /** simulated range in world units (not voxel units) */ range: number }
export interface OverlayData {
  /** Estimated centre of mass, voxel units. */
  com: Vec3; mass: number;
  /** Chassis footprint on the floor, voxel units. */
  footprint: { x0: number; x1: number; z0: number; z1: number };
  sensors: SensorCone[];
}

/** Ranges and fields of view mirror the sensor descriptions in parts.ts. */
const SENSOR_FIELD: Record<string, { fov: number; range: number; headings: number[] }> = {
  ranger_front: { fov: 8, range: 12, headings: [0] },
  ranger_sides: { fov: 8, range: 12, headings: [-40, 40] },
  lidar: { fov: 180, range: 12, headings: [0] },
  radar: { fov: 360, range: 14, headings: [0] },
};

export function overlayData(bp: Blueprint): OverlayData {
  const parts = sculptRobot(bp, 1);
  const mid = (slot: string): { c: Vec3; box: { min: Vec3; max: Vec3 } } => {
    const min: Vec3 = [1e9, 1e9, 1e9], max: Vec3 = [-1e9, -1e9, -1e9];
    for (const p of parts.filter((x) => x.slot === slot)) for (const s of p.shapes) { const b = shapeBounds(s); for (let a = 0; a < 3; a++) { min[a] = Math.min(min[a], b.min[a]); max[a] = Math.max(max[a], b.max[a]); } }
    return { c: [(min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2], box: { min, max } };
  };
  const mass = (list: { id: string; mass: number }[], id: string) => list.find((p) => p.id === id)?.mass ?? 0;
  const items: [string, number][] = [
    ["chassis", mass(CHASSIS, bp.chassis)], ["drive", mass(DRIVES, bp.drive)], ["motor", mass(MOTORS, bp.motor)], ["battery", mass(BATTERIES, bp.battery)], ["cpu", mass(CPUS, bp.cpu)],
    ["sensors", bp.sensors.reduce((n, s) => n + mass(SENSORS, s), 0)], ["extras", bp.extras.reduce((n, s) => n + mass(EXTRAS, s), 0)],
  ];
  let m = 0; const com: Vec3 = [0, 0, 0];
  for (const [slot, w] of items) { if (w <= 0 || !parts.some((p) => p.slot === slot)) continue; const c = mid(slot).c; m += w; for (let a = 0; a < 3; a++) com[a] += c[a] * w; }
  if (m > 0) for (let a = 0; a < 3; a++) com[a] /= m;
  const hull = mid("chassis").box;
  const front = hull.max[0], y = (hull.min[1] + hull.max[1]) / 2;
  const sensors: SensorCone[] = [];
  for (const id of bp.sensors) {
    const f = SENSOR_FIELD[id]; if (!f) continue;
    const label = SENSORS.find((s) => s.id === id)?.label ?? id;
    for (const h of f.headings) sensors.push({ id, label, origin: [front, y, 0], heading: h, fov: f.fov, range: f.range });
  }
  return { com, mass: m, footprint: { x0: hull.min[0], x1: hull.max[0], z0: hull.min[2], z1: hull.max[2] }, sensors };
}

export interface OverlayFlags { com: boolean; sensors: boolean; footprint: boolean }
export const NO_OVERLAYS: OverlayFlags = { com: false, sensors: false, footprint: false };
