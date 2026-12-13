import { normalizeName, type NormalizeOptions } from "../text";
import type { RowId } from "./rows";

/**
 * Modern names are NOT historical runic spellings. This engine proposes an approximation, lists alternatives,
 * and lets the person correct every step. It models consonant digraphs and silent final e; it does not model
 * vowel length, stress or dialect, and says so.
 */

type Phoneme = string;

/** Which glyph(s) each phoneme becomes in each row. Missing = the row has no such sound. */
const MAP: Record<RowId, Record<Phoneme, string[]>> = {
  elder: { f: ["ᚠ"], u: ["ᚢ"], th: ["ᚦ"], a: ["ᚨ"], r: ["ᚱ"], k: ["ᚲ"], g: ["ᚷ"], w: ["ᚹ"], h: ["ᚺ"], n: ["ᚾ"], i: ["ᛁ"], j: ["ᛃ"], p: ["ᛈ"], z: ["ᛉ"], s: ["ᛊ"], t: ["ᛏ"], b: ["ᛒ"], e: ["ᛖ"], m: ["ᛗ"], l: ["ᛚ"], ng: ["ᛜ"], d: ["ᛞ"], o: ["ᛟ"] },
  younger: { f: ["ᚠ"], u: ["ᚢ"], th: ["ᚦ"], a: ["ᛅ"], r: ["ᚱ"], k: ["ᚴ"], g: ["ᚴ"], w: ["ᚢ"], h: ["ᚼ"], n: ["ᚾ"], i: ["ᛁ"], j: ["ᛁ"], p: ["ᛒ"], z: ["ᛋ"], s: ["ᛋ"], t: ["ᛏ"], b: ["ᛒ"], e: ["ᛁ"], m: ["ᛘ"], l: ["ᛚ"], ng: ["ᚾ", "ᚴ"], d: ["ᛏ"], o: ["ᚬ"] },
  futhorc: { f: ["ᚠ"], u: ["ᚢ"], th: ["ᚦ"], a: ["ᚪ"], r: ["ᚱ"], k: ["ᚳ"], g: ["ᚷ"], w: ["ᚹ"], h: ["ᚻ"], n: ["ᚾ"], i: ["ᛁ"], j: ["ᛄ"], p: ["ᛈ"], z: ["ᛋ"], s: ["ᛋ"], t: ["ᛏ"], b: ["ᛒ"], e: ["ᛖ"], m: ["ᛗ"], l: ["ᛚ"], ng: ["ᛝ"], d: ["ᛞ"], o: ["ᚩ"] },
};

export interface Candidate { runes: string[]; reason: string }
export interface Unit {
  /** The letters of the name this unit stands for. */
  text: string;
  /** The sound (or "silent") the engine read them as. */
  phoneme: string;
  options: Candidate[];
  note?: string;
}

export interface Transliteration {
  original: string;
  normalized: string;
  rowId: RowId;
  mode: "phonetic" | "orthographic";
  /** The phonetic reading, e.g. "sh · a · n · (e)". */
  reading: string;
  units: Unit[];
  warnings: string[];
  approximation: true;
}

const VOWELS = new Set(["A", "E", "I", "O", "U"]);
const isV = (c: string | undefined) => !!c && VOWELS.has(c);

const sounds = (row: RowId, ph: Phoneme): string[] | null => {
  if (ph === "silent") return [];
  const seq = ph.split("+").flatMap((p) => MAP[row][p] ?? [null as unknown as string]);
  return seq.includes(null as unknown as string) ? null : seq;
};

function cand(row: RowId, ph: Phoneme, reason: string): Candidate | null {
  const runes = sounds(row, ph);
  return runes ? { runes, reason } : null;
}

/** Candidate list for one unit: the first is the engine's choice, the rest are alternatives. Runes the row lacks are skipped. */
function options(row: RowId, list: [Phoneme, string][]): Candidate[] {
  const seen = new Set<string>();
  return list.map(([ph, why]) => cand(row, ph, why)).filter((c): c is Candidate => !!c).filter((c) => {
    const k = c.runes.join("");
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

const DIGRAPHS: [string, Phoneme, [Phoneme, string][]][] = [
  ["TH", "th", [["th", "th → the rune for þ"], ["t+h", "t then h, spelling it out"]]],
  ["NG", "ng", [["ng", "ng → the rune for /ŋ/"], ["n+g", "n then g, spelling it out"]]],
  ["CH", "ch", [["k", "ch → k (no rune for /tʃ/; approximate)"], ["s", "ch → s (as in French names)"], ["t+s", "ch → t + s (approximates /tʃ/)"]]],
  ["SH", "sh", [["s", "sh → s (no rune for /ʃ/; approximate)"], ["s+h", "s then h"]]],
  ["PH", "f", [["f", "ph → f"], ["p+h", "p then h"]]],
  ["CK", "k", [["k", "ck → k"]]],
  ["QU", "k+w", [["k+w", "qu → k + w"]]],
  ["WH", "w", [["w", "wh → w"], ["w+h", "w then h"]]],
];

export function transliterate(
  raw: string,
  rowId: RowId,
  opts: { mode?: "phonetic" | "orthographic"; digraphs?: boolean } & NormalizeOptions = {}
): Transliteration {
  const mode = opts.mode ?? "phonetic";
  const useDigraphs = opts.digraphs ?? true;
  const norm = normalizeName(raw, opts);
  const units: Unit[] = [];
  const warnings = [...norm.warnings];
  const lacks = new Set<string>();

  norm.words.forEach((word, wi) => {
    if (wi > 0) units.push({ text: " ", phoneme: "space", options: [{ runes: ["·"], reason: "word divider" }] });
    let i = 0;
    while (i < word.length) {
      const c = word[i], rest = word.slice(i);
      const push = (text: string, phoneme: string, list: [Phoneme, string][], note?: string) => {
        const o = options(rowId, list);
        if (!o.length) { lacks.add(text); units.push({ text, phoneme, options: [{ runes: [], reason: `The ${rowId === "elder" ? "Elder Futhark" : rowId === "younger" ? "Younger Futhark" : "Futhorc"} has no rune for this; choose one manually or leave it out.` }], note }); }
        else units.push({ text, phoneme, options: o, note });
        i += text.length;
      };

      // Digraphs (consonant clusters read as one sound).
      const dg = useDigraphs ? DIGRAPHS.find(([g]) => rest.startsWith(g) && !(g === "NG" && isV(word[i + 2]) && mode === "phonetic" && word[i + 2] !== undefined && false)) : undefined;
      if (dg && (mode === "phonetic" || dg[0] === "TH" || dg[0] === "NG")) { push(dg[0], dg[1], dg[2]); continue; }

      // Silent word-initial clusters (phonetic only): kn-, wr-, gn-.
      if (mode === "phonetic" && i === 0 && (rest.startsWith("KN") || rest.startsWith("GN") || rest.startsWith("WR"))) {
        const silent = c;
        units.push({ text: silent, phoneme: "silent", options: [{ runes: [], reason: `Initial ${rest.slice(0, 2)} is pronounced without the ${silent}` }, ...(options(rowId, [[silent.toLowerCase(), `${silent}, written out`]]))], note: "silent in English" });
        i += 1;
        continue;
      }

      // Doubled consonants read as one sound; the doubled spelling stays as an alternative.
      if (mode === "phonetic" && !isV(c) && word[i + 1] === c && c !== "C") {
        const base = options(rowId, [[c.toLowerCase(), `${c}${c} → one rune`]])[0];
        const both = base ? { runes: [...base.runes, ...base.runes], reason: `${c}${c} spelled out` } : null;
        if (base) { units.push({ text: c + c, phoneme: c.toLowerCase(), options: both ? [base, both] : [base] }); i += 2; continue; }
      }

      // Silent final E after a consonant (phonetic, longer words).
      if (mode === "phonetic" && c === "E" && i === word.length - 1 && i >= 2 && !isV(word[i - 1])) {
        const keep = options(rowId, [["e", "e kept"]]);
        units.push({ text: "E", phoneme: "silent", options: [{ runes: [], reason: "final e is usually silent" }, ...keep], note: "silent in English" });
        i += 1;
        continue;
      }

      switch (c) {
        case "C": {
          const soft = mode === "phonetic" && "EIY".includes(word[i + 1] ?? "");
          push(c, soft ? "s" : "k", soft ? [["s", "soft c → s"], ["k", "hard c → k"]] : [["k", "c → k"], ["s", "c → s"]]); break;
        }
        case "Q": push(c, "k+w", [["k+w", "q → k + w"], ["k", "q → k"]]); break;
        case "X": push(c, "k+s", [["k+s", "x → k + s"]]); break;
        case "V": push(c, "f", [["f", "v → f (the voiced sound was a variant of f)"], ["w", "v → w"], ["u", "v → u"]]); break;
        case "Z": push(c, "z", [["z", "z → z"], ["s", "z → s"]]); break;
        case "J": push(c, "j", [["j", "j → the rune for /j/ (approximate: English j is /dʒ/)"], ["d+j", "d + j"]]); break;
        case "G": push(c, "g", [["g", "g → g"], ["j", "soft g → j"]]); break;
        case "Y": {
          const vowel = !isV(word[i - 1]) && !isV(word[i + 1]);
          push(c, vowel ? "i" : "j", vowel ? [["i", "y as a vowel → i"], ["j", "y → j"]] : [["j", "y as a consonant → j"], ["i", "y → i"]]);
          break;
        }
        default: {
          const ph = c.toLowerCase();
          if (MAP.elder[ph] || "aeiou".includes(ph)) push(c, ph, [[ph, `${c} → ${ph}`]]);
          else push(c, ph, [[ph, `${c}`]]);
        }
      }
    }
  });

  if (lacks.size) warnings.push(`This rune row has no rune for: ${Array.from(lacks).join(" ")}.`);
  if (rowId === "younger") warnings.push("The Younger Futhark has few runes, so several letters share one rune (for example d/t and b/p). That is how the alphabet worked.");
  warnings.push("A modern name is not a historical runic spelling. This is an approximation; correct any step you disagree with.");
  const reading = units.map((u) => (u.phoneme === "space" ? "/" : u.phoneme === "silent" ? `(${u.text.toLowerCase()})` : u.phoneme)).join(" ");
  return { original: raw, normalized: norm.words.join(" "), rowId, mode, reading, units, warnings, approximation: true };
}

/** The rune sequence for the chosen candidate of every unit (word dividers are removed). */
export function resolveRunes(t: Transliteration, choices: Record<number, number> = {}): string[] {
  return t.units.flatMap((u, i) => (u.phoneme === "space" ? [] : u.options[Math.min(choices[i] ?? 0, u.options.length - 1)]?.runes ?? []));
}

/** Manually typed or pasted runes: keeps only those that belong to the row. */
export function parseRunes(input: string, rowGlyphs: string[]): { runes: string[]; ignored: string[] } {
  const set = new Set(rowGlyphs);
  const runes: string[] = [], ignored: string[] = [];
  for (const ch of Array.from(input)) { if (set.has(ch)) runes.push(ch); else if (ch.trim() && ch !== "·") ignored.push(ch); }
  return { runes, ignored };
}
