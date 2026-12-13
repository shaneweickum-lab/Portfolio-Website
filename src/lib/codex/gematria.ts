import { makeResult } from "./build";
import type { CalculationResult } from "./types";
import { POLICIES, reduceWith } from "./reduction";

export const GEMATRIA_VERSION = "1.0.0";

/** Standard values (mispar hechrachi). Final forms share the value of their base letter here. */
const BASE: [string, string, number][] = [
  ["א", "Alef", 1], ["ב", "Bet", 2], ["ג", "Gimel", 3], ["ד", "Dalet", 4], ["ה", "He", 5], ["ו", "Vav", 6], ["ז", "Zayin", 7],
  ["ח", "Het", 8], ["ט", "Tet", 9], ["י", "Yod", 10], ["כ", "Kaf", 20], ["ל", "Lamed", 30], ["מ", "Mem", 40], ["נ", "Nun", 50],
  ["ס", "Samekh", 60], ["ע", "Ayin", 70], ["פ", "Pe", 80], ["צ", "Tsadi", 90], ["ק", "Qof", 100], ["ר", "Resh", 200],
  ["ש", "Shin", 300], ["ת", "Tav", 400],
];
const FINALS: Record<string, { base: string; name: string; gadol: number }> = {
  "ך": { base: "כ", name: "Final Kaf", gadol: 500 }, "ם": { base: "מ", name: "Final Mem", gadol: 600 },
  "ן": { base: "נ", name: "Final Nun", gadol: 700 }, "ף": { base: "פ", name: "Final Pe", gadol: 800 },
  "ץ": { base: "צ", name: "Final Tsadi", gadol: 900 },
};
export const HEBREW_LETTERS = BASE.map(([c, name, v]) => ({ char: c, name, value: v }));
export const HEBREW_FINALS = Object.entries(FINALS).map(([c, f]) => ({ char: c, ...f }));

export type GematriaMethod = "standard" | "gadol" | "katan" | "siduri";
export const METHOD_LABEL: Record<GematriaMethod, string> = {
  standard: "Standard (mispar hechrachi)",
  gadol: "Large (mispar gadol): final forms 500–900",
  katan: "Small (mispar katan): zeros dropped",
  siduri: "Ordinal (mispar siduri): position 1–22",
};

const valueOf = (ch: string, m: GematriaMethod): { v: number; note: string } | null => {
  const fin = FINALS[ch];
  const baseCh = fin ? fin.base : ch;
  const i = BASE.findIndex(([c]) => c === baseCh);
  if (i < 0) return null;
  const std = BASE[i][2];
  switch (m) {
    case "standard": return { v: std, note: fin ? `${fin.name}, counted as ${BASE[i][1]}` : BASE[i][1] };
    case "gadol": return { v: fin ? fin.gadol : std, note: fin ? fin.name : BASE[i][1] };
    case "katan": { const d = Number(String(std)[0]); return { v: d, note: `${BASE[i][1]} (${std}) → ${d}` }; }
    case "siduri": return { v: i + 1, note: `${BASE[i][1]}, position ${i + 1}` };
  }
};

/** Keeps Hebrew letters only (points and cantillation marks are removed; anything else is reported). */
export function cleanHebrew(raw: string): { letters: string[]; ignored: string[] } {
  const letters: string[] = [], ignored: string[] = [];
  for (const ch of Array.from(raw.normalize("NFD"))) {
    if (/[֑-ׇ]/.test(ch)) continue; // niqqud and cantillation
    if (valueOf(ch, "standard")) letters.push(ch);
    else if (ch.trim() && ch !== "־") ignored.push(ch);
  }
  return { letters, ignored };
}

export function gematria(raw: string, method: GematriaMethod = "standard"): CalculationResult {
  const { letters, ignored } = cleanHebrew(raw);
  const assignments = letters.map((l) => { const x = valueOf(l, method)!; return { unit: l, value: x.v, note: x.note }; });
  const total = assignments.reduce((t, a) => t + a.value, 0);
  const red = reduceWith(total, POLICIES.none);
  return makeResult({
    id: `gematria.${method}`, tradition: "gematria", methodology: `gematria.${method}`, methodologyVersion: GEMATRIA_VERSION,
    label: METHOD_LABEL[method], classification: method === "standard" ? "historically-documented" : "traditional-belief",
    formula: method === "siduri" ? "Add each letter's position in the alphabet (1 to 22)." : method === "katan" ? "Reduce each letter's value to a single digit by dropping its zeros, then add." : "Add the traditional numeric value of each letter.",
    sources: ["scholem1974"],
  }, {
    inputs: { original: raw, normalized: letters.join(""), options: { method } },
    assignments, rawTotal: total, reductionChain: total ? red.chain : [0],
    warnings: [
      ...(ignored.length ? [`Left out (not Hebrew letters): ${ignored.join(" ")}`] : []),
      "The letters-as-numbers system is documented. Which values are read as meaningful, and how, is interpretation that differs between traditions.",
    ],
  });
}
