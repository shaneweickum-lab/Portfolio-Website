/**
 * Stylised visual materials. These are look-only: a material carries no mass, friction, strength or cost, and the
 * simulation never reads this file. Colours are baked into vertex colours so a whole robot part is one draw call.
 */
export type MaterialId =
  | "painted" | "brushed" | "aluminum" | "steel" | "rubber" | "plastic" | "glass" | "carbon"
  | "concrete" | "wood" | "soil" | "sand" | "stone" | "water" | "ice" | "vegetation" | "emissive";

export interface VisualMaterial { id: MaterialId; /** brightness multiplier applied to the base colour */ tone: number; /** extra lift toward white (sheen) */ sheen: number; /** drawn unlit-bright, for indicator lights */ glow: boolean }
export const MATERIALS: Record<MaterialId, VisualMaterial> = {
  painted: { id: "painted", tone: 1, sheen: 0.04, glow: false },
  brushed: { id: "brushed", tone: 1.08, sheen: 0.12, glow: false },
  aluminum: { id: "aluminum", tone: 1.15, sheen: 0.16, glow: false },
  steel: { id: "steel", tone: 0.9, sheen: 0.1, glow: false },
  rubber: { id: "rubber", tone: 0.7, sheen: 0, glow: false },
  plastic: { id: "plastic", tone: 1, sheen: 0.06, glow: false },
  glass: { id: "glass", tone: 0.8, sheen: 0.25, glow: false },
  carbon: { id: "carbon", tone: 0.55, sheen: 0.05, glow: false },
  concrete: { id: "concrete", tone: 0.95, sheen: 0, glow: false },
  wood: { id: "wood", tone: 1, sheen: 0, glow: false },
  soil: { id: "soil", tone: 0.85, sheen: 0, glow: false },
  sand: { id: "sand", tone: 1.1, sheen: 0, glow: false },
  stone: { id: "stone", tone: 0.9, sheen: 0, glow: false },
  water: { id: "water", tone: 1, sheen: 0.2, glow: false },
  ice: { id: "ice", tone: 1.1, sheen: 0.3, glow: false },
  vegetation: { id: "vegetation", tone: 0.95, sheen: 0, glow: false },
  emissive: { id: "emissive", tone: 1.25, sheen: 0.3, glow: true },
};

/** Apply a material to a 0xRRGGBB colour, returning linear-ish 0..1 channels. */
export function shade(hex: number, id: MaterialId): [number, number, number] {
  const m = MATERIALS[id];
  const ch = (s: number) => Math.min(1, (((hex >> s) & 255) / 255) * m.tone + m.sheen);
  return [ch(16), ch(8), ch(0)];
}

/** Cosmetic paint only. Applying it must never touch stats; see tests. */
export interface Livery { primary?: number; accent?: number }
