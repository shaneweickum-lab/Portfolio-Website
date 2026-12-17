/**
 * Sculpted environment props, built from the same parametric shapes as robots. Units here are WORLD units
 * (the arena's own units), centred on the prop's origin. Each prop is visual only: its collision footprint is the
 * circle or rectangle the simulation already uses, and the visual stays within it (tested).
 */
import type { Placed } from "./sculpt";
import type { MaterialId } from "./materials";

const bx = (x: number, y: number, z: number, w: number, h: number, d: number, color: number, material: MaterialId = "painted", radius = 0): Placed =>
  ({ shape: { type: "box", size: [w, h, d], radius }, at: [x, y, z], color, material });
const cyl = (x: number, y: number, z: number, r: number, h: number, color: number, material: MaterialId = "steel", axis: "x" | "y" | "z" = "y"): Placed =>
  ({ shape: { type: "cylinder", radius: r, height: h, axis }, at: [x, y, z], color, material });

/** Cargo crate: slatted wooden box with corner brackets. `side` is the edge length (the sim's crate circle is side/2). */
export function crateShapes(side: number): Placed[] {
  const s = side, h = s / 2, t = s * 0.06;
  const out: Placed[] = [bx(0, 0, 0, s * 0.96, s * 0.96, s * 0.96, 0xb8864a, "wood", s * 0.05)];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) out.push(bx(sx * (h - t / 2), 0, sz * (h - t / 2), t, s, t, 0x6d4f2a, "steel", t * 0.3));
  for (const y of [-1, 1]) for (const a of [0, 1]) out.push(bx(a ? 0 : y * 0, y * (h - t / 2), a ? y * 0 : 0, a ? s : t, t, a ? t : s, 0x7a5a31, "wood"));
  for (const sz of [-1, 1]) out.push(bx(0, 0, sz * (s * 0.48 + t * 0.12), s * 0.9, t * 0.8, t * 0.3, 0x5a4020, "wood"));
  return out;
}

/** Floor button: a low pedestal ring. Returned as two parts so the cap can change colour with state. */
export function buttonShapes(r: number): { base: Placed[]; cap: Placed[] } {
  return {
    base: [cyl(0, 0.05, 0, r, 0.1, 0x4a525c, "steel"), { shape: { type: "torus", radius: r * 0.92, tube: r * 0.07 }, at: [0, 0.1, 0], color: 0xe0b84c, material: "emissive" }],
    cap: [{ shape: { type: "cylinder", radius: r * 0.62, height: 0.14, radiusTop: r * 0.55 }, at: [0, 0.17, 0], color: 0xffffff, material: "plastic" }],
  };
}

/** Sliding gate door, centred. width runs along z, thick along x. Hazard chevrons on both faces. */
export function doorShapes(thick: number, height: number, width: number): Placed[] {
  const out: Placed[] = [bx(0, 0, 0, thick, height, width, 0xc2603a, "painted", thick * 0.2)];
  const n = Math.max(2, Math.round(width / 0.7));
  for (let i = 0; i < n; i++) for (const sx of [-1, 1]) out.push(bx(sx * (thick / 2 + 0.01), -height / 2 + height * 0.18, -width / 2 + (width * (i + 0.5)) / n, 0.03, height * 0.12, (width / n) * 0.5, 0xf2d04a, "painted"));
  out.push(bx(0, height / 2 - 0.06, 0, thick * 1.2, 0.12, width, 0x4a525c, "steel"));
  return out;
}

/** Wall section next to a gate: rounded concrete block with a cap. */
export function wallShapes(w: number, h: number, d: number): Placed[] {
  return [bx(0, 0, 0, w, h, d, 0x8f98a6, "concrete", Math.min(w, d) * 0.12), bx(0, h / 2 - 0.05, 0, w * 1.02, 0.12, d * 1.02, 0x6b7380, "concrete", 0.04)];
}

/** Checkpoint marker: post with a pennant. */
export function postShapes(height: number): Placed[] {
  return [cyl(0, height / 2, 0, 0.05, height, 0xb8c0c8, "aluminum"), { shape: { type: "wedge", size: [0.5, 0.3, 0.04] }, at: [0.28, height - 0.2, 0], color: 0xffffff, material: "plastic" }, { shape: { type: "sphere", radius: 0.09 }, at: [0, height, 0], color: 0xe0e4e8, material: "steel" }];
}

/** The scout: quad frame with four rotor discs. Rotors are listed last so a view can spin them. */
export function scoutShapes(): Placed[] {
  const out: Placed[] = [bx(0, 0, 0, 0.36, 0.12, 0.36, 0x7fd18b, "painted", 0.05), { shape: { type: "sphere", radius: 0.08, hemisphere: true }, at: [0.18, 0.04, 0], color: 0x16191e, material: "glass" }];
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { out.push(bx(dx * 0.17, 0.02, dz * 0.17, 0.34, 0.04, 0.05, 0x2f353d, "carbon")); }
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) out.push(cyl(dx * 0.34, 0.1, dz * 0.34, 0.17, 0.02, 0x9aa3ad, "glass"));
  return out;
}

/** Elevator cab: deck, rails and corner posts, open at the front (x+). Extents hh x hh in plan, 2.6 tall. */
export function cabShapes(hh: number): Placed[] {
  const out: Placed[] = [bx(0, -0.05, 0, hh * 2, 0.16, hh * 2, 0x7d8ba0, "steel", 0.04)];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) out.push(cyl(sx * (hh - 0.06), 1.3, sz * (hh - 0.06), 0.06, 2.6, 0x9aa6b8, "aluminum"));
  for (const sz of [-1, 1]) out.push(bx(0, 1.3, sz * hh, hh * 2, 2.4, 0.08, 0x9aa6b8, "glass", 0.03));
  out.push(bx(0, 2.62, 0, hh * 2, 0.1, hh * 2, 0x6b7a90, "steel", 0.04));
  return out;
}

/** A staircase rising toward +x: `w` long, `d` wide, `rise` tall, n treads with rounded noses, side stringers and a post at each end (kept below the landing so nothing pokes through the upper floor). */
export function stairShapes(w: number, d: number, rise: number, n = 10): Placed[] {
  const out: Placed[] = [];
  const tw = w / n;
  for (let i = 0; i < n; i++) { const hgt = ((i + 1) * rise) / n; out.push(bx(-w / 2 + tw * (i + 0.5), hgt / 2 - 0.02, 0, tw * 0.98, hgt, d * 0.9, i % 2 ? 0x8a8070 : 0x9a9080, "concrete", Math.min(0.06, tw * 0.2))); }
  for (const sz of [-1, 1]) {
    out.push({ shape: { type: "wedge", size: [w, rise, 0.12], flip: true }, at: [0, rise / 2, sz * d * 0.47], color: 0x5f6672, material: "steel" });
    out.push(cyl(w / 2 - 0.05, rise - 0.45, sz * d * 0.47, 0.04, 0.9, 0xb8c0c8, "aluminum"), cyl(-w / 2 + 0.05, 0.45, sz * d * 0.47, 0.04, 0.9, 0xb8c0c8, "aluminum"));
  }
  return out;
}

/** Conveyor bed: rounded bed, side rails and end rollers. The belt runs along z; `w` across x, `h` along z. */
export function conveyorShapes(w: number, h: number): Placed[] {
  const out: Placed[] = [bx(0, 0.06, 0, w, 0.12, h, 0x4a4630, "rubber", 0.03)];
  for (const sx of [-1, 1]) out.push(bx(sx * (w / 2 - 0.06), 0.16, 0, 0.12, 0.2, h, 0x8a929c, "steel", 0.03));
  for (const sz of [-1, 1]) out.push(cyl(0, 0.13, sz * (h / 2 - 0.12), 0.13, w - 0.24, 0x6b717b, "steel", "x"));
  return out;
}
