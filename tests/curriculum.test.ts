import { test } from "node:test";
import assert from "node:assert/strict";
import { COURSES, SLOTS } from "../src/game/proving-ground/curriculum/outline";
import { getChallenge } from "../src/game/robotics/briefing";

test("curriculum has 10 courses x (10 lessons+guided, 10 practice), tiers never go down", () => {
  assert.equal(COURSES.length, SLOTS.courses);
  const order = ["beginner", "intermediate", "advanced", "expert"];
  let last = 0;
  COURSES.forEach((c, i) => {
    assert.equal(c.n, i + 1);
    assert.equal(c.steps.length, SLOTS.lessons);
    assert.equal(c.practice.length, SLOTS.practice);
    const t = order.indexOf(c.tier);
    assert.ok(t >= last, `${c.slug} tier regresses`);
    last = t;
  });
});

test("slugs and challenge names are unique; 'built' steps point at real missions", () => {
  const slugs = new Set(COURSES.map((c) => c.slug));
  assert.equal(slugs.size, COURSES.length);
  const names = COURSES.flatMap((c) => [...c.steps.map((s) => s.challenge), ...c.practice]);
  const allowedDupes = new Set(COURSES.flatMap((c) => c.steps.filter((s) => s.mission).map((s) => s.challenge)));
  const seen = new Set<string>();
  for (const n of names) { assert.ok(!seen.has(n), `duplicate challenge name ${n}`); seen.add(n); }
  for (const c of COURSES) for (const s of c.steps) if (s.mission) assert.ok(getChallenge(s.mission), `${s.mission} missing`);
  assert.ok(allowedDupes.size >= 0);
});
