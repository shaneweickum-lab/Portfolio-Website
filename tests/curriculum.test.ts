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
  const names = COURSES.flatMap((c) => [...c.steps.map((s) => s.challenge), ...c.practice.map((p) => p.name)]);
  const seen = new Set<string>();
  for (const n of names) { assert.ok(!seen.has(n), `duplicate challenge name ${n}`); seen.add(n); }
  for (const c of COURSES) for (const s of c.steps) if (s.mission) assert.ok(getChallenge(s.mission), `${s.mission} missing`);
  for (const c of COURSES) for (const p of c.practice) if (p.mission) assert.ok(getChallenge(p.mission), `${p.mission} missing`);
});

import { challengeForLesson, parseLessonContext } from "../src/game/proving-ground/curriculum/links";
test("lesson links resolve built challenges only and parse safely", () => {
  const l = challengeForLesson("first-words", 1, "meet-the-chat-box");
  assert.equal(l?.id, "c1-hello-robot");
  assert.ok(l!.href.startsWith("/proving-ground?challenge=c1-hello-robot"));
  assert.equal(challengeForLesson("first-words", 99, "x"), null);
  assert.equal(challengeForLesson("clear-instructions", 1, "x"), null); // planned, not built
  assert.equal(parseLessonContext("?challenge=nope"), null);
  assert.equal(parseLessonContext("?challenge=c1-hello-robot&course=first-words&lesson=a")?.back, "/client/learning/first-words/lesson/a");
  assert.equal(parseLessonContext("?challenge=c1-hello-robot&course=../x&lesson=a")?.back, null);
});
