import { test } from "node:test";
import assert from "node:assert/strict";
import { pythagoreanProfile } from "../../src/lib/codex/pythagorean";
import { chaldeanName, chaldeanBirth } from "../../src/lib/codex/chaldean";
import { reduceWith, POLICIES } from "../../src/lib/codex/reduction";
import { normalizeName, foldSpecialLetters } from "../../src/lib/codex/text";
import { ROWS } from "../../src/lib/codex/runic/rows";
import { transliterate, resolveRunes, parseRunes } from "../../src/lib/codex/runic/transliterate";
import { runicResults } from "../../src/lib/codex/runic/calculate";

const get = (rs: ReturnType<typeof pythagoreanProfile>, id: string) => rs.find((r) => r.id === id)!;

test("reduction keeps masters only when the policy says so", () => {
  assert.equal(reduceWith(29, POLICIES.masters3).value, 11);
  assert.equal(reduceWith(29, POLICIES.none).value, 2);
  assert.deepEqual(reduceWith(29, POLICIES.none).chain, [29, 11, 2]);
  assert.equal(reduceWith(44, POLICIES.masters3).value, 8);
});

test("special letters fold instead of vanishing", () => {
  assert.equal(foldSpecialLetters("Søren"), "Soren");
  assert.deepEqual(normalizeName("Þór").words, ["THOR"]);
  assert.deepEqual(normalizeName("Straße").words, ["STRASSE"]);
  assert.deepEqual(normalizeName("Łukasz").words, ["LUKASZ"]);
});

test("non-Latin input warns rather than silently returning nothing", () => {
  const n = normalizeName("李");
  assert.equal(n.words.length, 0);
  assert.ok(n.warnings.length > 0);
});

test("apostrophe policy is explicit", () => {
  assert.deepEqual(normalizeName("O'Brien").words, ["O", "BRIEN"]);
  assert.deepEqual(normalizeName("O'Brien", { apostrophe: "join" }).words, ["OBRIEN"]);
});

test("Pythagorean: Mary Ann Lee, 25 Dec 1990", () => {
  const rs = pythagoreanProfile("Mary Ann Lee", { y: 1990, m: 12, d: 25 });
  const lp = get(rs, "pythagorean.life-path");
  assert.equal(lp.value, 11);
  assert.equal(lp.master, 11);
  assert.equal(get(rs, "pythagorean.expression").value, 9);
  for (const r of rs) {
    assert.ok(r.methodology && r.methodologyVersion && r.formula && Array.isArray(r.sources), r.id);
  }
});

test("Pythagorean: every result keeps its raw total", () => {
  for (const r of pythagoreanProfile("Ada Grace Morgan", { y: 1990, m: 7, d: 14 })) {
    if (r.rawTotal != null) assert.equal(r.reductionChain[0], r.rawTotal, r.id);
  }
});

test("Chaldean: Hannah is the compound 22, not a master", () => {
  const r = chaldeanName("Hannah");
  assert.equal(r.rawTotal, 22);
  assert.equal(r.compound, 22);
  assert.equal(r.value, 4);
  assert.equal(r.master, null);
});

test("Chaldean: no letter is worth 9", () => {
  const r = chaldeanName("Abcdefghijklmnopqrstuvwxyz");
  assert.ok(r.assignments.every((a) => a.value >= 1 && a.value <= 8));
});

test("Chaldean birth number is the reduced day", () => {
  const [birth] = chaldeanBirth(1990, 12, 25);
  assert.equal(birth.rawTotal, 25);
  assert.equal(birth.value, 7);
});

test("runic rows have the documented sizes and unique glyphs", () => {
  assert.equal(ROWS.elder.runes.length, 24);
  assert.equal(ROWS.younger.runes.length, 16);
  assert.equal(ROWS.futhorc.runes.length, 29);
  for (const r of Object.values(ROWS)) assert.equal(new Set(r.runes.map((x) => x.char)).size, r.runes.length);
  assert.equal(ROWS.elder.groups?.length, 3);
  assert.equal(ROWS.younger.groups, null);
});

test("runic ordinal sum: first three Elder runes", () => {
  const rs = runicResults(["ᚠ", "ᚢ", "ᚦ"], "ᚠᚢᚦ", "ᚠᚢᚦ", { row: "elder" });
  const sum = rs.find((r) => r.id.endsWith("ordinal-sum"))!;
  assert.equal(sum.rawTotal, 6);
  assert.equal(sum.classification, "mathematical-fact");
  const aett = rs.find((r) => r.id.endsWith(".aett"))!;
  assert.equal(aett.intermediate[0].value, 3);
});

test("runic: full Elder row sums to 300 and a modern reduction is labelled as such", () => {
  const all = ROWS.elder.runes.map((r) => r.char);
  const plain = runicResults(all, "", "", { row: "elder" })[0];
  assert.equal(plain.rawTotal, 300);
  const dig = runicResults(all, "", "", { row: "elder", reduce: "digits" })[0];
  assert.equal(dig.rawTotal, 300);
  assert.equal(dig.value, 3);
  assert.equal(dig.classification, "modern-esoteric");
});

test("runic: Younger has no ætt result; foreign glyphs are reported", () => {
  const rs = runicResults(["ᚠ", "x"], "", "", { row: "younger" });
  assert.ok(!rs.some((r) => r.id.endsWith(".aett")));
  assert.ok(rs[0].warnings.some((w) => w.includes("left out")));
});

test("transliteration: digraph th, alternatives offered, missing runes flagged", () => {
  const t = transliterate("Thor", "elder");
  assert.equal(resolveRunes(t)[0], "ᚦ");
  assert.ok(t.units[0].options.length >= 2);
  assert.ok(t.approximation);
  const j = transliterate("Z", "younger");
  assert.ok(resolveRunes(j).length >= 1);
});

test("transliteration: silent final e is optional, manual choice respected", () => {
  const t = transliterate("Shane", "elder");
  const base = resolveRunes(t);
  const idx = t.units.findIndex((u) => u.phoneme === "silent" && u.text === "E");
  assert.ok(idx >= 0);
  const withE = resolveRunes(t, { [idx]: 1 });
  assert.equal(withE.length, base.length + 1);
});

test("parseRunes keeps only runes of the row", () => {
  const p = parseRunes("ᚠ ᚢ a ᛉ", ROWS.younger.runes.map((r) => r.char));
  assert.deepEqual(p.runes, ["ᚠ", "ᚢ"]);
  assert.ok(p.ignored.includes("ᛉ"));
});

import { gematria, cleanHebrew } from "../../src/lib/codex/gematria";
import { loShuGrid, LOSHU_LINES } from "../../src/lib/codex/loshu";
import { compareTraditions } from "../../src/lib/codex/compare";

test("gematria: standard, final forms and niqqud", () => {
  assert.equal(gematria("חי").rawTotal, 18);
  assert.equal(gematria("שלום").rawTotal, 376); // ש300 ל30 ו6 ם40
  assert.equal(gematria("שלום", "gadol").rawTotal, 936); // final mem 600
  assert.equal(gematria("שָׁלוֹם").rawTotal, 376);
  assert.equal(gematria("חי", "katan").rawTotal, 9); // 8 + 1
  assert.equal(gematria("חי", "siduri").rawTotal, 8 + 10);
  assert.ok(gematria("שלום x").warnings.some((w) => w.includes("x")));
  assert.equal(cleanHebrew("abc").letters.length, 0);
});

test("Lo Shu: every line sums to 15 and counts are right", () => {
  for (const l of LOSHU_LINES) assert.equal(l.cells.reduce((a, b) => a + b, 0), 15, l.name);
  const g = loShuGrid(1990, 12, 25); // digits 2,5,1,2,1,9,9,0 -> zeros ignored
  assert.equal(g.count[1], 2);
  assert.equal(g.count[9], 2);
  assert.equal(g.count[2], 2);
  assert.equal(g.count[5], 1);
  assert.deepEqual(g.missing, [3, 4, 6, 7, 8]);
});

test("comparison keeps each tradition separate", () => {
  const c = compareTraditions("Hannah", { y: 1990, m: 12, d: 25 }, "חנה");
  assert.deepEqual(c.rows.map((r) => r.tradition), ["Pythagorean", "Chaldean", "Elder Futhark", "Hebrew gematria", "Lo Shu"]);
  assert.equal(c.rows[3].result.rawTotal, 8 + 50 + 5);
});

import { fingerprint, mandala, wheelOfTime } from "../../src/lib/codex/visual";

test("visuals are deterministic and drawn from the engines", () => {
  const b = { y: 1990, m: 12, d: 25 };
  assert.deepEqual(fingerprint("Mary Ann Lee", b), fingerprint("Mary Ann Lee", b));
  const f = fingerprint("Mary Ann Lee", b);
  assert.equal(f.points.length, 7);
  assert.equal(f.points[0].value, 11);
  assert.equal(f.points[0].master, true);
  const m = mandala("Mary Ann Lee", b);
  assert.equal(m.petals.reduce((t, p) => t + p.name, 0), 10); // MARYANNLEE: ten letters
  assert.equal(m.petals[0].birth, 2); // two 1s in 25-12-1990
  assert.equal(m.lifePath, 11);
});

test("wheel of time: nine consecutive years, exactly one current, cycle starts at a 1", () => {
  const w = wheelOfTime({ y: 1990, m: 12, d: 25 }, { y: 2026, m: 3, d: 1 });
  assert.equal(w.years.length, 9);
  assert.equal(w.years.filter((y) => y.current).length, 1);
  assert.equal(w.years[0].value, 1);
  assert.equal(w.months.length, 12);
  assert.equal(w.months.filter((x) => x.current).length, 1);
});

import { lifetimeJourney } from "../../src/lib/codex/visual";

test("lifetime journey: four contiguous pinnacles, 91 years, one current", () => {
  const j = lifetimeJourney({ y: 1990, m: 12, d: 25 }, { y: 2026, m: 3, d: 1 });
  assert.equal(j.pinnacles.length, 4);
  assert.equal(j.challenges.length, 4);
  for (let i = 1; i < 4; i++) assert.equal(j.pinnacles[i].fromAge, (j.pinnacles[i - 1].toAge as number) + 1);
  assert.equal(j.years.length, 91);
  assert.equal(j.years.filter((y) => y.current).length, 1);
  assert.equal(j.age, 35);
  assert.ok(j.currentPinnacle);
});

import { constellation } from "../../src/lib/codex/visual";

test("constellation: pairs follow the family rule and nothing is scored", () => {
  const c = constellation([
    { name: "Mary Ann Lee", birth: { y: 1990, m: 12, d: 25 } },
    { name: "Ada Grace Morgan", birth: { y: 1990, m: 7, d: 14 } },
    { name: "Mary Ann Lee", birth: { y: 1990, m: 12, d: 25 } },
  ]);
  assert.equal(c.nodes.length, 3);
  assert.equal(c.links.length, 3);
  assert.equal(c.links.find((l) => l.a === 0 && l.b === 2)!.kind, "same");
  assert.ok(c.links.every((l) => ["same", "family", "complement"].includes(l.kind)));
});
