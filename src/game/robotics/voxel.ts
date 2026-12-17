/**
 * Nano-voxel models. Every asset is a handful of coloured boxes on a tiny integer grid, so new parts, hazards and
 * props are a few lines of data rather than 3D modelling. This file is pure data and has no rendering dependency.
 *
 * Robot space: x is forward, y is up, z is sideways; one voxel is VOXEL world units (0.1).
 */
import { legHips, legJoints } from "../geometry/sculpt";
import type { Blueprint } from "./parts";

export const VOXEL = 0.1;
export interface Vox { x: number; y: number; z: number; c: number }
export type Slot = "chassis" | "drive" | "motor" | "battery" | "cpu" | "sensors" | "extras";
export interface RobotPart { slot: Slot; id: string; voxels: Vox[] }

/** A filled box from (x, y, z) with size (w, h, d). */
export function box(x: number, y: number, z: number, w: number, h: number, d: number, c: number): Vox[] {
  const out: Vox[] = [];
  for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) for (let k = 0; k < d; k++) out.push({ x: x + i, y: y + j, z: z + k, c });
  return out;
}
/** A solid disc whose axis points along z (a wheel). */
export function wheelDisc(cx: number, cy: number, z: number, r: number, thick: number, c: number, hub = 0x9aa3ad): Vox[] {
  const out: Vox[] = [];
  for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) {
    const d = Math.hypot(i, j);
    if (d > r + 0.2) continue;
    for (let k = 0; k < thick; k++) out.push({ x: cx + i, y: cy + j, z: z + k, c: d < 1.1 ? hub : c });
  }
  return out;
}
/** A solid sphere (rocks, boulders). */
export function blob(r: number, c: number, c2 = c): Vox[] {
  const out: Vox[] = [];
  for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) for (let k = -r; k <= r; k++)
    if (Math.hypot(i, j, k) <= r + 0.15) out.push({ x: i, y: j, z: k, c: (i + j + k) % 2 === 0 ? c : c2 });
  return out;
}
/** A vertical cylinder (posts, pits). */
export function cylinder(r: number, h: number, c: number): Vox[] {
  const out: Vox[] = [];
  for (let i = -r; i <= r; i++) for (let k = -r; k <= r; k++) if (Math.hypot(i, k) <= r + 0.2) for (let j = 0; j < h; j++) out.push({ x: i, y: j, z: k, c });
  return out;
}
const dedupe = (v: Vox[]): Vox[] => { const m = new Map<string, Vox>(); for (const p of v) m.set(`${p.x},${p.y},${p.z}`, p); return [...m.values()]; };

interface HullSpec { len: number; h: number; wid: number; c: number; c2: number }
const HULLS: Record<string, HullSpec> = {
  light: { len: 12, h: 3, wid: 8, c: 0xa9bfd4, c2: 0x8aa3bb },
  standard: { len: 14, h: 4, wid: 10, c: 0x7f9bb5, c2: 0x6a87a2 },
  heavy: { len: 16, h: 5, wid: 12, c: 0x5d7690, c2: 0x4d647c },
  sealed: { len: 14, h: 4, wid: 10, c: 0x4fa3a0, c2: 0x3f8a87 },
  armored: { len: 16, h: 6, wid: 12, c: 0x6b6f78, c2: 0x585c64 },
};
const BASE_Y: Record<string, number> = { wheels: 3, tracks: 4, legs: 4, hover: 2 };

/** The 3D parts of a blueprint, one entry per fitted item, so a view can pick and highlight them by slot. */
export function robotParts(bp: Blueprint): RobotPart[] {
  const hs = HULLS[bp.chassis] ?? HULLS.standard;
  const yb = BASE_Y[bp.drive] ?? 3;
  const { len, h, wid } = hs;
  const hx0 = -Math.floor(len / 2), hz0 = -Math.floor(wid / 2);
  const top = yb + h;
  const front = hx0 + len;
  const parts: RobotPart[] = [];
  const add = (slot: Slot, id: string, v: Vox[]) => parts.push({ slot, id, voxels: dedupe(v) });

  // Hull: body, a lighter stripe on top, extra trim per type.
  let body = [...box(hx0, yb, hz0, len, h, wid, hs.c), ...box(hx0, top - 1, hz0, len, 1, wid, hs.c2)];
  if (bp.chassis === "sealed") body = [...body, ...box(front - 5, top, -2, 4, 2, 4, 0xbff3f0)];
  if (bp.chassis === "armored") body = [...body, ...box(hx0, yb + 1, hz0 - 1, len, 3, 1, 0x40444b), ...box(hx0, yb + 1, hz0 + wid, len, 3, 1, 0x40444b), ...box(front, yb + 1, hz0, 1, 3, wid, 0x40444b)];
  if (bp.chassis === "light") body = body.filter((p) => !(p.x === hx0 && p.y === yb && Math.abs(p.z) > 2));
  add("chassis", bp.chassis, body);

  // Drive units at the corners.
  const cx1 = hx0 + 3, cx2 = hx0 + len - 4;
  if (bp.drive === "wheels") {
    add("drive", "wheels", [cx1, cx2].flatMap((x) => [wheelDisc(x, 3, hz0 - 2, 3, 2, 0x2b2f36), wheelDisc(x, 3, hz0 + wid, 3, 2, 0x2b2f36)]).flat());
  } else if (bp.drive === "tracks") {
    const tread = (z: number) => {
      const v = box(hx0 - 1, 0, z, len + 2, 4, 3, 0x20242a);
      for (let x = hx0 - 1; x < hx0 + len + 1; x += 2) v.push(...box(x, 0, z, 1, 1, 3, 0x3b414a), ...box(x, 3, z, 1, 1, 3, 0x3b414a));
      return v;
    };
    add("drive", "tracks", [...tread(hz0 - 3), ...tread(hz0 + wid)]);
  } else if (bp.drive === "legs") {
    // Four spider legs: the same hip, knee and foot points as the sculpted model, drawn as voxel lines.
    const line = (a: number[], b: number[], c: number): Vox[] => {
      const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) * 2);
      return Array.from({ length: n + 1 }, (_, i) => ({ x: Math.floor(a[0] + ((b[0] - a[0]) * i) / n), y: Math.floor(a[1] + ((b[1] - a[1]) * i) / n), z: Math.floor(a[2] + ((b[2] - a[2]) * i) / n), c }));
    };
    add("drive", "legs", legHips(hx0, len, hz0, wid, yb).flatMap(({ H, u }) => { const { K, F } = legJoints(H, u); return [...line(H, K, 0x9aa3ad), ...line(K, F, 0x8a929c), { x: Math.floor(F[0]), y: 0, z: Math.floor(F[2]), c: 0x22262c }]; }));
  } else {
    const pad = (x: number, z: number) => [...box(x - 2, 0, z - 2, 5, 1, 5, 0x58e0ff), ...box(x, 1, z, 1, 1, 1, 0x8a8f99)];
    add("drive", "hover", [[cx1, hz0 + 1], [cx1, hz0 + wid - 2], [cx2, hz0 + 1], [cx2, hz0 + wid - 2]].flatMap(([x, z]) => pad(x, z)));
  }

  // Core components on top of the hull.
  const m = { small: [3, 2, 4], medium: [4, 3, 5], large: [5, 4, 6] }[bp.motor] ?? [4, 3, 5];
  add("motor", bp.motor, box(hx0 + 1, top, -Math.floor(m[2] / 2), m[0], m[1], m[2], 0xd9822b));
  const b = { small: [4, 2, 6], medium: [5, 3, 7], large: [6, 4, 8] }[bp.battery] ?? [5, 3, 7];
  add("battery", bp.battery, [...box(hx0 + m[0] + 2, top, -Math.floor(b[2] / 2), b[0], b[1], b[2], 0x4caf50), ...box(hx0 + m[0] + 2, top + b[1], -1, 1, 1, 2, 0xcfd8dc)]);
  const cpu = [...box(front - 5, top, -4, 4, 1, 3, 0x3a7bd5)];
  if (bp.cpu === "fast") for (let i = 0; i < 4; i++) cpu.push(...box(front - 5 + i, top + 1, -4, 1, 1, 3, 0x7fb2ff));
  add("cpu", bp.cpu, cpu);

  // Sensors: each has its own spot so any combination reads clearly.
  const zc = 0;
  const sensor: Record<string, Vox[]> = {
    ranger_front: [...box(front, top - 3, zc - 1, 2, 2, 2, 0xe8e8e8), ...box(front + 1, top - 3, zc, 1, 1, 1, 0xff4d4d)],
    ranger_sides: [...box(front - 3, top - 3, hz0 - 1, 2, 2, 1, 0xe8e8e8), ...box(front - 3, top - 3, hz0 + wid, 2, 2, 1, 0xe8e8e8)],
    ground: box(front - 4, yb - 1, -2, 3, 1, 4, 0xd0d040),
    beacon: [...box(hx0 + 1, top, hz0, 1, 6, 1, 0xff5ca8), ...box(hx0, top + 6, hz0 - 1, 3, 2, 3, 0xff5ca8)],
    gyro: box(zc + 1, top, hz0 + 1, 2, 2, 2, 0xb0b0ff),
    odometer: wheelDisc(hx0 + Math.floor(len / 2), yb - 1, -1, 1, 2, 0xaaaaaa),
    radar: [...box(hx0 + 2, top, hz0 + wid - 2, 1, 3, 1, 0x9be37a), ...box(hx0, top + 3, hz0 + wid - 4, 5, 3, 1, 0x9be37a)],
    lidar: [...box(front - 3, top, 1, 3, 2, 3, 0x333b44), ...box(front - 3, top + 2, 1, 3, 1, 3, 0x232a31), ...box(front, top + 1, 2, 1, 1, 1, 0xff4040)],
    bump: box(front + 1, yb, hz0, 1, 2, wid, 0xd2691e),
    slip: [...box(hx0 + 1, yb - 1, -2, 3, 1, 4, 0xd0a0ff), ...box(hx0 + 2, yb - 1, -1, 1, 1, 2, 0x7a4fb5)],
    gps: [...box(front - 7, top, hz0 + wid - 3, 3, 1, 3, 0xffd54a), ...box(front - 6, top + 1, hz0 + wid - 2, 1, 3, 1, 0xffd54a)],
    transit: [...box(hx0 + 3, top, hz0 + 1, 2, 1, 2, 0xffa94d), ...box(hx0 + 3, top + 1, hz0 + 1, 1, 3, 1, 0xffa94d), ...box(hx0 + 3, top + 3, hz0 + 1, 3, 1, 1, 0xffa94d)],
    machine: [...box(hx0 + 2, top, hz0 + 1, 2, 2, 2, 0x4fd1c5), ...box(hx0 + 2, top + 2, hz0 + 1, 1, 2, 1, 0x4fd1c5), ...box(hx0 + 1, top + 4, hz0, 3, 1, 3, 0x2c9c92)],
    dock: [...box(front, top - 2, hz0 + wid - 2, 1, 2, 1, 0x2a3b38), ...box(front + 1, top - 1, hz0 + wid - 2, 1, 1, 1, 0x7cf0a0)],
    wind: [...box(hx0 + len - 7, top, hz0, 1, 3, 1, 0x80dfff), ...box(hx0 + len - 9, top + 3, hz0, 4, 1, 1, 0x80dfff)],
  };
  const sv = bp.sensors.flatMap((id) => sensor[id] ?? []);
  if (sv.length) add("sensors", "sensors", sv);

  const extra: Record<string, Vox[]> = {
    solar: [...box(hx0 + 3, top + 6, -4, 9, 1, 8, 0x234a8f), ...box(hx0 + 6, top + 4, -1, 1, 2, 1, 0x9aa3ad), ...box(hx0 + 3, top + 6, 0, 9, 1, 1, 0x6ea0ff)],
    shield: [...box(hx0 + 1, yb + 1, hz0 - 1, len - 2, 3, 1, 0x8fd3ff), ...box(hx0 + 1, yb + 1, hz0 + wid, len - 2, 3, 1, 0x8fd3ff)],
    float: [...box(hx0 - 1, yb - 1, hz0 - 1, len + 2, 1, 1, 0xffa040), ...box(hx0 - 1, yb - 1, hz0 + wid, len + 2, 1, 1, 0xffa040), ...box(hx0 - 1, yb - 1, hz0, 1, 1, wid, 0xffa040), ...box(front, yb - 1, hz0, 1, 1, wid, 0xffa040)],
    bumper: [...box(front + 2, yb, hz0 - 1, 1, 2, wid + 2, 0xb03030), ...box(hx0 - 2, yb, hz0 - 1, 1, 2, wid + 2, 0xb03030)],
    repair: [...box(hx0 + len - 8, top, 3, 3, 1, 1, 0x66ff99), ...box(hx0 + len - 7, top, 2, 1, 1, 3, 0x66ff99)],
    grabber: [...box(front + 1, yb + 1, hz0 + 1, 2, 1, 1, 0xc0c4cc), ...box(front + 1, yb + 1, hz0 + wid - 2, 2, 1, 1, 0xc0c4cc), ...box(front, yb + 1, hz0 + 1, 1, 2, wid - 2, 0x8a8f99)],
    scout_bay: [...box(hx0 + len - 8, top, hz0 + 1, 5, 1, wid - 2, 0x3a4150), ...box(hx0 + len - 7, top + 1, 2, 3, 1, 3, 0x7fd18b), ...box(hx0 + len - 8, top + 1, 1, 1, 1, 1, 0x3a3f46), ...box(hx0 + len - 4, top + 1, 1, 1, 1, 1, 0x3a3f46), ...box(hx0 + len - 8, top + 1, 5, 1, 1, 1, 0x3a3f46), ...box(hx0 + len - 4, top + 1, 5, 1, 1, 1, 0x3a3f46)],
    ballast: box(hx0 + len - 6, top, 3, 4, 3, 4, 0x555a63),
  };
  const ev = bp.extras.flatMap((id) => extra[id] ?? []);
  if (ev.length) add("extras", "extras", ev);
  return parts;
}

/** Small voxel props for the arena (voxel size is chosen by the renderer). */
export const PROPS = {
  rock: (r: number) => blob(r, 0x6b7076, 0x5d6268),
  roller: (r: number) => blob(r, 0xb08050, 0x9a6d40),
  post: (r: number) => [...cylinder(r, 5, 0x8a6b4a), ...cylinder(Math.max(1, r - 1), 2, 0x6e553b).map((v) => ({ ...v, y: v.y + 5 }))],
  drone: (): Vox[] => [
    ...box(-3, 0, -3, 6, 2, 6, 0xd04a4a), ...box(-1, 2, -1, 2, 1, 2, 0xff8a8a),
    ...box(-5, 2, -5, 3, 1, 3, 0x3a3f46), ...box(2, 2, -5, 3, 1, 3, 0x3a3f46), ...box(-5, 2, 2, 3, 1, 3, 0x3a3f46), ...box(2, 2, 2, 3, 1, 3, 0x3a3f46),
  ],
};
