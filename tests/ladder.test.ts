import { test } from "node:test";
import assert from "node:assert/strict";
import { LADDER } from "../src/game/proving-ground/curriculum/ladder";
import { runChallenge } from "../src/game/robotics/sim";
import { statsOf } from "../src/game/robotics/parts";
import { REFERENCES, NAIVE, FIXES, SOLUTIONS, designByName, BUY_EVERYTHING } from "./fixtures/references";

const SEEDS = 20;
const rate = (bp: Parameters<typeof runChallenge>[0], c: (typeof LADDER)[number]) => {
  const st = statsOf(bp);
  if (st.cost > c.budget.cost || st.mass > c.budget.mass) return -1;
  let w = 0;
  for (let s = 1; s <= SEEDS; s++) { const o = runChallenge(bp, { seed: s * 131 + 7, limit: c.limit, gen: c.gen, budget: c.budget, ...(c.requires ? { require: c.requires } : {}) }); if (o.ok && o.result.ok) w++; }
  return w / SEEDS;
};

test("ladder ids and names are unique", () => {
  assert.equal(new Set(LADDER.map((c) => c.id)).size, LADDER.length);
  assert.equal(new Set(LADDER.map((c) => c.name)).size, LADDER.length);
});

test("every curriculum challenge is winnable within its budget (best reference wins >= 60% of maps)", () => {
  for (const c of LADDER) {
    if (c.given) continue; // "given robot" challenges are proved by the repair test below
    const best = Math.max(...Object.values(REFERENCES).map((bp) => rate(bp, c)), ...(SOLUTIONS[c.id] ?? []).map((n) => rate(designByName(n), c)));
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
  assert.ok(given.length >= 60);
  for (const c of given) {
    const bp = c.given!.blueprint;
    const asGiven = rate(bp, c); // -1 means over budget, which counts as failing
    let starts = true;
    if (asGiven >= 0) { const o = runChallenge(bp, { seed: 1, limit: c.limit, gen: c.gen, budget: c.budget, ...(c.requires ? { require: c.requires } : {}) }); starts = o.ok; }
    if (starts && asGiven >= 0) assert.ok(asGiven <= (c.id.startsWith("c3") ? 0.4 : 0.6), `${c.id}: the flawed robot wins ${Math.round(asGiven * 100)}% as given`);
    const fix = FIXES[c.id];
    assert.ok(fix, `${c.id} has no repair in fixtures`);
    const fixed = { ...bp, ...fix };
    const r = rate(fixed, c);
    if (c.target) assert.ok(r * 10 >= c.target, `${c.id}: the repair's win rate does not cover the target of ${c.target}`);
    assert.ok(r >= 0.6, `${c.id}: repaired robot wins only ${Math.round(r * 100)}% (-1 = over budget)`);
  }
});

test("Course 5: a robot that steers but does not sense the ground loses most maps, a ground-sensing one wins them", () => {
  for (const c of LADDER.filter((x) => x.id.startsWith("c5"))) {
    const blind = rate(REFERENCES.steerLight, c);
    const sensing = Math.max(rate(REFERENCES.pitRobot, c), rate(REFERENCES.pitRobotFloat, c), rate(REFERENCES.pitArmor, c));
    assert.ok(blind <= 0.65, `${c.id}: steering alone wins ${Math.round(blind * 100)}%`);
    assert.ok(sensing >= 0.65, `${c.id}: the sensing robot wins only ${Math.round(sensing * 100)}%`);
  }
});

test("Course 6: the listed designs fit and win, and 'buy everything' never fits the budget", () => {
  const c6 = LADDER.filter((x) => x.id.startsWith("c6"));
  assert.equal(c6.length, 18);
  for (const c of c6) {
    const names = SOLUTIONS[c.id];
    assert.ok(names?.length, `${c.id} lists no solution`);
    for (const n of names) {
      const r = rate(designByName(n), c);
      assert.ok(r >= 0.6, `${c.id}: ${n} wins ${Math.round(r * 100)}% (-1 = over budget)`);
    }
    assert.equal(rate(BUY_EVERYTHING, c), -1, `${c.id}: buying everything fits the budget`);
  }
});
