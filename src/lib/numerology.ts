/**
 * Numerology calculations. Pure functions with no I/O: everything runs in the visitor's browser and
 * nothing they type is sent anywhere.
 *
 * Conventions follow modern Western ("Pythagorean") numerology as it is most commonly taught:
 *  - Letters A–Z map to 1–9 in order (A=1 … I=9, J=1 …).
 *  - Numbers reduce by adding their digits until one digit remains, except the master numbers
 *    11, 22 and 33, which are kept where the method allows.
 *  - The compound numbers 13, 14, 16 and 19 met on the way down are noted as karmic debt.
 *  - Life Path reduces month, day and year separately before adding them ("the three cycles" method).
 *  - Name numbers reduce each name separately before adding them.
 * The Chaldean table is offered for names and words, as taught by Cheiro (no letter is given 9).
 */

import { foldSpecialLetters } from "./codex/text";

export const MASTER_NUMBERS = [11, 22, 33] as const;
export const KARMIC_DEBT = [13, 14, 16, 19] as const;

export type System = "pythagorean" | "chaldean";
export type YMode = "auto" | "vowel" | "consonant";

const PYTHAGOREAN: Record<string, number> = {};
"ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("").forEach((c, i) => (PYTHAGOREAN[c] = (i % 9) + 1));

export const CHALDEAN: Record<string, number> = {
  A: 1, I: 1, J: 1, Q: 1, Y: 1,
  B: 2, K: 2, R: 2,
  C: 3, G: 3, L: 3, S: 3,
  D: 4, M: 4, T: 4,
  E: 5, H: 5, N: 5, X: 5,
  U: 6, V: 6, W: 6,
  O: 7, Z: 7,
  F: 8, P: 8,
};

export function letterValue(ch: string, system: System = "pythagorean"): number {
  return (system === "chaldean" ? CHALDEAN : PYTHAGOREAN)[ch] ?? 0;
}

/** The Pythagorean chart as rows 1–9 for display. */
export const PYTHAGOREAN_CHART: string[][] = Array.from({ length: 9 }, (_, i) =>
  "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("").filter((c) => PYTHAGOREAN[c] === i + 1)
);
export const CHALDEAN_CHART: string[][] = Array.from({ length: 8 }, (_, i) =>
  Object.keys(CHALDEAN).filter((c) => CHALDEAN[c] === i + 1).sort()
);

const digitSum = (n: number) => String(n).split("").reduce((t, d) => t + Number(d), 0);

export interface Reduction {
  /** The final number: 1–9, or a master number when kept. */
  value: number;
  /** Every number on the way down, starting with the original. e.g. [38, 11] or [49, 13, 4]. */
  chain: number[];
  /** 13, 14, 16 or 19 if one appeared on the way down. */
  karmicDebt: number | null;
}

/** Add digits until one remains. Masters (11, 22, 33) stop the reduction unless keepMasters is false. */
export function reduce(n: number, keepMasters = true): Reduction {
  const chain = [n];
  let v = n;
  while (v > 9 && !(keepMasters && (MASTER_NUMBERS as readonly number[]).includes(v))) {
    v = digitSum(v);
    chain.push(v);
  }
  const karmicDebt = chain.find((x) => (KARMIC_DEBT as readonly number[]).includes(x)) ?? null;
  return { value: v, chain, karmicDebt };
}

/** A master number's root digit (11 → 2, 22 → 4, 33 → 6). */
export const rootOf = (n: number) => (n > 9 ? reduce(n, false).value : n);

export const chainText = (r: Reduction) => r.chain.join(" → ");

// ── Names ────────────────────────────────────────────────────────────────────────────

/** Uppercase A–Z only, accents removed (É → E), letters such as Ø, Þ and Ł folded onto A–Z. Other scripts are dropped. */
export function cleanName(raw: string): string[] {
  return foldSpecialLetters(raw)
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toUpperCase()
    .replace(/[^A-Z\s'-]/g, " ")
    .split(/[\s'-]+/)
    .filter(Boolean)
    .map((w) => w.replace(/[^A-Z]/g, ""))
    .filter(Boolean);
}

const VOWELS = new Set(["A", "E", "I", "O", "U"]);

/**
 * Whether the letter at index i is a vowel. Y is the classic exception: in "auto" mode it counts as a
 * vowel when it carries the vowel sound, which we approximate as "not next to another vowel"
 * (Mary, Lynn, Yvonne → vowel; Joy, Yoko, Maya → consonant).
 */
export function isVowel(word: string, i: number, yMode: YMode = "auto"): boolean {
  const c = word[i];
  if (VOWELS.has(c)) return true;
  if (c !== "Y") return false;
  if (yMode !== "auto") return yMode === "vowel";
  return !VOWELS.has(word[i - 1] ?? "") && !VOWELS.has(word[i + 1] ?? "");
}

export interface LetterInfo { letter: string; value: number; vowel: boolean }
export interface WordWork { word: string; letters: LetterInfo[]; total: number; reduced: Reduction }
export interface NameNumber { value: number; total: number; words: WordWork[]; final: Reduction; karmicDebt: number | null }

export function analyseLetters(raw: string, system: System = "pythagorean", yMode: YMode = "auto"): LetterInfo[][] {
  return cleanName(raw).map((w) => w.split("").map((letter, i) => ({ letter, value: letterValue(letter, system), vowel: isVowel(w, i, yMode) })));
}

/** Sum a filtered set of letters, reducing each name separately, then reducing the total. */
function nameNumber(raw: string, pick: (l: LetterInfo) => boolean, system: System, yMode: YMode): NameNumber | null {
  const words: WordWork[] = analyseLetters(raw, system, yMode)
    .map((letters, wi) => {
      const chosen = letters.filter(pick);
      const total = chosen.reduce((t, l) => t + l.value, 0);
      return { word: cleanName(raw)[wi], letters: chosen, total, reduced: reduce(total) };
    })
    .filter((w) => w.letters.length > 0);
  if (!words.length) return null;
  const total = words.reduce((t, w) => t + w.reduced.value, 0);
  const final = reduce(total);
  const karmicDebt = final.karmicDebt ?? words.map((w) => w.reduced.karmicDebt).find((d) => d) ?? null;
  return { value: final.value, total, words, final, karmicDebt };
}

export const expressionNumber = (name: string, yMode: YMode = "auto", system: System = "pythagorean") =>
  nameNumber(name, () => true, system, yMode);
export const soulUrgeNumber = (name: string, yMode: YMode = "auto") => nameNumber(name, (l) => l.vowel, "pythagorean", yMode);
export const personalityNumber = (name: string, yMode: YMode = "auto") => nameNumber(name, (l) => !l.vowel, "pythagorean", yMode);

/** First letter of each name, added and reduced (no masters). */
export function balanceNumber(name: string): { value: number; initials: string; total: number } | null {
  const words = cleanName(name);
  if (!words.length) return null;
  const initials = words.map((w) => w[0]);
  const total = initials.reduce((t, c) => t + letterValue(c), 0);
  return { value: reduce(total, false).value, initials: initials.join(""), total };
}

/** How many letters carry each value 1–9 (index 1–9; index 0 unused). */
export function inclusion(name: string): number[] {
  const counts = Array(10).fill(0);
  for (const w of analyseLetters(name)) for (const l of w) counts[l.value] += 1;
  return counts;
}

export function karmicLessons(name: string): number[] {
  const c = inclusion(name);
  return [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((n) => c[n] === 0);
}

/** The value(s) that appear most often in the name. */
export function hiddenPassion(name: string): { numbers: number[]; count: number } | null {
  const c = inclusion(name);
  const max = Math.max(...c.slice(1));
  if (max <= 0) return null;
  return { numbers: [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((n) => c[n] === max), count: max };
}

/** 9 minus the number of missing values: how readily one draws on inner resources. */
export const subconsciousSelf = (name: string) => (cleanName(name).length ? 9 - karmicLessons(name).length : null);

// ── Dates ────────────────────────────────────────────────────────────────────────────

export interface YMD { y: number; m: number; d: number }

/** Parse "YYYY-MM-DD" without time zones getting involved. */
export function parseDate(s: string): YMD | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s.trim());
  if (!m) return null;
  const y = Number(m[1]), mo = Number(m[2]), d = Number(m[3]);
  if (y < 1 || mo < 1 || mo > 12 || d < 1) return null;
  const days = new Date(Date.UTC(y, mo, 0)).getUTCDate();
  if (d > days) return null;
  return { y, m: mo, d };
}

export interface LifePath { value: number; month: Reduction; day: Reduction; year: Reduction; sum: number; final: Reduction; karmicDebt: number | null }

export function lifePath(b: YMD): LifePath {
  const month = reduce(b.m), day = reduce(b.d), year = reduce(b.y);
  const sum = month.value + day.value + year.value;
  const final = reduce(sum);
  return { value: final.value, month, day, year, sum, final, karmicDebt: final.karmicDebt };
}

/** The day of the month, reduced (11 and 22 kept). Karmic debt shows when born on the 13th, 14th, 16th or 19th. */
export function birthdayNumber(b: YMD): Reduction {
  return reduce(b.d);
}

export function maturityNumber(lp: number, expression: number): Reduction {
  return reduce(lp + expression);
}

/** Personal Year for the calendar year containing `on`: birth month + birth day + that year, reduced to 1–9. */
export function personalYear(b: YMD, year: number): { value: number; parts: [number, number, number]; total: number } {
  const parts: [number, number, number] = [reduce(b.m, false).value, reduce(b.d, false).value, reduce(year, false).value];
  const total = parts[0] + parts[1] + parts[2];
  return { value: reduce(total, false).value, parts, total };
}
export const personalMonth = (py: number, month: number) => reduce(py + month, false).value;
export const personalDay = (pm: number, day: number) => reduce(pm + day, false).value;
export const universalYear = (year: number) => reduce(year, false).value;

export interface Period { number: number; from: number; to: number | null }
export interface Cycles { pinnacles: Period[]; challenges: Period[] }

/**
 * Four pinnacles and four challenges. The first pinnacle lasts until age 36 minus the Life Path
 * (masters counted by their root), then nine years each, then the rest of life.
 */
export function pinnaclesAndChallenges(b: YMD): Cycles {
  const m = reduce(b.m, false).value, d = reduce(b.d, false).value, y = reduce(b.y, false).value;
  const lp = rootOf(lifePath(b).value);
  const end1 = 36 - lp;
  const ages: [number, number | null][] = [[0, end1], [end1 + 1, end1 + 9], [end1 + 10, end1 + 18], [end1 + 19, null]];
  const p1 = reduce(m + d).value, p2 = reduce(d + y).value;
  const p3 = reduce(rootOf(p1) + rootOf(p2)).value, p4 = reduce(m + y).value;
  const c1 = Math.abs(m - d), c2 = Math.abs(d - y), c3 = Math.abs(c1 - c2), c4 = Math.abs(m - y);
  const toPeriods = (nums: number[]) => nums.map((n, i) => ({ number: n, from: ages[i][0], to: ages[i][1] }));
  return { pinnacles: toPeriods([p1, p2, p3, p4]), challenges: toPeriods([c1, c2, c3, c4]) };
}

export function ageOn(b: YMD, on: YMD): number {
  let age = on.y - b.y;
  if (on.m < b.m || (on.m === b.m && on.d < b.d)) age -= 1;
  return age;
}

// ── Compatibility ────────────────────────────────────────────────────────────────────

/** The traditional number families: 1-5-7 (independent minds), 2-4-8 (builders), 3-6-9 (heart and expression). */
export const FAMILIES: number[][] = [[1, 5, 7], [2, 4, 8], [3, 6, 9]];
export type Harmony = "same" | "family" | "complement";

export function harmony(a: number, b: number): Harmony {
  const ra = rootOf(a), rb = rootOf(b);
  if (ra === rb) return "same";
  return FAMILIES.some((f) => f.includes(ra) && f.includes(rb)) ? "family" : "complement";
}

// ── The full chart ───────────────────────────────────────────────────────────────────

export interface Chart {
  name: string;
  birth: YMD;
  lifePath: LifePath;
  expression: NameNumber;
  soulUrge: NameNumber | null;
  personality: NameNumber | null;
  birthday: Reduction;
  maturity: Reduction;
  balance: { value: number; initials: string; total: number };
  inclusion: number[];
  karmicLessons: number[];
  hiddenPassion: { numbers: number[]; count: number } | null;
  subconsciousSelf: number;
  karmicDebts: { number: number; where: string }[];
  cycles: Cycles;
  current?: NameNumber | null;
}

export function fullChart(name: string, birth: YMD, opts: { yMode?: YMode; currentName?: string } = {}): Chart | null {
  const yMode = opts.yMode ?? "auto";
  const expression = expressionNumber(name, yMode);
  const balance = balanceNumber(name);
  if (!expression || !balance) return null;
  const lp = lifePath(birth);
  const soulUrge = soulUrgeNumber(name, yMode);
  const personality = personalityNumber(name, yMode);
  const birthday = birthdayNumber(birth);
  const debts: { number: number; where: string }[] = [];
  const note = (n: number | null, where: string) => { if (n) debts.push({ number: n, where }); };
  note(lp.karmicDebt, "Life Path");
  note(expression.karmicDebt, "Expression");
  note(soulUrge?.karmicDebt ?? null, "Soul Urge");
  note(personality?.karmicDebt ?? null, "Personality");
  note(birthday.karmicDebt, "Birthday");
  return {
    name,
    birth,
    lifePath: lp,
    expression,
    soulUrge,
    personality,
    birthday,
    maturity: maturityNumber(lp.value, expression.value),
    balance,
    inclusion: inclusion(name),
    karmicLessons: karmicLessons(name),
    hiddenPassion: hiddenPassion(name),
    subconsciousSelf: subconsciousSelf(name) ?? 0,
    karmicDebts: debts,
    cycles: pinnaclesAndChallenges(birth),
    current: opts.currentName?.trim() ? expressionNumber(opts.currentName, yMode) : undefined,
  };
}
