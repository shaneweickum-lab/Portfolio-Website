/**
 * Matching card artwork to cards, by file name alone. Forgiving on purpose: "00-the-fool.png", "The_Fool.webp",
 * "major_00_fool.jpg", "ace of wands.png", "wands_02.png" and "Page-of-Wands.jpg" all resolve. A file that cannot
 * be matched is reported, never guessed at.
 */
export type Suit = "wands" | "cups" | "swords" | "pentacles";
export type ArtKey = `major-${number}` | `${Suit}-${number}`;
export type Classified = { kind: "back" } | { kind: "card"; key: ArtKey } | { kind: "unknown" };

export const MAJOR_NAMES = [
  "fool", "magician", "highpriestess", "empress", "emperor", "hierophant", "lovers", "chariot", "strength", "hermit",
  "wheeloffortune", "justice", "hangedman", "death", "temperance", "devil", "tower", "star", "moon", "sun", "judgement", "world",
];
const ALIASES: Record<string, number> = { judgment: 20, pope: 5, papess: 2, priestess: 2, wheel: 10, fortune: 10, hanged: 12, force: 8 };
const RANKS: Record<string, number> = {
  ace: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, page: 11, knave: 11, princess: 11, knight: 12, queen: 13, king: 14,
};
const SUITS: Suit[] = ["wands", "cups", "swords", "pentacles"];
const SUIT_WORDS: Record<string, Suit> = { wand: "wands", wands: "wands", cup: "cups", cups: "cups", sword: "swords", swords: "swords", pentacle: "pentacles", pentacles: "pentacles", coin: "pentacles", coins: "pentacles" };

export function classify(fileName: string): Classified {
  const base = fileName.replace(/\.[a-z0-9]+$/i, "").toLowerCase();
  const words = base.split(/[^a-z0-9]+/).filter(Boolean);
  const letters = words.filter((w) => /^[a-z]+$/.test(w));
  const nums = words.filter((w) => /^\d{1,2}$/.test(w)).map(Number);
  const squashed = letters.join("");

  if (letters.some((w) => ["back", "cardback", "reverse"].includes(w)) || /(^|[^a-z])card[-_ ]?back/.test(base)) return { kind: "back" };

  const suit = SUITS.find((s) => letters.includes(s)) ?? letters.map((w) => SUIT_WORDS[w]).find(Boolean);
  if (suit) {
    const rankWord = letters.map((w) => RANKS[w]).find((n) => n);
    const n = rankWord ?? nums.find((x) => x >= 1 && x <= 14);
    return n ? { kind: "card", key: `${suit}-${n}` } : { kind: "unknown" };
  }

  const stripped = squashed.replace(/^major(arcana)?/, "").replace(/^the/, "");
  const byName = MAJOR_NAMES.findIndex((m) => stripped === m || stripped === m.replace(/^the/, ""));
  if (byName >= 0) return { kind: "card", key: `major-${byName}` };
  const alias = letters.map((w) => ALIASES[w]).find((n) => n !== undefined);
  if (alias !== undefined && stripped.length) return { kind: "card", key: `major-${alias}` };
  if (!stripped.length && nums.length && nums[0] <= 21) return { kind: "card", key: `major-${nums[0]}` };
  return { kind: "unknown" };
}

export interface TarotArt { back: string | null; cards: Record<string, string>; unmatched: string[] }
