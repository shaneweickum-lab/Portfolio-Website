import { test } from "node:test";
import assert from "node:assert/strict";
import { LADDER } from "../src/game/proving-ground/curriculum/ladder";
import { runChallenge } from "../src/game/robotics/sim";
import { statsOf } from "../src/game/robotics/parts";
import { REFERENCES, NAIVE, FIXES } from "./fixtures/references";

const SEEDS = 20;
const rate = (bp: Parameters<typeof runChallenge>[0], c: (typeof LADDER)[number]) => {
  const st = statsOf(bp);
  if (st.cost > c.budget.cost || st.mass > c.budget.mass) return -1;
  let w = 0;
  for (let s = 1; s <= SEEDS; s++) { const o = runChallenge(bp, { seed: s * 131 + 7, limit: c.limit, gen: c.gen, budget: c.budget }); if (o.ok && o.result.ok) w++; }
  return w / SEEDS;
};

test("ladder ids and names are unique", () => {
  assert.equal(new Set(LADDER.map((c) => c.id)).size, LADDER.length);
  assert.equal(new Set(LADDER.map((c) => c.name)).size, LADDER.length);
});

test("every curriculum challenge is winnable within its budget (best reference wins >= 60% of maps)", () => {
  for (const c of LADDER) {
    if (c.given) continue; // "given robot" challenges are proved by the repair test below
    const best = Math.max(...Object.values(REFERENCES).map((bp) => rate(bp, c)));
    assert.ok(best >= 0.6, `${c.id}: best reference wins only ${Math.round(best * 100)}%`);
  }
});

test("a robot that only drives straight does not trivially win the challenges that need steering", () => {
  for (const c of LADDER) {
    if (c.gen.align) continue;
    assert.ok(rate(NAIVE, c) <= 0.5, `${c.id}: a straight-driving robot wins too often`);
  }
});

test("briefing intel lists kinds and counts only, never coordinates", () => {
  for (const c of LADDER) {
    const text = [...c.intel.hazards, ...c.intel.terrain, ...c.intel.objects].join(" ");
    assert.ok(!/\bx\s*[=:]|\by\s*[=:]|\(\s*\d+\s*,\s*\d+\s*\)/i.test(text), `${c.id} leaks a position`);
  }
});

test("Pick a Winner really rewards a faster motor: the smallest build is too slow, a large motor wins", () => {
  const c = LADDER.find((x) => x.id === "c2-pick-a-winner")!;
  assert.ok(rate(REFERENCES.steerSmall, c) < 0.5, "smallest build should miss the short clock");
  assert.ok(rate(REFERENCES.steerLarge, c) >= 0.8, "large motor should clear it");
});

test("every given-robot challenge: the supplied robot fails (or will not start) and its minimal repair wins", () => {
  const given = LADDER.filter((c) => c.given);
  assert.ok(given.length >= 19);
  for (const c of given) {
    const bp = c.given!.blueprint;
    const asGiven = rate(bp, c); // -1 means over budget, which counts as failing
    let starts = true;
    if (asGiven >= 0) { const o = runChallenge(bp, { seed: 1, limit: c.limit, gen: c.gen, budget: c.budget }); starts = o.ok; }
    if (starts && asGiven >= 0) assert.ok(asGiven <= 0.4, `${c.id}: the flawed robot wins ${Math.round(asGiven * 100)}% as given`);
    const fix = FIXES[c.id];
    assert.ok(fix, `${c.id} has no repair in fixtures`);
    const fixed = { ...bp, ...fix };
    const r = rate(fixed, c);
    assert.ok(r >= 0.6, `${c.id}: repaired robot wins only ${Math.round(r * 100)}% (-1 = over budget)`);
  }
});
