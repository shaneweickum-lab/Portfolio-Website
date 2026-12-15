// Custom spreads: validation and layout maths shared by the editor (browser) and the server.
import { CARD_H, SPREAD_BY_ID, type Spread, type SpreadPosition } from "@/data/spreads";

export const MAX_CARDS = 12;
export const MAX_CUSTOM_SPREADS = 30;
export const MAX_NAME = 60;
export const MAX_BLURB = 300;
export const MAX_LABEL = 40;
export const MAX_HINT = 200;
export const STEP = 0.25;
/** The editor canvas, in card widths. Cards are kept inside it. */
export const CANVAS_W = 8;
export const CANVAS_H = 7;
export const CUSTOM_ID_RE = /^custom:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export const COMMUNITY_ID_RE = /^community:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
export const MAX_PENDING_SUBMISSIONS = 3;
export const MAX_NOTE = 500;

const snap = (v: number) => Math.round(v / STEP) * STEP;
const r2 = (v: number) => Math.round(v * 100) / 100;
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/** Two cards that are both lying normally may not overlap. */
export function overlaps(a: SpreadPosition, b: SpreadPosition) {
  return Math.abs(a.x - b.x) < 1 - 1e-9 && Math.abs(a.y - b.y) < CARD_H - 1e-9;
}

/** Builds a full Spread from positions already at the origin. */
export function layout(id: string, name: string, blurb: string, positions: SpreadPosition[]): Spread {
  const width = Math.max(1, ...positions.map((p) => p.x + 1));
  const height = Math.max(CARD_H, ...positions.map((p) => p.y + CARD_H));
  return { id, name, blurb, width: r2(width), height: r2(height), maxRem: Math.min(30, Math.max(9, Math.round(width * 7))), positions };
}

export function cleanSpreadDef(body: unknown):
  | { ok: true; value: { name: string; blurb: string; positions: SpreadPosition[] } }
  | { ok: false; error: string } {
  if (!isObj(body)) return { ok: false, error: "Invalid request" };
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const blurb = typeof body.blurb === "string" ? body.blurb.trim() : "";
  if (!name) return { ok: false, error: "Give your spread a name" };
  if (name.length > MAX_NAME) return { ok: false, error: `The name can be up to ${MAX_NAME} characters` };
  if (blurb.length > MAX_BLURB) return { ok: false, error: `The description can be up to ${MAX_BLURB} characters` };
  if (!Array.isArray(body.positions) || body.positions.length < 1) return { ok: false, error: "Add at least one card" };
  if (body.positions.length > MAX_CARDS) return { ok: false, error: `A spread can have up to ${MAX_CARDS} cards` };

  const raw: SpreadPosition[] = [];
  for (const [i, p] of (body.positions as unknown[]).entries()) {
    if (!isObj(p)) return { ok: false, error: "Invalid card" };
    const x = Number(p.x), y = Number(p.y);
    if (!Number.isFinite(x) || !Number.isFinite(y) || Math.abs(x) > 100 || Math.abs(y) > 100) return { ok: false, error: `Card ${i + 1} is in an invalid place` };
    const label = typeof p.label === "string" ? p.label.trim() : "";
    const hint = typeof p.hint === "string" ? p.hint.trim() : "";
    if (!label) return { ok: false, error: `Give card ${i + 1} a meaning (for example "The past")` };
    if (label.length > MAX_LABEL) return { ok: false, error: `Card ${i + 1}'s meaning can be up to ${MAX_LABEL} characters` };
    if (hint.length > MAX_HINT) return { ok: false, error: `Card ${i + 1}'s hint can be up to ${MAX_HINT} characters` };
    raw.push({ label, hint, x: snap(x), y: snap(y), ...(p.crossed === true ? { crossed: true } : {}) });
  }
  const minX = Math.min(...raw.map((p) => p.x)), minY = Math.min(...raw.map((p) => p.y));
  const positions = raw.map((p) => ({ ...p, x: r2(p.x - minX), y: r2(p.y - minY) }));
  if (Math.max(...positions.map((p) => p.x)) > CANVAS_W - 1 + 1e-9 || Math.max(...positions.map((p) => p.y)) > CANVAS_H - CARD_H + 1e-9) {
    return { ok: false, error: "The cards are spread too far apart. Bring them closer together." };
  }
  for (let i = 0; i < positions.length; i++) {
    for (let j = i + 1; j < positions.length; j++) {
      const a = positions[i], b = positions[j];
      if (!overlaps(a, b)) continue;
      // A crossing card is meant to lie over exactly one ordinary card.
      if (!!a.crossed !== !!b.crossed) continue;
      return { ok: false, error: `Cards ${i + 1} and ${j + 1} are on top of each other` };
    }
  }
  for (const [i, p] of positions.entries()) {
    if (p.crossed && !positions.some((q, j) => j !== i && !q.crossed && overlaps(p, q))) return { ok: false, error: `Card ${i + 1} is marked as crossing, but it does not lie over another card` };
  }
  return { ok: true, value: { name, blurb, positions } };
}

/** The layout a reading or invitation uses: its own saved copy for a custom spread, or the built-in one. */
export function spreadOf(row: { spread: string; spread_def?: Spread | null }): Spread | undefined {
  return row.spread_def ?? SPREAD_BY_ID[row.spread];
}
