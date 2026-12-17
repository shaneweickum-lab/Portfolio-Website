/** Graphics tiers. These change how the scene is drawn and nothing else: no simulation input depends on them. */
export type Quality = "low" | "medium" | "high";
export const QUALITIES: Quality[] = ["low", "medium", "high"];

export interface RenderSettings { pixelRatioCap: number; antialias: boolean; fog: boolean; /** sculpted-geometry detail 1..3 (vertex counts and decorative parts only) */ detail: 1 | 2 | 3 }

export const RENDER_SETTINGS: Record<Quality, RenderSettings> = {
  low: { pixelRatioCap: 1, antialias: false, fog: false, detail: 1 },
  medium: { pixelRatioCap: 1.5, antialias: true, fog: true, detail: 2 },
  high: { pixelRatioCap: 2, antialias: true, fog: true, detail: 3 },
};

export const isQuality = (v: unknown): v is Quality => v === "low" || v === "medium" || v === "high";
