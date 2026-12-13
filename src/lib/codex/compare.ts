import { pythagoreanProfile } from "./pythagorean";
import { chaldeanName } from "./chaldean";
import { runicResults } from "./runic/calculate";
import { transliterate, resolveRunes } from "./runic/transliterate";
import { gematria } from "./gematria";
import { loShuResult } from "./loshu";
import type { CalculationResult } from "./types";

export interface Comparison { name: string; rows: { tradition: string; result: CalculationResult }[]; note: string }

/**
 * Side by side, never merged: each tradition keeps its own method, and the numbers are not averaged or
 * reconciled. A difference between traditions is a difference of method, not an error.
 */
export function compareTraditions(name: string, birth?: { y: number; m: number; d: number }, hebrew?: string): Comparison {
  const rows: Comparison["rows"] = [];
  const py = pythagoreanProfile(name, birth ?? { y: 2000, m: 1, d: 1 });
  rows.push({ tradition: "Pythagorean", result: py.find((r) => r.id === "pythagorean.expression")! });
  rows.push({ tradition: "Chaldean", result: chaldeanName(name) });
  const t = transliterate(name, "elder");
  const runes = resolveRunes(t);
  if (runes.length) rows.push({ tradition: "Elder Futhark", result: runicResults(runes, name, t.normalized, { row: "elder" })[0] });
  if (hebrew?.trim()) rows.push({ tradition: "Hebrew gematria", result: gematria(hebrew) });
  if (birth) rows.push({ tradition: "Lo Shu", result: loShuResult(birth.y, birth.m, birth.d) });
  return { name, rows, note: "Each row is calculated under its own rules. The numbers are not meant to agree, and are never combined." };
}
