import { CHALDEAN } from "../numerology";
import { makeResult } from "./build";
import { normalizeName, type NormalizeOptions } from "./text";
import { POLICIES, reduceWith } from "./reduction";
import type { CalculationResult } from "./types";

export const CHALDEAN_METHOD = "chaldean.cheiro-compound";
export const CHALDEAN_VERSION = "1.0.0";

/**
 * "Chaldean" numerology is a modern system. Mesopotamian (Chaldean, Babylonian) civilisation is documented
 * for its mathematics and astronomy, but the English-letter table below is NOT attested there: it is a
 * 20th-century table popularised by Cheiro. The Codex says so wherever the system appears.
 *
 * Traditional practice reads the whole name as one compound number (10-52), then its single-digit root, and
 * does not treat 11, 22 and 33 as masters. Nothing in this engine ever reduces a result silently.
 */
const BASE = {
  tradition: "chaldean" as const,
  methodology: CHALDEAN_METHOD,
  methodologyVersion: CHALDEAN_VERSION,
  sources: ["cheiro1926", "robson2008"],
  classification: "modern-esoteric" as const,
};

const NOTE = "Modern system: the letter table is not attested in ancient Mesopotamia.";

export function chaldeanName(raw: string, label = "Name number", opts: NormalizeOptions = {}): CalculationResult {
  const norm = normalizeName(raw, opts);
  const letters = norm.words.join("").split("");
  const assignments = letters.map((l) => ({ unit: l, value: CHALDEAN[l] ?? 0, note: "Cheiro table" }));
  const total = assignments.reduce((t, a) => t + a.value, 0);
  const red = reduceWith(total, POLICIES.none);
  return makeResult({ ...BASE, id: "chaldean.name", label,
    formula: "Add every letter of the whole name (all words together) using the Chaldean table, which gives no letter the value 9. The total is the compound number; its digits are added down to the root." }, {
    inputs: { original: raw, normalized: norm.words.join(" "), options: { letterTable: "Cheiro (no 9)", masterPolicy: POLICIES.none.id, apostrophe: opts.apostrophe ?? "split", hyphen: opts.hyphen ?? "split" } },
    assignments,
    intermediate: norm.words.map((w) => ({ label: w, value: w.split("").reduce((t, l) => t + (CHALDEAN[l] ?? 0), 0) })),
    rawTotal: total, reductionChain: red.chain, master: null, compound: total > 9 ? total : null,
    warnings: [...norm.warnings, NOTE,
      ...(total > 52 ? ["Compound numbers above 52 have no traditional reading; only the root is read."] : [])],
  });
}

/** The day of birth, reduced; with the whole date's "destiny" compound alongside. */
export function chaldeanBirth(y: number, m: number, d: number): CalculationResult[] {
  const inputs = { original: `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`, normalized: `${y}-${m}-${d}`, options: { masterPolicy: POLICIES.none.id } };
  const bn = reduceWith(d, POLICIES.none);
  const digits = `${y}${m}${d}`.split("").reduce((t, x) => t + Number(x), 0);
  const dn = reduceWith(digits, POLICIES.none);
  return [
    makeResult({ ...BASE, id: "chaldean.birth", label: "Birth number", formula: "The day of the month, reduced to a single digit." }, {
      inputs, rawTotal: d, reductionChain: bn.chain, compound: d > 9 ? d : null, warnings: [NOTE] }),
    makeResult({ ...BASE, id: "chaldean.destiny", label: "Destiny number", formula: "Every digit of the full date of birth added together; the total is the compound, its digits are added to the root." }, {
      inputs, rawTotal: digits, reductionChain: dn.chain, compound: digits > 9 ? digits : null, warnings: [NOTE] }),
  ];
}

/** Several candidate names side by side (birth, current, professional, business, pen name...). */
export function compareChaldean(names: { label: string; name: string }[]): CalculationResult[] {
  return names.filter((n) => n.name.trim()).map((n) => chaldeanName(n.name, n.label));
}
