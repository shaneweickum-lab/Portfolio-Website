/**
 * The workshop environment: an assembly platform with floor markings, a measuring edge, a service gantry and
 * storage. Visual only, in WORLD units (the robot is about 1.4 long, so the platform is 3.4 across). It is built from
 * the same parametric shapes as the robot, so the robot stays the focus and the room stays cheap.
 */
import type { Placed } from "./sculpt";
import type { Slot } from "../robotics/voxel";
import type { MaterialId } from "./materials";
import type { Vec3 } from "./mesh";

const bx = (x: number, y: number, z: number, w: number, h: number, d: number, color: number, material: MaterialId = "concrete", radius = 0): Placed =>
  ({ shape: { type: "box", size: [w, h, d], radius }, at: [x, y, z], color, material });
const cy = (x: number, y: number, z: number, r: number, h: number, color: number, material: MaterialId = "steel", axis: "x" | "y" | "z" = "y"): Placed =>
  ({ shape: { type: "cylinder", radius: r, height: h, axis }, at: [x, y, z], color, material });

export const PLATFORM_R = 1.7;

export function workshopShapes(): Placed[] {
  const out: Placed[] = [];
  out.push(cy(0, -0.05, 0, PLATFORM_R, 0.1, 0x1b2d30, "concrete"));
  out.push({ shape: { type: "torus", radius: PLATFORM_R, tube: 0.035 }, at: [0, 0.0, 0], color: 0x8a929c, material: "steel" });
  // Floor markings: two rings, a heading cross and a forward arrow.
  for (const r of [0.8, 1.25]) out.push({ shape: { type: "torus", radius: r, tube: 0.012 }, at: [0, 0.006, 0], color: 0x2f9a94, material: "emissive" });
  out.push(bx(0, 0.006, 0, PLATFORM_R * 1.9, 0.008, 0.02, 0x2f6a68, "painted"), bx(0, 0.006, 0, 0.02, 0.008, PLATFORM_R * 1.9, 0x2f6a68, "painted"));
  out.push({ shape: { type: "wedge", size: [0.28, 0.01, 0.22], flip: true }, at: [PLATFORM_R - 0.25, 0.008, 0], color: 0xe0b84c, material: "emissive" });
  // Measuring edge along +x: a tick every 0.1 (long every 0.5), the robot's own voxel size.
  for (let i = -8; i <= 8; i++) out.push(bx(i * 0.1, 0.006, PLATFORM_R + 0.1, 0.012, 0.008, i % 5 === 0 ? 0.12 : 0.06, 0xb8c0c8, "painted"));
  // Service gantry behind the platform (-z side): two posts, a beam and two lamps.
  for (const sx of [-1, 1]) out.push(cy(sx * 1.9, 1.2, -2.0, 0.05, 2.4, 0x4a525c, "steel"));
  out.push(bx(0, 2.4, -2.0, 3.9, 0.12, 0.14, 0x4a525c, "steel", 0.03));
  for (const sx of [-0.8, 0.8]) out.push(cy(sx, 2.3, -2.0, 0.12, 0.08, 0xfff1c9, "emissive"));
  // Storage: stacked crates and a rack at the back corners, kept outside the platform radius.
  out.push(bx(-2.3, 0.2, -1.4, 0.5, 0.4, 0.5, 0x6d5a3a, "wood", 0.03), bx(-2.3, 0.6, -1.4, 0.4, 0.4, 0.4, 0x7a6644, "wood", 0.03), bx(2.4, 0.25, -1.3, 0.6, 0.5, 0.45, 0x3a4150, "steel", 0.03));
  return out;
}

/** Where each slot's parts move to in the exploded view (world units, relative to the assembled position). */
export const EXPLODE: Record<Slot, Vec3> = {
  chassis: [0, 0, 0],
  drive: [0, -0.35, 0],
  motor: [-0.1, 0.45, 0],
  battery: [0.1, 0.7, 0],
  cpu: [0.3, 0.95, 0],
  sensors: [0.55, 0.35, 0.35],
  extras: [-0.45, 0.35, -0.35],
};
