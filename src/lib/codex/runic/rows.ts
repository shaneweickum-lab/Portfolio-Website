/**
 * Rune rows. The three inventories are DIFFERENT alphabets with different histories, and are never treated as
 * interchangeable. Rune names for the Elder Futhark are scholarly reconstructions (Proto-Germanic forms) from
 * much later rune poems; glosses are conventional and several are disputed. Everything here is flagged
 * `verified: false` until it has been checked against the runological sources in docs/codex/BIBLIOGRAPHY.md.
 */

export type RowId = "elder" | "younger" | "futhorc";

export interface Rune {
  /** The glyph, which is also the rune's id within its row. */
  char: string;
  name: string;
  /** Conventional sound value(s), as commonly given. Approximate: phonemes are reconstructed. */
  sound: string;
  /** Conventional gloss of the name. */
  gloss: string;
  disputed?: boolean;
}

export interface RuneRow {
  id: RowId;
  label: string;
  runes: Rune[];
  /** Index ranges [from, to] (1-based, inclusive) of documented sub-groups, or null where none is applied. */
  groups: { name: string; from: number; to: number }[] | null;
  period: string;
  region: string;
  summary: string;
  /** True where the inventory differs between inscriptions and sources. */
  variable: boolean;
  /** Why the groups apply (or do not apply) to this row. */
  groupsNote: string;
  sources: string[];
  verified: boolean;
}

const R = (char: string, name: string, sound: string, gloss: string, disputed = false): Rune => ({ char, name, sound, gloss, disputed });

export const ELDER: RuneRow = {
  id: "elder",
  label: "Elder Futhark",
  period: "c. 150 – c. 700 CE",
  region: "Continental Germanic and Scandinavian inscriptions",
  summary: "The oldest runic alphabet, of 24 runes, used in the earliest inscriptions. Its rune names are reconstructed.",
  variable: false,
  groups: [
    { name: "Freyr's ætt", from: 1, to: 8 },
    { name: "Hagal's ætt", from: 9, to: 16 },
    { name: "Tyr's ætt", from: 17, to: 24 },
  ],
  groupsNote: "The division into three groups of eight is documented on full-row inscriptions. The ætt names (after the first rune of each) are a later convention.",
  sources: ["barnes2012", "looijenga2003", "antonsen1975"],
  verified: false,
  runes: [
    R("ᚠ", "Fehu", "f", "cattle, wealth"), R("ᚢ", "Uruz", "u", "aurochs"), R("ᚦ", "Thurisaz", "þ", "giant (or thorn)"),
    R("ᚨ", "Ansuz", "a", "a god"), R("ᚱ", "Raidho", "r", "ride, journey"), R("ᚲ", "Kenaz", "k", "torch (disputed)", true),
    R("ᚷ", "Gebo", "g", "gift"), R("ᚹ", "Wunjo", "w", "joy"), R("ᚺ", "Hagalaz", "h", "hail"),
    R("ᚾ", "Nauthiz", "n", "need, constraint"), R("ᛁ", "Isa", "i", "ice"), R("ᛃ", "Jera", "j", "year, harvest"),
    R("ᛇ", "Eihwaz", "ï (uncertain)", "yew (uncertain)", true), R("ᛈ", "Perthro", "p", "uncertain", true),
    R("ᛉ", "Algiz", "z", "uncertain: elk-sedge or protection", true), R("ᛊ", "Sowilo", "s", "sun"),
    R("ᛏ", "Tiwaz", "t", "the god Tiw / Tyr"), R("ᛒ", "Berkano", "b", "birch"), R("ᛖ", "Ehwaz", "e", "horse"),
    R("ᛗ", "Mannaz", "m", "human being"), R("ᛚ", "Laguz", "l", "water, lake"), R("ᛜ", "Ingwaz", "ŋ", "the god Ing"),
    R("ᛞ", "Dagaz", "d", "day"), R("ᛟ", "Othala", "o", "inherited estate"),
  ],
};

export const YOUNGER: RuneRow = {
  id: "younger",
  label: "Younger Futhark",
  period: "c. 800 – c. 1100 CE and later",
  region: "Viking Age Scandinavia",
  summary: "A reduced row of 16 runes (long-branch forms shown), so each rune stands for several sounds. Used throughout the Viking Age.",
  variable: false,
  groups: null,
  groupsNote: "The three-by-eight structure of the Elder Futhark does NOT apply. Cipher-rune practice grouped this row differently (6, 5 and 5); the Codex does not apply ætt analysis here by default.",
  sources: ["barnes2012", "page2006"],
  verified: false,
  runes: [
    R("ᚠ", "Fé", "f", "wealth, cattle"), R("ᚢ", "Úr", "u, o, v, y", "slag or drizzle (or aurochs)", true), R("ᚦ", "Þurs", "þ, ð", "giant"),
    R("ᚬ", "Óss", "o, ą (nasal)", "a god (or river mouth)"), R("ᚱ", "Reið", "r", "ride"), R("ᚴ", "Kaun", "k, g", "ulcer"),
    R("ᚼ", "Hagall", "h", "hail"), R("ᚾ", "Nauðr", "n", "need"), R("ᛁ", "Íss", "i, e, j", "ice"),
    R("ᛅ", "Ár", "a, æ", "plenty, year"), R("ᛋ", "Sól", "s, z", "sun"), R("ᛏ", "Týr", "t, d", "the god Týr"),
    R("ᛒ", "Bjarkan", "b, p", "birch twig"), R("ᛘ", "Maðr", "m", "man"), R("ᛚ", "Lǫgr", "l", "water"), R("ᛦ", "Yr", "R (ʀ)", "yew (disputed)", true),
  ],
};

export const FUTHORC: RuneRow = {
  id: "futhorc",
  label: "Anglo-Saxon Futhorc",
  period: "c. 5th – 11th century CE",
  region: "Anglo-Saxon England and Frisia",
  summary: "The Old English rune row, which grew from 24 to as many as 33 runes. The 29-rune row of the Old English Rune Poem is used here; inscriptions use other inventories.",
  variable: true,
  groups: null,
  groupsNote: "The Futhorc's inventory varies between sources and inscriptions, and the Elder Futhark's three ættir are not applied.",
  sources: ["page2006", "halsall1981", "barnes2012"],
  verified: false,
  runes: [
    R("ᚠ", "Feoh", "f", "wealth"), R("ᚢ", "Ur", "u", "aurochs"), R("ᚦ", "Thorn", "þ, ð", "thorn"), R("ᚩ", "Os", "o", "mouth (or god)", true),
    R("ᚱ", "Rad", "r", "ride"), R("ᚳ", "Cen", "k, c", "torch"), R("ᚷ", "Gyfu", "g", "gift"), R("ᚹ", "Wynn", "w", "joy"),
    R("ᚻ", "Hægl", "h", "hail"), R("ᚾ", "Nyd", "n", "need"), R("ᛁ", "Is", "i", "ice"), R("ᛄ", "Ger", "j, y", "year"),
    R("ᛇ", "Eoh", "ï (uncertain)", "yew", true), R("ᛈ", "Peorth", "p", "uncertain", true), R("ᛉ", "Eolh", "x", "elk-sedge (disputed)", true),
    R("ᛋ", "Sigel", "s", "sun"), R("ᛏ", "Tir", "t", "glory (the god Tiw)"), R("ᛒ", "Beorc", "b", "birch"),
    R("ᛖ", "Eh", "e", "horse"), R("ᛗ", "Mann", "m", "man"), R("ᛚ", "Lagu", "l", "water"), R("ᛝ", "Ing", "ŋ", "the hero Ing"),
    R("ᛟ", "Ēðel", "œ", "estate"), R("ᛞ", "Dæg", "d", "day"), R("ᚪ", "Ac", "a", "oak"), R("ᚫ", "Æsc", "æ", "ash"),
    R("ᚣ", "Yr", "y", "bow (disputed)", true), R("ᛡ", "Ior", "io", "uncertain", true), R("ᛠ", "Ear", "ea", "earth, grave"),
  ],
};

export const ROWS: Record<RowId, RuneRow> = { elder: ELDER, younger: YOUNGER, futhorc: FUTHORC };
export const ROW_LIST: RuneRow[] = [ELDER, YOUNGER, FUTHORC];

/** 1-based ordinal position of a rune in its row (the "ordinal value"), or null if it is not in the row. */
export function ordinalOf(row: RuneRow, char: string): number | null {
  const i = row.runes.findIndex((r) => r.char === char);
  return i < 0 ? null : i + 1;
}
export const groupOf = (row: RuneRow, ordinal: number) => row.groups?.find((g) => ordinal >= g.from && ordinal <= g.to) ?? null;
