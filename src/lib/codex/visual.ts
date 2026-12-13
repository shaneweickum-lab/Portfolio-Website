/**
 * Geometry for the Codex visuals. Pure and deterministic: the same name and date always give the same shapes,
 * and every shape is a direct drawing of numbers the calculation engines produce. Nothing here is random,
 * and nothing is "interpreted": a legend states exactly what each ring encodes.
 */
import { ageOn, harmony, type Harmony, inclusion, lifePath, personalMonth, personalYear, pinnaclesAndChallenges, reduce, type YMD } from "../numerology";
import { loShuGrid } from "./loshu";
import { pythagoreanProfile } from "./pythagorean";

const r2 = (n: number) => Math.round(n * 100) / 100;
const polar = (angleDeg: number, radius: number) => {
  const a = ((angleDeg - 90) * Math.PI) / 180;
  return { x: r2(Math.cos(a) * radius), y: r2(Math.sin(a) * radius) };
};

export interface FingerprintPoint { label: string; value: number; master: boolean; x: number; y: number; angle: number }

const FP_IDS: [string, string][] = [
  ["pythagorean.life-path", "Life Path"], ["pythagorean.expression", "Expression"], ["pythagorean.soul-urge", "Soul Urge"],
  ["pythagorean.personality", "Personality"], ["pythagorean.birthday", "Birthday"], ["pythagorean.maturity", "Maturity"],
  ["pythagorean.attitude", "Attitude"],
];

/** Each core number sits on its own spoke; distance from the centre is the number (1 inner, 9 outer). A master stands at 9's radius and is flagged. */
export function fingerprint(name: string, b: YMD, rMin = 30, rMax = 120): { points: FingerprintPoint[]; path: string } {
  const prof = pythagoreanProfile(name, b);
  const points: FingerprintPoint[] = [];
  FP_IDS.forEach(([id, label]) => {
    const r = prof.find((x) => x.id === id);
    if (!r || r.value == null) return;
    points.push({ label, value: r.value, master: !!r.master, x: 0, y: 0, angle: 0 });
  });
  const n = points.length;
  points.forEach((p, i) => {
    const angle = (360 / n) * i;
    const radius = rMin + ((Math.min(p.value, 9) - 1) / 8) * (rMax - rMin);
    Object.assign(p, { angle, ...polar(angle, radius) });
  });
  const path = n ? points.map((p, i) => `${i ? "L" : "M"}${p.x},${p.y}`).join(" ") + " Z" : "";
  return { points, path };
}

export interface MandalaPetal { digit: number; name: number; birth: number; angle: number }

/** Nine petals, one per digit. Petal length = how many letters of the name carry that value; the inner dots = how often that digit appears in the birth date. */
export function mandala(name: string, b: YMD): { petals: MandalaPetal[]; lifePath: number; maxName: number; maxBirth: number } {
  const inc = inclusion(name);
  const g = loShuGrid(b.y, b.m, b.d);
  const petals = Array.from({ length: 9 }, (_, i) => ({ digit: i + 1, name: inc[i + 1], birth: g.count[i + 1], angle: (360 / 9) * i }));
  return { petals, lifePath: lifePath(b).value, maxName: Math.max(1, ...petals.map((p) => p.name)), maxBirth: Math.max(1, ...petals.map((p) => p.birth)) };
}

export interface TimeStep { label: string; value: number; current: boolean; angle: number }

/** The nine-year Personal Year cycle around `on`, and the twelve Personal Months of the current year. */
export function wheelOfTime(b: YMD, on: YMD) {
  const py = personalYear(b, on.y).value;
  const start = on.y - (py - 1);
  const years: TimeStep[] = Array.from({ length: 9 }, (_, i) => {
    const y = start + i;
    return { label: String(y), value: personalYear(b, y).value, current: y === on.y, angle: (360 / 9) * i };
  });
  const months: TimeStep[] = Array.from({ length: 12 }, (_, i) => ({
    label: new Date(Date.UTC(2000, i, 1)).toLocaleDateString("en", { timeZone: "UTC", month: "short" }),
    value: personalMonth(py, i + 1), current: i + 1 === on.m, angle: (360 / 12) * i,
  }));
  return {
    personalYear: py, personalMonth: personalMonth(py, on.m), years, months,
    universalYear: reduce(on.y, false).value,
    note: "Personal years are counted from the birth month and day to the calendar year. Where the nine-year cycle begins is a convention; this uses the year whose Personal Year is 1.",
  };
}

export { polar };

export interface JourneyPeriod { kind: "pinnacle" | "challenge"; number: number; fromAge: number; toAge: number | null; fromYear: number; toYear: number | null }
export interface JourneyYear { year: number; age: number; personalYear: number; universalYear: number; current: boolean }

/** Pinnacles and challenges as calendar years, plus every year's Personal Year from birth to `maxAge`. Ages are whole years; boundaries fall near the birthday. */
export function lifetimeJourney(b: YMD, on: YMD, maxAge = 90) {
  const c = pinnaclesAndChallenges(b);
  const yr = (age: number | null) => (age == null ? null : b.y + age);
  const toPeriod = (kind: JourneyPeriod["kind"]) => (p: { number: number; from: number; to: number | null }): JourneyPeriod => ({ kind, number: p.number, fromAge: p.from, toAge: p.to, fromYear: b.y + p.from, toYear: yr(p.to) });
  const pinnacles = c.pinnacles.map(toPeriod("pinnacle"));
  const challenges = c.challenges.map(toPeriod("challenge"));
  const years: JourneyYear[] = Array.from({ length: maxAge + 1 }, (_, age) => ({
    year: b.y + age, age, personalYear: personalYear(b, b.y + age).value, universalYear: reduce(b.y + age, false).value, current: b.y + age === on.y,
  }));
  const age = ageOn(b, on);
  return { pinnacles, challenges, years, age, currentPinnacle: pinnacles.find((p) => age >= p.fromAge && (p.toAge == null || age <= p.toAge)) ?? null };
}

export type Aspect = "pythagorean.life-path" | "pythagorean.expression" | "pythagorean.soul-urge" | "pythagorean.personality";
export const ASPECT_LABEL: Record<Aspect, string> = {
  "pythagorean.life-path": "Life Path", "pythagorean.expression": "Expression", "pythagorean.soul-urge": "Soul Urge", "pythagorean.personality": "Personality",
};

export interface ConstellationNode { name: string; value: number; master: boolean; x: number; y: number }
export interface ConstellationLink { a: number; b: number; kind: Harmony }

/**
 * People as points on a circle, joined by how their numbers relate under the traditional "families" rule
 * (same root, same family, or different families). The families are a convention, not a measurement of a
 * relationship, and the drawing says so. Nothing is scored or ranked.
 */
export function constellation(people: { name: string; birth: YMD }[], aspect: Aspect = "pythagorean.life-path", radius = 110) {
  const nodes: ConstellationNode[] = people.map((p, i) => {
    const r = pythagoreanProfile(p.name || "A", p.birth).find((x) => x.id === aspect);
    const pt = polar((360 / people.length) * i, radius);
    return { name: p.name, value: r?.value ?? 0, master: !!r?.master, ...pt };
  });
  const links: ConstellationLink[] = [];
  for (let a = 0; a < nodes.length; a++) for (let b = a + 1; b < nodes.length; b++) {
    if (nodes[a].value && nodes[b].value) links.push({ a, b, kind: harmony(nodes[a].value, nodes[b].value) });
  }
  return { nodes, links };
}
