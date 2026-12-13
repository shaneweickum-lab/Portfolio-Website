/**
 * Name normalisation shared by every letter-based tradition. Pure, deterministic, no I/O.
 */

/** Letters that Unicode does not decompose into a base letter plus a mark. Mapped by common convention. */
const SPECIAL: Record<string, string> = {
  "Ø": "O", "ø": "o", "Æ": "AE", "æ": "ae", "Œ": "OE", "œ": "oe", "Ł": "L", "ł": "l",
  "Þ": "TH", "þ": "th", "Ð": "D", "ð": "d", "Đ": "D", "đ": "d", "ß": "ss", "ı": "i", "Ħ": "H", "ħ": "h",
};

export function foldSpecialLetters(raw: string): string {
  return raw.replace(/[ØøÆæŒœŁłÞþÐðĐđßıĦħ]/g, (c) => SPECIAL[c] ?? c);
}

export interface NormalizeOptions {
  /** "split": O'Brien → O + BRIEN (the engine's long-standing behaviour). "join": O'Brien → OBRIEN. */
  apostrophe?: "split" | "join";
  hyphen?: "split" | "join";
}

export interface NormalizedName {
  /** Uppercase A–Z words. */
  words: string[];
  /** Characters that carry no value in these systems and were left out (digits, other scripts, symbols). */
  dropped: string[];
  /** Letters that were folded onto A–Z by convention (Ø → O, Þ → TH ...). */
  folded: string[];
  warnings: string[];
}

export function normalizeName(raw: string, opts: NormalizeOptions = {}): NormalizedName {
  const apostrophe = opts.apostrophe ?? "split";
  const hyphen = opts.hyphen ?? "split";
  const folded = Array.from(new Set(Array.from(raw).filter((c) => c in SPECIAL)));
  let s = foldSpecialLetters(raw).normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase();
  if (apostrophe === "join") s = s.replace(/['’‘`´]/g, "");
  if (hyphen === "join") s = s.replace(/[-‐‑–]/g, "");
  const dropped = Array.from(new Set(Array.from(s).filter((c) => !/[A-Z\s'’‘`´\-‐‑–]/.test(c))));
  const words = s.replace(/[^A-Z]+/g, " ").split(" ").filter(Boolean);
  const warnings: string[] = [];
  if (dropped.length) warnings.push(`Not counted (no value in this system): ${dropped.join(" ")}`);
  if (folded.length) warnings.push(`Folded onto the Latin alphabet by convention: ${folded.join(" ")}`);
  if (!words.length && raw.trim()) warnings.push("No Latin letters were found, so there is nothing to calculate.");
  return { words, dropped, folded, warnings };
}
