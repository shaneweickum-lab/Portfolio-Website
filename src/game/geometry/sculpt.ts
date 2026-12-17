/**
 * Sculpted robot models: the same blueprint the voxel models use, drawn with rounded, shaped parts. One list of
 * placed shapes per slot, so a slot is one draw call and one pickable object. Coordinates match voxel.ts (voxel
 * units, x forward, y up, z sideways), so the sculpted and voxel robots occupy the same space.
 */
import type { Blueprint } from "../robotics/parts";
import type { Slot } from "../robotics/voxel";
import { DETAIL, cachedShape, type MeshData, type ShapeSpec, type Vec3 } from "./mesh";
import { shade, type Livery, type MaterialId } from "./materials";

export interface Placed { shape: ShapeSpec; at: Vec3; color: number; material: MaterialId; /** cosmetic paint slot: the player's livery may recolour this shape */ paint?: "primary" | "accent";
  /** Driven by simulation state (never the other way round): a wheel turns with its side's drive output, a gripper closes when it holds cargo. */
  anim?: Anim;
  /** Point the shape's +y axis along this direction (for angled limbs). Omitted: axis-aligned as built. */
  dir?: Vec3 }
/** A leg steps with its side's drive output; legs with the same `phase` move together (a diagonal trot pairs them). */
export type Anim = { kind: "wheel"; side: "l" | "r"; pivot: Vec3 } | { kind: "grip"; dir: 1 | -1 } | { kind: "leg"; side: "l" | "r"; pivot: Vec3; phase: 0 | 1; front: boolean }
export interface SculptPart { slot: Slot; id: string; shapes: Placed[] }
export type DetailLevel = 1 | 2 | 3;

interface Hull { len: number; h: number; wid: number; c: number; c2: number; r: number }
const HULLS: Record<string, Hull> = {
  light: { len: 12, h: 3, wid: 8, c: 0xa9bfd4, c2: 0x8aa3bb, r: 1.2 },
  standard: { len: 14, h: 4, wid: 10, c: 0x7f9bb5, c2: 0x6a87a2, r: 1.2 },
  heavy: { len: 16, h: 5, wid: 12, c: 0x5d7690, c2: 0x4d647c, r: 0.9 },
  sealed: { len: 14, h: 4, wid: 10, c: 0x4fa3a0, c2: 0x3f8a87, r: 1.8 },
  armored: { len: 16, h: 6, wid: 12, c: 0x6b6f78, c2: 0x585c64, r: 0.6 },
};
const BASE_Y: Record<string, number> = { wheels: 3, tracks: 4, legs: 4, hover: 2 };

/** A box given its minimum corner and size, the way the voxel helpers think about it. */
const bx = (x: number, y: number, z: number, w: number, h: number, d: number, color: number, material: MaterialId = "painted", radius = 0): Placed =>
  ({ shape: { type: "box", size: [w, h, d], radius }, at: [x + w / 2, y + h / 2, z + d / 2], color, material });
const cy = (at: Vec3, radius: number, height: number, axis: "x" | "y" | "z", color: number, material: MaterialId = "steel", extra: Partial<Extract<ShapeSpec, { type: "cylinder" }>> = {}): Placed =>
  ({ shape: { type: "cylinder", radius, height, axis, ...extra }, at, color, material });
const glow = (x: number, y: number, z: number, w: number, h: number, d: number, color: number): Placed => bx(x, y, z, w, h, d, color, "emissive");

export function sculptRobot(bp: Blueprint, level: DetailLevel = 2): SculptPart[] {
  const deco = DETAIL[level].deco;
  const hs = HULLS[bp.chassis] ?? HULLS.standard;
  const yb = BASE_Y[bp.drive] ?? 3;
  const { len, h, wid } = hs;
  const hx0 = -Math.floor(len / 2), hz0 = -Math.floor(wid / 2);
  const top = yb + h, front = hx0 + len, midZ = hz0 + wid / 2;
  const parts: SculptPart[] = [];
  const add = (slot: Slot, id: string, shapes: Placed[]) => parts.push({ slot, id, shapes });

  // Chassis: rounded hull, recessed top panel, vents, rails and bolts as detail allows.
  const hull: Placed[] = [{ ...bx(hx0, yb, hz0, len, h, wid, hs.c, "painted", hs.r), paint: "primary" }, { ...bx(hx0 + 1, top - 0.4, hz0 + 1, len - 2, 0.5, wid - 2, hs.c2, "brushed", 0.2), paint: "accent" }];
  if (bp.chassis === "sealed") hull.push({ shape: { type: "sphere", radius: 2.6, hemisphere: true }, at: [front - 3.5, top, midZ], color: 0xbff3f0, material: "glass" });
  if (bp.chassis === "armored") for (const z of [hz0 - 0.6, hz0 + wid - 0.4]) hull.push(bx(hx0, yb + 1, z, len, 3.6, 1, 0x40444b, "carbon", 0.3));
  if (bp.chassis === "armored") hull.push(bx(front - 0.3, yb + 1, hz0, 1.2, 3.6, wid, 0x40444b, "carbon", 0.3));
  if (bp.chassis === "heavy") hull.push({ shape: { type: "wedge", size: [3, 2.4, wid - 2] }, at: [front + 0.8, yb + 1.2, midZ], color: hs.c2, material: "steel" });
  if (deco >= 1) {
    for (const z of [hz0 - 0.15, hz0 + wid + 0.15]) for (let i = 0; i < 3; i++) hull.push(bx(hx0 + 3 + i * 1.6, yb + 1, z - 0.1, 0.8, h - 2, 0.3, 0x1c2229, "carbon"));
    for (const z of [hz0 + 0.6, hz0 + wid - 0.6]) hull.push(cy([hx0 + len / 2, top + 0.45, z], 0.22, len - 3, "x", 0xb8c0c8, "aluminum"));
  }
  if (deco >= 2) for (const x of [hx0 + 1, front - 1]) for (const z of [hz0 + 0.9, hz0 + wid - 0.9]) hull.push(cy([x, top + 0.15, z], 0.28, 0.25, "y", 0xd0d6dc, "steel"));
  add("chassis", bp.chassis, hull);

  // Drive.
  const cx1 = hx0 + 3, cx2 = hx0 + len - 4;
  const drive: Placed[] = [];
  if (bp.drive === "wheels") {
    for (const x of [cx1, cx2]) {
      for (const z of [hz0 - 1, hz0 + wid + 1]) {
        const an: Anim = { kind: "wheel", side: z < 0 ? "l" : "r", pivot: [x + 0.5, 3.5, z] };
        const w: Placed[] = [cy([x + 0.5, 3.5, z], 3, 2, "z", 0x2b2f36, "rubber", {}), cy([x + 0.5, 3.5, z + (z < 0 ? -0.15 : 0.15)], 1.5, 2.2, "z", 0xaab3bd, "aluminum"),
          { shape: { type: "torus", radius: 2.6, tube: 0.45, axis: "z" }, at: [x + 0.5, 3.5, z], color: 0x20242a, material: "rubber" }];
        const n = deco >= 2 ? 12 : 8;
        if (deco >= 1) for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; w.push(bx(x + 0.5 + Math.cos(a) * 3.05 - 0.3, 3.5 + Math.sin(a) * 3.05 - 0.3, z - 1, 0.6, 0.6, 2, 0x16191e, "rubber")); }
        drive.push(...w.map((p) => ({ ...p, anim: an })));
      }
      drive.push(cy([x + 0.5, 3.5, midZ], 0.35, wid + 4, "z", 0x8a929c, "steel"));
    }
  } else if (bp.drive === "tracks") {
    for (const z of [hz0 - 3, hz0 + wid]) {
      drive.push(bx(hx0 - 1, 0.6, z, len + 2, 3.3, 3, 0x20242a, "rubber", 1.2));
      for (const x of [hx0 + 0.6, front - 0.6]) drive.push(cy([x, 2.2, z + 1.5], 1.7, 3.2, "z", 0x6b717b, "steel"));
      if (deco >= 1) for (let x = hx0; x < front; x += 2) drive.push(bx(x, 0.2, z - 0.1, 0.7, 0.6, 3.2, 0x3b414a, "steel"), bx(x, 3.6, z - 0.1, 0.7, 0.6, 3.2, 0x3b414a, "steel"));
      if (deco >= 1) for (let i = 0; i < 4; i++) drive.push(cy([hx0 + 2 + i * 3.2, 1.6, z + 1.5], 0.9, 3.2, "z", 0x8a8f99, "steel"));
    }
  } else if (bp.drive === "legs") {
    // Four spider legs, one at each corner, splayed diagonally: a hip servo, a femur rising to the knee servo, and a
    // tibia reaching down and out to a rubber foot. Front-left pairs with rear-right (and front-right with rear-left) in a trot.
    for (const { H, u, fore, zs } of legHips(hx0, len, hz0, wid, yb)) {
      const { K, F } = legJoints(H, u);
      const seg = (a: Vec3, b: Vec3, radius: number, color: number, material: MaterialId): Placed => {
        const d: Vec3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
        const length = Math.hypot(d[0], d[1], d[2]);
        return { shape: { type: "capsule", radius, length: length + radius }, at: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], color, material, dir: d };
      };
      const an: Anim = { kind: "leg", side: zs < 0 ? "l" : "r", pivot: H, phase: (fore === zs < 0) ? 0 : 1, front: fore };
      const leg: Placed[] = [
        cy(H, 0.95, 1.6, "y", 0x2b2f36, "plastic"),
        seg(H, K, 0.55, 0x9aa3ad, "aluminum"),
        { shape: { type: "sphere", radius: 0.75 }, at: K, color: 0x2b2f36, material: "plastic" },
        seg(K, F, 0.42, 0x8a929c, "aluminum"),
        { shape: { type: "sphere", radius: 0.6 }, at: F, color: 0x22262c, material: "rubber" },
      ];
      if (deco >= 1) leg.push(cy([K[0], K[1] + 0.8, K[2]], 0.25, 0.6, "y", 0xd9822b, "painted"), cy([H[0], H[1] + 1, H[2]], 0.3, 0.5, "y", 0xd9822b, "painted"));
      drive.push(...leg.map((p) => ({ ...p, anim: an })));
    }
  } else {
    for (const [x, z] of [[cx1, hz0 + 1], [cx1, hz0 + wid - 2], [cx2, hz0 + 1], [cx2, hz0 + wid - 2]]) {
      drive.push(cy([x + 0.5, 0.5, z + 0.5], 2.5, 1, "y", 0x2a3440, "carbon"), { shape: { type: "torus", radius: 2.3, tube: 0.3 }, at: [x + 0.5, 1.1, z + 0.5], color: 0x58e0ff, material: "emissive" });
    }
  }
  add("drive", bp.drive, drive);

  // Motor: a cylinder with end cap, output shaft and cooling fins.
  const mm = ({ small: [3, 1.5], medium: [4, 1.9], large: [5, 2.3] } as Record<string, number[]>)[bp.motor] ?? [4, 1.9];
  const mz = 0, mxc = hx0 + 1 + mm[0] / 2, my = top + mm[1];
  const motor: Placed[] = [cy([mxc, my, mz], mm[1], mm[0], "x", 0xd9822b, "painted"), cy([mxc - mm[0] / 2 - 0.2, my, mz], mm[1] * 0.8, 0.5, "x", 0x39404a, "steel"), cy([mxc + mm[0] / 2 + 0.8, my, mz], 0.3, 1.6, "x", 0xc7ccd2, "steel")];
  if (deco >= 1) for (let i = 0; i < Math.round(mm[0]) - 1; i++) motor.push(cy([mxc - mm[0] / 2 + 0.8 + i * 0.9, my, mz], mm[1] + 0.22, 0.3, "x", 0xb86d1c, "brushed"));
  add("motor", bp.motor, motor);

  // Battery: rounded body, terminals and a charge indicator.
  const bb = ({ small: [4, 2, 6], medium: [5, 3, 7], large: [6, 4, 8] } as Record<string, number[]>)[bp.battery] ?? [5, 3, 7];
  const bxs = hx0 + mm[0] + 2.5;
  const bat: Placed[] = [bx(bxs, top, -bb[2] / 2, bb[0], bb[1], bb[2], 0x4caf50, "plastic", 0.4), bx(bxs + 0.3, top + bb[1] - 0.1, -bb[2] / 2 + 0.4, bb[0] - 0.6, 0.3, 1, 0x2e7d32, "plastic"), cy([bxs + 1, top + bb[1] + 0.35, -1], 0.35, 0.7, "y", 0xcfd8dc, "aluminum"), cy([bxs + 1, top + bb[1] + 0.35, 1], 0.35, 0.7, "y", 0xe05555, "aluminum")];
  if (deco >= 1) bat.push(glow(bxs + bb[0] - 0.2, top + 0.6, -1, 0.3, 0.6, 2, 0x9cff9c));
  add("battery", bp.battery, bat);

  // CPU: board, chip package and heat sink.
  const cpu: Placed[] = [bx(front - 5, top, -4, 4, 0.5, 4, 0x1f6b52, "plastic"), bx(front - 4.2, top + 0.5, -3, 2, 0.6, 2, 0x20242a, "carbon", 0.15)];
  const fins = bp.cpu === "fast" ? 5 : 3;
  if (deco >= 1 || bp.cpu === "fast") for (let i = 0; i < fins; i++) cpu.push(bx(front - 4.1 + i * (1.8 / Math.max(1, fins - 1)), top + 1.1, -3, 0.2, 1, 2, 0xb8c0c8, "aluminum"));
  if (deco >= 1) cpu.push(glow(front - 4.8, top + 0.5, -3.6, 0.35, 0.3, 0.35, bp.cpu === "fast" ? 0x7fb2ff : 0xffd54a));
  add("cpu", bp.cpu, cpu);

  // Sensors: each reads as what it is.
  const horn = (x: number, y: number, z: number, r = 0.55): Placed[] => [cy([x, y, z], r, 0.9, "x", 0xcfd3d8, "aluminum"), cy([x + 0.5, y, z], r * 0.6, 0.2, "x", 0x16191e, "glass")];
  const sensor: Record<string, Placed[]> = {
    ranger_front: [bx(front - 0.2, top - 3, -1.8, 1.2, 1.6, 3.6, 0x2b3038, "plastic", 0.3), ...horn(front + 1.1, top - 2.2, -0.9), ...horn(front + 1.1, top - 2.2, 0.9)],
    ranger_sides: [-1, 1].flatMap((s) => horn(front - 3, top - 2.2, s < 0 ? hz0 - 0.4 : hz0 + wid + 0.4).map((p) => ({ ...p, shape: p.shape.type === "cylinder" ? { ...p.shape, axis: "z" as const } : p.shape }))),
    ground: [bx(front - 4, yb - 1, -2, 3, 1, 4, 0x2b3038, "plastic", 0.3), glow(front - 3.2, yb - 1.05, -0.8, 1.4, 0.2, 1.6, 0xd0d040)],
    beacon: [cy([hx0 + 1.5, top + 3, hz0 + 0.5], 0.3, 6, "y", 0x8a929c, "steel"), { shape: { type: "sphere", radius: 1.3 }, at: [hx0 + 1.5, top + 6.4, hz0 + 0.5], color: 0xff5ca8, material: "emissive" }],
    gyro: [bx(1, top, hz0 + 1, 2, 1.4, 2, 0x4a4f9a, "plastic", 0.3), glow(1.4, top + 1.4, hz0 + 1.4, 0.5, 0.2, 0.5, 0xb0b0ff)],
    odometer: [cy([hx0 + len / 2, yb - 0.6, 0], 1.1, 0.8, "z", 0xaaaaaa, "steel"), { shape: { type: "torus", radius: 1, tube: 0.25, axis: "z" }, at: [hx0 + len / 2, yb - 0.6, 0], color: 0x20242a, material: "rubber" }],
    radar: [cy([hx0 + 3, top + 1.5, hz0 + wid - 2], 0.35, 3, "y", 0x8a929c, "steel"), { shape: { type: "sphere", radius: 2.4, hemisphere: true, axis: "x" }, at: [hx0 + 3, top + 3.4, hz0 + wid - 2], color: 0x9be37a, material: "painted" }],
    lidar: [cy([front - 2, top + 1, 2], 1.5, 2, "y", 0x333b44, "carbon"), cy([front - 2, top + 2.3, 2], 1.2, 0.6, "y", 0x232a31, "carbon"), { shape: { type: "torus", radius: 1.55, tube: 0.18 }, at: [front - 2, top + 1.2, 2], color: 0xff4040, material: "emissive" }],
    bump: [bx(front + 0.5, yb + 0.2, hz0, 1.1, 1.8, wid, 0xd2691e, "rubber", 0.5)],
    slip: [bx(hx0 + 1, yb - 1, -2, 3, 1, 4, 0x7a4fb5, "plastic", 0.3), glow(hx0 + 1.6, yb - 1.05, -0.8, 1.6, 0.2, 1.6, 0xd0a0ff)],
    gps: [cy([front - 6, top + 0.5, hz0 + wid - 2], 1.5, 1, "y", 0xffd54a, "plastic"), cy([front - 6, top + 2.2, hz0 + wid - 2], 0.18, 2.4, "y", 0x8a929c, "steel")],
    transit: [cy([hx0 + 3.5, top + 2, hz0 + 1.5], 0.25, 4.4, "y", 0xffa94d, "steel"), { shape: { type: "capsule", radius: 0.5, length: 4, axis: "x" }, at: [hx0 + 4.8, top + 4.3, hz0 + 1.5], color: 0xffa94d, material: "plastic" }],
    machine: [bx(hx0 + 2, top, hz0 + 1, 2.4, 2, 2.4, 0x2c9c92, "plastic", 0.4), cy([hx0 + 4.5, top + 1, hz0 + 2.2], 0.7, 0.6, "x", 0x16191e, "glass"), glow(hx0 + 2.4, top + 2, hz0 + 1.4, 0.6, 0.2, 0.6, 0x4fd1c5)],
    wind: [cy([hx0 + len - 6.5, top + 1.5, hz0 + 0.5], 0.25, 3, "y", 0x80dfff, "steel"), { shape: { type: "wedge", size: [3.5, 1, 0.4] }, at: [hx0 + len - 7.5, top + 3.2, hz0 + 0.5], color: 0x80dfff, material: "plastic" }],
  };
  const sv = bp.sensors.flatMap((id) => sensor[id] ?? []);
  if (sv.length) add("sensors", "sensors", sv);

  const extra: Record<string, Placed[]> = {
    solar: [bx(hx0 + 3, top + 6, -4, 9, 0.5, 8, 0x234a8f, "glass", 0.2), cy([hx0 + 6.5, top + 3, 0], 0.3, 6, "y", 0x9aa3ad, "steel"), bx(hx0 + 3, top + 6.45, -0.1, 9, 0.1, 0.2, 0x6ea0ff, "aluminum")],
    shield: [hz0 - 1, hz0 + wid].map((z) => bx(hx0 + 1, yb + 1, z, len - 2, 3, 0.8, 0x8fd3ff, "glass", 0.35)),
    float: [hz0 - 1, hz0 + wid].map((z) => ({ shape: { type: "capsule", radius: 0.6, length: len + 2, axis: "x" } as ShapeSpec, at: [0, yb - 0.4, z + 0.5] as Vec3, color: 0xffa040, material: "plastic" as MaterialId })),
    bumper: [bx(front + 2, yb, hz0 - 1, 1, 2, wid + 2, 0xb03030, "rubber", 0.45), bx(hx0 - 2, yb, hz0 - 1, 1, 2, wid + 2, 0xb03030, "rubber", 0.45)],
    repair: [bx(hx0 + len - 8, top, 3, 3, 0.9, 1, 0x66ff99, "emissive", 0.15), bx(hx0 + len - 7, top, 2, 1, 0.9, 3, 0x66ff99, "emissive", 0.15)],
    grabber: ([-1, 1] as const).flatMap((s): Placed[] => { const z = s < 0 ? hz0 + 1 : hz0 + wid - 2; const an: Anim = { kind: "grip", dir: s < 0 ? 1 : -1 }; return [{ ...bx(front + 0.5, yb + 1, z, 2.6, 1, 1, 0xc0c4cc, "aluminum", 0.35), anim: an }, { ...cy([front - 0.5, yb + 1.5, z + 0.5], 0.4, 2.2, "x", 0x8a8f99, "steel"), anim: an }]; }).concat([bx(front, yb + 1, hz0 + 1, 1, 2, wid - 2, 0x8a8f99, "steel", 0.3)]),
    scout_bay: [bx(hx0 + len - 8, top, hz0 + 1, 5, 0.6, wid - 2, 0x3a4150, "carbon", 0.2), cy([hx0 + len - 5.5, top + 0.7, 0], 1.4, 0.3, "y", 0x7fd18b, "emissive"), ...[[1, 1], [1, 5], [5, 1], [5, 5]].map(([a, b]) => cy([hx0 + len - 8 + a * 0.8 + 0.4, top + 0.9, hz0 + 1 + b * 0.8 + 0.4], 0.35, 0.6, "y", 0x3a3f46, "steel"))],
    ballast: [bx(hx0 + len - 6, top, 3, 4, 3, 4, 0x555a63, "steel", 0.3)],
  };
  const ev = bp.extras.flatMap((id) => extra[id] ?? []);
  if (ev.length) add("extras", "extras", ev);
  return parts;
}

/** Axis-aligned bounds of the shapes (centre +/- half size of each shape's local box), in voxel units. */
export function shapeBounds(p: Placed): { min: Vec3; max: Vec3 } {
  const s = p.shape;
  let half: Vec3;
  const ax = (a: "x" | "y" | "z" | undefined, along: number, across: number): Vec3 => a === "x" ? [along, across, across] : a === "z" ? [across, across, along] : [across, along, across];
  switch (s.type) {
    case "box": case "wedge": half = [s.size[0] / 2, s.size[1] / 2, s.size[2] / 2]; break;
    case "cylinder": half = ax(s.axis, s.height / 2, Math.max(s.radius, s.radiusTop ?? 0)); break;
    case "sphere": half = ax(s.axis, s.hemisphere ? s.radius / 2 : s.radius, s.radius); if (s.hemisphere) { const o = s.axis ?? "y"; const c: Vec3 = [...p.at] as Vec3; const i = o === "x" ? 0 : o === "z" ? 2 : 1; c[i] += s.radius / 2; return { min: [c[0] - half[0], c[1] - half[1], c[2] - half[2]], max: [c[0] + half[0], c[1] + half[1], c[2] + half[2]] }; } break;
    case "capsule": half = ax(s.axis, s.length / 2, s.radius); break;
    case "torus": half = ax(s.axis, s.tube, s.radius + s.tube); break;
  }
  return { min: [p.at[0] - half[0], p.at[1] - half[1], p.at[2] - half[2]], max: [p.at[0] + half[0], p.at[1] + half[1], p.at[2] + half[2]] };
}

export interface MergedPart { slot: Slot; id: string; positions: Float32Array; normals: Float32Array; colors: Float32Array; indices: Uint32Array }
/** Merge a part's shapes into one buffer set (one draw call). The shared per-shape meshes are not modified. */
/** Knee and foot of a spider leg from its hip and outward direction. Shared with the voxel model so both occupy the same space. */
export function legJoints(H: Vec3, u: Vec3): { K: Vec3; F: Vec3 } {
  return { K: [H[0] + u[0] * 3.4, H[1] + 3, H[2] + u[2] * 3.4], F: [H[0] + u[0] * 6, 0.45, H[2] + u[2] * 6] };
}
/** Hip positions and outward directions of the four spider legs for a hull. */
export function legHips(hx0: number, len: number, hz0: number, wid: number, yb: number): { H: Vec3; u: Vec3; fore: boolean; zs: number }[] {
  const front = hx0 + len;
  return ([[front - 2.5, -1, true], [front - 2.5, 1, true], [hx0 + 2.5, -1, false], [hx0 + 2.5, 1, false]] as [number, number, boolean][]).map(([x, zs, fore]) => {
    const phi = zs * (Math.PI / 2 - (fore ? 0.75 : -0.75));
    return { H: [x, yb + 1.2, zs < 0 ? hz0 - 0.2 : hz0 + wid + 0.2] as Vec3, u: [Math.cos(phi), 0, Math.sin(phi)] as Vec3, fore, zs };
  });
}

/** Row-major rotation taking +y onto the unit direction of `d` (Rodrigues). */
function alignY(d: Vec3): number[] {
  const l = Math.hypot(d[0], d[1], d[2]) || 1;
  const [x, y, z] = [d[0] / l, d[1] / l, d[2] / l];
  if (y > 0.99999) return [1, 0, 0, 0, 1, 0, 0, 0, 1];
  if (y < -0.99999) return [1, 0, 0, 0, -1, 0, 0, 0, -1];
  // axis = y × d = (z, 0, -x), angle = acos(y)
  const ax = z, az = -x, s = Math.hypot(ax, az), c = y;
  const kx = ax / s, kz = az / s, t = 1 - c;
  return [t * kx * kx + c, -kz * s, t * kx * kz, kz * s, c, -kx * s, t * kx * kz, kx * s, t * kz * kz + c];
}

export function mergePart(part: SculptPart, level: DetailLevel, livery?: Livery): MergedPart {
  let nv = 0, ni = 0;
  const metas = part.shapes.map((p) => { const m: MeshData = cachedShape(p.shape, level); nv += m.positions.length / 3; ni += m.indices.length; return m; });
  const positions = new Float32Array(nv * 3), normals = new Float32Array(nv * 3), colors = new Float32Array(nv * 3), indices = new Uint32Array(ni);
  let vo = 0, io = 0;
  part.shapes.forEach((p, k) => {
    const m = metas[k];
    const hex = (p.paint === "primary" ? livery?.primary : p.paint === "accent" ? livery?.accent : undefined) ?? p.color;
    const [r, g, b] = shade(hex, p.material);
    const R = p.dir ? alignY(p.dir) : null;
    for (let i = 0; i < m.positions.length; i += 3) {
      let x = m.positions[i], y = m.positions[i + 1], z = m.positions[i + 2];
      let nx = m.normals[i], ny = m.normals[i + 1], nz = m.normals[i + 2];
      if (R) {
        [x, y, z] = [R[0] * x + R[1] * y + R[2] * z, R[3] * x + R[4] * y + R[5] * z, R[6] * x + R[7] * y + R[8] * z];
        [nx, ny, nz] = [R[0] * nx + R[1] * ny + R[2] * nz, R[3] * nx + R[4] * ny + R[5] * nz, R[6] * nx + R[7] * ny + R[8] * nz];
      }
      positions[(vo * 3) + i] = x + p.at[0]; positions[(vo * 3) + i + 1] = y + p.at[1]; positions[(vo * 3) + i + 2] = z + p.at[2];
      normals[(vo * 3) + i] = nx; normals[(vo * 3) + i + 1] = ny; normals[(vo * 3) + i + 2] = nz;
      colors[(vo * 3) + i] = r; colors[(vo * 3) + i + 1] = g; colors[(vo * 3) + i + 2] = b;
    }
    for (let i = 0; i < m.indices.length; i++) indices[io + i] = m.indices[i] + vo;
    vo += m.positions.length / 3; io += m.indices.length;
  });
  return { slot: part.slot, id: part.id, positions, normals, colors, indices };
}

/** Split a part into its fixed shapes and its animated groups (one group per wheel, one per gripper jaw). */
export function splitAnimated(part: SculptPart): { fixed: SculptPart; groups: { key: string; anim: Anim; part: SculptPart }[] } {
  const fixed: Placed[] = [], map = new Map<string, { anim: Anim; shapes: Placed[] }>();
  for (const p of part.shapes) {
    if (!p.anim) { fixed.push(p); continue; }
    const key = p.anim.kind === "wheel" ? `w${p.anim.pivot.join(",")}` : p.anim.kind === "leg" ? `l${p.anim.pivot.join(",")}` : `g${p.anim.dir}`;
    const g = map.get(key) ?? { anim: p.anim, shapes: [] };
    g.shapes.push(p); map.set(key, g);
  }
  return { fixed: { ...part, shapes: fixed }, groups: [...map].map(([key, g]) => ({ key, anim: g.anim, part: { ...part, shapes: g.shapes } })) };
}
