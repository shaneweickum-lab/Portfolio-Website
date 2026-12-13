import { makeResult } from "./build";
import type { CalculationResult } from "./types";

export const LOSHU_VERSION = "1.0.0";
/** The Lo Shu magic square, row by row. Every row, column and diagonal sums to 15 (a mathematical fact). */
export const LOSHU: number[][] = [[4, 9, 2], [3, 5, 7], [8, 1, 6]];
export const LOSHU_LINES: { name: string; cells: number[] }[] = [
  { name: "Top row", cells: [4, 9, 2] }, { name: "Middle row", cells: [3, 5, 7] }, { name: "Bottom row", cells: [8, 1, 6] },
  { name: "Left column", cells: [4, 3, 8] }, { name: "Centre column", cells: [9, 5, 1] }, { name: "Right column", cells: [2, 7, 6] },
  { name: "Diagonal 4–5–6", cells: [4, 5, 6] }, { name: "Diagonal 2–5–8", cells: [2, 5, 8] },
];

export function loShuGrid(y: number, m: number, d: number) {
  const digits = `${d}${m}${y}`.split("").map(Number).filter((n) => n > 0);
  const count: Record<number, number> = {};
  for (let i = 1; i <= 9; i++) count[i] = 0;
  digits.forEach((n) => count[n]++);
  const missing = Object.keys(count).map(Number).filter((n) => count[n] === 0);
  const lines = LOSHU_LINES.map((l) => ({ ...l, complete: l.cells.every((c) => count[c] > 0), present: l.cells.filter((c) => count[c] > 0).length }));
  return { digits, count, missing, lines };
}

export function loShuResult(y: number, m: number, d: number): CalculationResult {
  const g = loShuGrid(y, m, d);
  const date = `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  return makeResult({
    id: "loshu.grid", tradition: "loshu", methodology: "loshu.birth-date-grid", methodologyVersion: LOSHU_VERSION, label: "Lo Shu grid",
    formula: "Write the digits of the birth date (zeros ignored) into the cells of the Lo Shu square and count how often each appears.",
    sources: ["cammann1961"], classification: "traditional-belief",
  }, {
    inputs: { original: date, normalized: g.digits.join(""), options: {} },
    rawTotal: g.digits.length, reductionChain: [g.digits.length],
    intermediate: [
      ...Object.entries(g.count).map(([n, c]) => ({ label: `Digit ${n}`, value: c })),
      { label: "Missing digits", value: g.missing.join(", ") || "none" },
      { label: "Complete lines", value: g.lines.filter((l) => l.complete).map((l) => l.name).join(", ") || "none" },
    ],
    warnings: [
      "The square and its sums are mathematics (every line adds to 15). The legend of the square on a turtle's back is traditional. Modern birth-date grids, and what missing digits \"mean\", are later practice: the Codex shows the counts and lines, and leaves the reading to interpretation.",
    ],
  });
}
