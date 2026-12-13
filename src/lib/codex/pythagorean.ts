import {
  analyseLetters, birthdayNumber, expressionNumber, lifePath, maturityNumber, personalityNumber, soulUrgeNumber,
  type YMD, type YMode,
} from "../numerology";
import { makeResult } from "./build";
import { normalizeName } from "./text";
import { POLICIES, karmicIn, reduceWith, type PolicyKey } from "./reduction";
import type { CalculationResult } from "./types";

export const PYTHAGOREAN_METHOD = "pythagorean.western-modern";
export const PYTHAGOREAN_VERSION = "1.0.0";

const BASE = {
  tradition: "pythagorean" as const,
  methodology: PYTHAGOREAN_METHOD,
  methodologyVersion: PYTHAGOREAN_VERSION,
  sources: ["burkert1972", "decoz2001"],
  classification: "modern-esoteric" as const,
};

export interface PythagoreanOptions {
  yMode?: YMode;
  /** Master-number policy for results the school allows to be masters. Default: keep 11, 22 and 33. */
  policy?: PolicyKey;
}

/**
 * Modern Western numerology, which tradition attributes to Pythagoras but which is a modern system: the
 * mathematical philosophy of the Pythagoreans (number as the principle of order) is historical; assigning
 * letters 1-9 to names and reading personality from the sums is not documented before the 20th century.
 */
export function pythagoreanProfile(name: string, birth: YMD, opts: PythagoreanOptions = {}): CalculationResult[] {
  const yMode = opts.yMode ?? "auto";
  const policyKey = opts.policy ?? "masters3";
  const policy = POLICIES[policyKey];
  const norm = normalizeName(name);
  const options = { yMode, masterPolicy: policy.id, letterTable: "A=1 … I=9, J=1 …" };
  const inputs = { original: name, normalized: norm.words.join(" "), options };
  const out: CalculationResult[] = [];
  const dateText = `${birth.y}-${String(birth.m).padStart(2, "0")}-${String(birth.d).padStart(2, "0")}`;
  const dateInputs = { original: dateText, normalized: dateText, options: { masterPolicy: policy.id } };

  // ── Life Path (three-cycle method) ──
  const lp = lifePath(birth);
  const allDigits = Number(`${birth.y}${birth.m}${birth.d}`.split("").reduce((t, d) => t + Number(d), 0));
  const altLp = reduceWith(allDigits, policy);
  out.push(makeResult({ ...BASE, id: "pythagorean.life-path", label: "Life Path",
    formula: "Reduce the month, the day and the year separately; add the three results; reduce the sum.", classification: "modern-esoteric" }, {
    inputs: dateInputs,
    intermediate: [
      { label: `Month ${birth.m}`, value: lp.month.chain.join(" → ") },
      { label: `Day ${birth.d}`, value: lp.day.chain.join(" → ") },
      { label: `Year ${birth.y}`, value: lp.year.chain.join(" → ") },
      { label: "Sum of the three reduced parts", value: lp.sum },
      { label: "Alternative method: every digit of the date added together", value: `${allDigits} → ${altLp.value}` },
    ],
    rawTotal: lp.sum, reductionChain: lp.final.chain, value: lp.value,
    master: lp.value > 9 ? lp.value : null, compound: lp.final.chain.find((x) => x > 9 && x !== lp.value) ?? null,
    warnings: altLp.value !== lp.value ? [`Schools differ here: adding every digit of the date gives ${altLp.value} rather than ${lp.value}.`] : [],
  }));

  // ── Name numbers ──
  const nameOnes: [string, string, ReturnType<typeof expressionNumber>, string][] = [
    ["expression", "Expression (Destiny)", expressionNumber(name, yMode), "All letters of the full birth name."],
    ["soul-urge", "Soul Urge (Heart's Desire)", soulUrgeNumber(name, yMode), "The vowels of the full birth name."],
    ["personality", "Personality", personalityNumber(name, yMode), "The consonants of the full birth name."],
  ];
  for (const [slug, label, nn, what] of nameOnes) {
    if (!nn) continue;
    const letters = nn.words.flatMap((w) => w.letters.map((l) => ({ unit: l.letter, value: l.value, note: l.vowel ? "vowel" : "consonant" })));
    const allSum = nn.words.reduce((t, w) => t + w.total, 0);
    out.push(makeResult({ ...BASE, id: `pythagorean.${slug}`, label,
      formula: `${what} Add each name's letters and reduce that name; add the reduced names; reduce the sum.` }, {
      inputs, assignments: letters,
      intermediate: [
        ...nn.words.map((w) => ({ label: `${w.word}: ${w.total}`, value: w.reduced.chain.join(" → ") })),
        { label: "Alternative method: all letters added before reducing", value: `${allSum} → ${reduceWith(allSum, policy).value}` },
      ],
      rawTotal: nn.total, reductionChain: nn.final.chain, value: nn.value,
      master: nn.value > 9 ? nn.value : null,
      compound: nn.final.chain.find((x) => x > 9 && x !== nn.value) ?? null,
      warnings: [...norm.warnings, ...(reduceWith(allSum, policy).value !== nn.value ? ["Schools differ here: adding all letters before reducing gives a different result."] : [])],
    }));
  }

  // ── Birthday, maturity, attitude ──
  const bd = birthdayNumber(birth);
  out.push(makeResult({ ...BASE, id: "pythagorean.birthday", label: "Birthday", formula: "The day of the month, reduced." }, {
    inputs: dateInputs, rawTotal: birth.d, reductionChain: bd.chain, master: bd.value > 9 ? bd.value : null }));

  const expr = expressionNumber(name, yMode);
  if (expr) {
    const mat = maturityNumber(lp.value, expr.value);
    out.push(makeResult({ ...BASE, id: "pythagorean.maturity", label: "Maturity", formula: "Life Path plus Expression, reduced." }, {
      inputs: { ...inputs, options: { ...options, lifePath: lp.value, expression: expr.value } },
      intermediate: [{ label: "Life Path", value: lp.value }, { label: "Expression", value: expr.value }],
      rawTotal: lp.value + expr.value, reductionChain: mat.chain, master: mat.value > 9 ? mat.value : null }));
  }
  const att = reduceWith(birth.m + birth.d, policy);
  out.push(makeResult({ ...BASE, id: "pythagorean.attitude", label: "Attitude",
    formula: "Birth month plus birth day, reduced. (A common modern formulation; texts differ on masters.)" }, {
    inputs: dateInputs, intermediate: [{ label: "Month + day", value: `${birth.m} + ${birth.d}` }],
    rawTotal: birth.m + birth.d, reductionChain: att.chain, master: att.master }));

  // ── Name structure (first name) ──
  const first = analyseLetters(name, "pythagorean", yMode)[0];
  if (first?.length) {
    const firstWord = norm.words[0];
    const sum = first.reduce((t, l) => t + l.value, 0);
    const rat = reduceWith(sum + bd.value, policy);
    out.push(makeResult({ ...BASE, id: "pythagorean.rational-thought", label: "Rational Thought",
      formula: "First-name letters added, plus the birthday number, reduced. (Formulations vary by school.)" }, {
      inputs: { ...inputs, options: { ...options, firstName: firstWord } },
      assignments: first.map((l) => ({ unit: l.letter, value: l.value })),
      intermediate: [{ label: `First name ${firstWord}`, value: sum }, { label: "Birthday number", value: bd.value }],
      rawTotal: sum + bd.value, reductionChain: rat.chain, master: rat.master,
      warnings: ["Texts differ on this formula; treat it as one school's convention."] }));
    const one = (id: string, label: string, letter: typeof first[number] | undefined, formula: string) => {
      if (!letter) return;
      out.push(makeResult({ ...BASE, id: `pythagorean.${id}`, label, formula }, {
        inputs: { ...inputs, options: { ...options, firstName: firstWord } },
        assignments: [{ unit: letter.letter, value: letter.value }], rawTotal: letter.value, reductionChain: [letter.value] }));
    };
    one("cornerstone", "Cornerstone", first[0], "The value of the first letter of the first name.");
    one("capstone", "Capstone", first[first.length - 1], "The value of the last letter of the first name.");
    one("first-vowel", "First Vowel", first.find((l) => l.vowel), "The value of the first vowel of the first name.");
  }

  // ── Bridges ──
  const soul = soulUrgeNumber(name, yMode), pers = personalityNumber(name, yMode);
  const bridge = (id: string, label: string, a: [string, number] | null, b: [string, number] | null) => {
    if (!a || !b) return;
    // Masters count by their root, so bridges stay 0-8.
    const ra = a[1] > 9 ? reduceWith(a[1], POLICIES.none).value : a[1], rb = b[1] > 9 ? reduceWith(b[1], POLICIES.none).value : b[1];
    const diff = Math.abs(ra - rb);
    out.push(makeResult({ ...BASE, id: `pythagorean.${id}`, label,
      formula: `The difference between ${a[0]} and ${b[0]}, each taken by its root digit.` }, {
      inputs, intermediate: [{ label: a[0], value: a[1] }, { label: b[0], value: b[1] }],
      rawTotal: diff, reductionChain: [diff] }));
  };
  bridge("bridge-lp-expression", "Life Path–Expression bridge", ["Life Path", lp.value], expr ? ["Expression", expr.value] : null);
  bridge("bridge-soul-personality", "Soul Urge–Personality bridge", soul ? ["Soul Urge", soul.value] : null, pers ? ["Personality", pers.value] : null);

  // Karmic debt notes ride along on the results that met one.
  for (const r of out) { const k = karmicIn(r.reductionChain); if (k) r.warnings.push(`Passed through ${k}, a compound traditionally read as karmic debt.`); }
  return out;
}
