import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { SEEKER_SCENARIOS, SCENARIO_BY_ID } from "../src/data/seeker-scenarios";
import { MAX_QUESTION, MAX_SEEKER } from "../src/lib/studio";

describe("practice seeker scenarios", () => {
  it("has at least 100, each complete, with unique ids and names", () => {
    assert.ok(SEEKER_SCENARIOS.length >= 100);
    assert.equal(new Set(SEEKER_SCENARIOS.map((s) => s.id)).size, SEEKER_SCENARIOS.length);
    assert.equal(new Set(SEEKER_SCENARIOS.map((s) => s.name)).size, SEEKER_SCENARIOS.length);
    for (const s of SEEKER_SCENARIOS) {
      for (const f of [s.name, s.question, s.look, s.wearing, s.demeanor]) assert.ok(f.trim().length >= 3, `scenario ${s.id} has an empty field`);
      assert.ok(s.name.length <= MAX_SEEKER && s.question.length <= MAX_QUESTION, `scenario ${s.id} too long`);
      assert.ok(s.look.length < 300 && s.wearing.length < 300 && s.demeanor.length < 400, `scenario ${s.id} description is long`);
      assert.equal(SCENARIO_BY_ID[s.id], s);
    }
  });
  it("ids are positions, so readings keep pointing at the same person", () => {
    SEEKER_SCENARIOS.forEach((s, i) => assert.equal(s.id, i + 1));
    assert.equal(SEEKER_SCENARIOS[1].name, "Theo");
  });
});
