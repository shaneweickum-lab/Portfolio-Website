import { makeResult } from "../build";
import type { CalculationResult } from "../types";
import { reduceWith, POLICIES } from "../reduction";
import { ROWS, ordinalOf, groupOf, type RowId, type Rune } from "./rows";

export const RUNIC_VERSION = "1.0.0";
const SOURCES = ["barnes2012", "looijenga2003", "page2006"];

export interface RunicOptions {
  row: RowId;
  /** Optional modern reductions, shown after the raw total and labelled as modern interpretive practice. */
  reduce?: "none" | "digits" | "mod9" | "mod24";
}

export interface RuneBreakdown {
  rune: Rune;
  ordinal: number;
  ætt: string | null;
}

/** Runes with their ordinal value; characters outside the row are reported, never silently dropped. */
export function breakdown(runes: string[], row: RowId): { items: RuneBreakdown[]; unknown: string[] } {
  const r = ROWS[row];
  const items: RuneBreakdown[] = [], unknown: string[] = [];
  for (const ch of runes) {
    const o = ordinalOf(r, ch);
    if (o == null) { unknown.push(ch); continue; }
    items.push({ rune: r.runes[o - 1], ordinal: o, ætt: groupOf(r, o)?.name ?? null });
  }
  return { items, unknown };
}

export function runicResults(runes: string[], original: string, normalized: string, opts: RunicOptions): CalculationResult[] {
  const row = ROWS[opts.row];
  const { items, unknown } = breakdown(runes, opts.row);
  const method = `runic.${row.id}.ordinal`;
  const base = { tradition: "runic" as const, methodology: method, methodologyVersion: RUNIC_VERSION, sources: SOURCES };
  const inputs = { original, normalized, options: { row: row.id, reduce: opts.reduce ?? "none" } };
  const warnings = [
    ...unknown.map((u) => `"${u}" is not in the ${row.label} row and was left out.`),
    ...(row.variable ? ["The Futhorc inventory varies by source; this uses the 29-rune row of the Old English Rune Poem."] : []),
    ...(!row.verified ? ["Rune names, sound values and glosses in this row are conventional and still being verified against the cited sources."] : []),
  ];
  const assignments = items.map((x) => ({ unit: x.rune.char, value: x.ordinal, note: `${x.rune.name}, position ${x.ordinal} of ${row.runes.length}` }));
  const raw = items.reduce((t, x) => t + x.ordinal, 0);
  const out: CalculationResult[] = [];

  // 1. The ordinal sum. A plain historical-structural fact about the row's order; the *meaning* of the total is not.
  let chain = [raw];
  let label = "Ordinal sum";
  let formula = `Add the position of each rune in the ${row.label} row (1 to ${row.runes.length}).`;
  if (opts.reduce === "digits") { chain = reduceWith(raw, POLICIES.none).chain; formula += " Then add the digits until one remains (modern practice, not attested in runic sources)."; label = "Ordinal sum, digits reduced"; }
  else if (opts.reduce === "mod9") { chain = [raw, raw % 9 || (raw ? 9 : 0)]; formula += " Then take the remainder after dividing by 9 (modern practice, not attested in runic sources)."; label = "Ordinal sum, remainder of 9"; }
  else if (opts.reduce === "mod24" && row.runes.length) { const n = row.runes.length; chain = [raw, raw % n || (raw ? n : 0)]; formula += ` Then take the remainder after dividing by ${n}, to land on a single rune of the row (modern practice).`; label = `Ordinal sum, wrapped to the row (${n})`; }
  out.push(makeResult({ ...base, id: `runic.${row.id}.ordinal-sum`, label, formula, classification: opts.reduce && opts.reduce !== "none" ? "modern-esoteric" : "mathematical-fact" }, {
    inputs, assignments, rawTotal: raw, reductionChain: chain, warnings,
    intermediate: [{ label: "Runes counted", value: items.length }, { label: "Unreduced total", value: raw }],
  }));

  // 2. Frequency and repetition.
  const freq = new Map<string, number>();
  items.forEach((x) => freq.set(x.rune.char, (freq.get(x.rune.char) ?? 0) + 1));
  const sorted = Array.from(freq.entries()).sort((a, b) => b[1] - a[1]);
  const top = sorted.length ? sorted[0][1] : 0;
  const dominant = sorted.filter(([, n]) => n === top && top > 0).map(([c]) => c);
  out.push(makeResult({ ...base, id: `runic.${row.id}.frequency`, label: "Frequency and repeats", formula: "Count how often each rune appears. Runes tied for most frequent are all reported.", classification: "mathematical-fact" }, {
    inputs, rawTotal: items.length, reductionChain: [items.length], value: items.length, warnings: unknown.length ? warnings : [],
    intermediate: [
      ...sorted.map(([c, n]) => ({ label: `${c} ${row.runes.find((r) => r.char === c)?.name}`, value: n })),
      { label: "Most frequent", value: dominant.length ? dominant.join(" ") : "none" },
      { label: "Repeated runes", value: sorted.filter(([, n]) => n > 1).map(([c, n]) => `${c}×${n}`).join(" ") || "none" },
    ],
  }));

  // 3. Ætt distribution (only where the row has the documented 3 × 8 structure).
  if (row.groups) {
    const dist = row.groups.map((g) => ({ g, n: items.filter((x) => x.ætt === g.name).length }));
    out.push(makeResult({ ...base, id: `runic.${row.id}.aett`, label: "Ætt distribution", formula: "Count the runes that fall in each of the three groups of eight.", classification: "historically-documented" }, {
      inputs, rawTotal: items.length, reductionChain: [items.length], value: items.length,
      intermediate: dist.map(({ g, n }) => ({ label: g.name, value: n })),
      warnings: ["The grouping is documented; any meaning attached to a group is interpretation."],
    }));
  }
  return out;
}
