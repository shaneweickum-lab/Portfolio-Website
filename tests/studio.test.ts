import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { DECK } from "../src/data/tarot-deck";
import { SPREADS } from "../src/data/spreads";
import { buildQuiz, cleanJournal, cleanNew, gradeQuiz } from "../src/lib/studio";
import { drawCards } from "../src/lib/studio-draw";

describe("Divination Studio deck", () => {
  it("has 78 unique cards, each with full wording", () => {
    assert.equal(DECK.length, 78);
    assert.equal(new Set(DECK.map((c) => c.key)).size, 78);
    for (const c of DECK) {
      assert.ok(c.name && c.keywords.length >= 2 && c.upright.length > 20 && c.reversed.length > 20, c.key);
      assert.notEqual(c.upright, c.reversed, c.key);
    }
    assert.equal(new Set(DECK.map((c) => c.upright)).size, 78, "upright meanings are all distinct");
    assert.equal(new Set(DECK.map((c) => c.reversed)).size, 78, "reversed meanings are all distinct");
  });
});

describe("Spreads", () => {
  it("fit inside their board and never place two cards at the same spot (except the crossing card)", () => {
    for (const s of SPREADS) {
      const seen = new Set<string>();
      for (const p of s.positions) {
        assert.ok(p.x >= 0 && p.x + 1 <= s.width + 1e-9 && p.y >= 0 && p.y + 1.5 <= s.height + 1e-9, `${s.id}/${p.label}`);
        const k = `${p.x},${p.y}`;
        if (!p.crossed) { assert.ok(!seen.has(k), `${s.id} overlap at ${k}`); seen.add(k); }
      }
    }
    assert.deepEqual(SPREADS.map((s) => s.positions.length), [1, 3, 3, 5, 10, 7]);
  });
});

describe("Drawing", () => {
  it("never repeats a card in one draw and honours the reversals option", () => {
    for (let i = 0; i < 200; i++) {
      const d = drawCards(10, false);
      assert.equal(new Set(d.map((c) => c.key)).size, 10);
      assert.ok(d.every((c) => !c.reversed));
    }
    const seen = drawCards(78, true);
    assert.equal(new Set(seen.map((c) => c.key)).size, 78);
    assert.ok(seen.some((c) => c.reversed) && seen.some((c) => !c.reversed));
  });
  it("is unbiased: every card turns up about equally often", () => {
    const counts = new Map<string, number>();
    const N = 7800;
    for (let i = 0; i < N; i++) for (const c of drawCards(1, false)) counts.set(c.key, (counts.get(c.key) ?? 0) + 1);
    assert.equal(counts.size, 78);
    for (const n of counts.values()) assert.ok(n > 40 && n < 170, `count ${n}`); // expected 100
  });
});

describe("Quiz", () => {
  const cards = drawCards(10, true);
  it("is rebuilt identically from the session, with one right answer among four distinct options", () => {
    const a = buildQuiz("session-1", "celtic-cross", cards), b = buildQuiz("session-1", "celtic-cross", cards);
    assert.deepEqual(a, b);
    assert.equal(a.length, 10);
    for (const q of a) { assert.equal(new Set(q.options).size, 4); assert.ok(q.answer >= 0 && q.answer < 4); }
  });
  it("spreads the right answer across all positions", () => {
    const hits = [0, 0, 0, 0];
    for (let i = 0; i < 200; i++) for (const q of buildQuiz("s" + i, "celtic-cross", cards)) hits[q.answer]++;
    assert.ok(hits.every((h) => h > 300), hits.join(","));
  });
  it("grades", () => {
    const q = buildQuiz("g", "past-present-future", drawCards(3, false));
    assert.deepEqual(gradeQuiz(q, q.map((x) => x.answer)), { score: 3, total: 3 });
    assert.deepEqual(gradeQuiz(q, [9, 9, 9]), { score: 0, total: 3 });
  });
});

describe("Validation", () => {
  it("cleans a new session", () => {
    assert.equal(cleanNew({ seeker_name: " ", question: "q", spread: "single" }).ok, false);
    assert.equal(cleanNew({ seeker_name: "A", question: "", spread: "single" }).ok, false);
    assert.equal(cleanNew({ seeker_name: "A", question: "q", spread: "nope" }).ok, false);
    assert.equal(cleanNew({ seeker_name: "A", question: "x".repeat(501), spread: "single" }).ok, false);
    assert.deepEqual(cleanNew({ seeker_name: " A ", question: " q ", spread: "single", reversals: true }), { ok: true, value: { seeker_name: "A", question: "q", spread: "single", reversals: true } });
  });
  it("cleans a journal", () => {
    assert.equal(cleanJournal({ notes: ["a"], summary: "" }, 2).ok, false);
    assert.equal(cleanJournal({ notes: [1], summary: "" }, 1).ok, false);
    assert.equal(cleanJournal({ notes: ["x".repeat(2001)], summary: "" }, 1).ok, false);
    assert.equal(cleanJournal({ notes: [" a "], summary: " s " }, 1).ok, true);
  });
});
