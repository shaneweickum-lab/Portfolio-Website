import { test } from "node:test";
import assert from "node:assert/strict";
import { challengeFromSpec, decodeSpec, DEFAULT_SPEC, encodeSpec, genOf, HAZARDS, normalizeSpec, type CustomSpec } from "../src/game/robotics/custom";
import { getChallenge } from "../src/game/robotics/briefing";
import { runChallenge } from "../src/game/robotics/sim";
import { generate } from "../src/game/robotics/world";
import { DEFAULT_BLUEPRINT } from "../src/game/robotics/parts";
import { intelFor } from "../src/game/robotics/intel";
import { LADDER } from "../src/game/proving-ground/curriculum/ladder";

const spec = (o: Partial<CustomSpec>): CustomSpec => normalizeSpec({ ...DEFAULT_SPEC, ...o });

test("a custom challenge round-trips through its id and resolves like any mission", () => {
  const s = spec({ name: "Pit party ✓", story: "Lots of pits.", hazards: { pits: [3, 4], crushers: [1, 1] }, limit: 75, budget: { cost: 120, mass: 50 }, requires: ["float"], blind: true });
  const id = encodeSpec(s);
  assert.ok(id.startsWith("custom~"));
  assert.ok(/^[A-Za-z0-9_~-]+$/.test(id), "id is URL safe");
  assert.deepEqual(decodeSpec(id), s);
  const c = getChallenge(id)!;
  assert.equal(c.name, "Pit party ✓");
  assert.equal(c.limit, 75);
  assert.deepEqual(c.gen.pits, [3, 4]);
  assert.deepEqual(c.requires, ["float"]);
  assert.equal(c.blind, true);
  assert.equal(getChallenge(c.id)?.name, c.name, "the normalised id resolves too");
});

test("untrusted recipes are clamped and cleaned, and garbage ids resolve to nothing", () => {
  const s = normalizeSpec({ name: "<script>alert(1)</script>", hazards: { pits: [-5, 999], nope: [1, 1], rocks: "x" }, limit: 1e9, budget: { cost: -1, mass: "a" }, checkpoints: 99, levels: 7, gate: true, requires: ["float", "laser"], allow: { chassis: ["light", "tank"], sensors: [] } });
  assert.ok(!s.name.includes("<"));
  assert.deepEqual(s.hazards, { pits: [0, 6] });
  assert.equal(s.limit, 300);
  assert.equal(s.budget.cost, 30);
  assert.equal(s.budget.mass, DEFAULT_SPEC.budget.mass);
  assert.equal(s.levels, 3);
  assert.equal(s.elevator, true, "three floors always get the elevator");
  assert.equal(s.gate, false, "gates are single-floor only");
  assert.equal(s.checkpoints, 0);
  assert.deepEqual(s.requires, ["float"]);
  assert.deepEqual(s.allow.chassis, ["light"]);
  assert.deepEqual(s.allow.sensors, []);
  for (const bad of ["custom~", "custom~%%%", "custom~" + "A".repeat(5000), "custom~bm90IGpzb24", "nope"]) assert.equal(getChallenge(bad), undefined, bad);
});

test("every hazard kind generates a routable world with no positions in the briefing", () => {
  for (const h of HAZARDS) {
    const c = challengeFromSpec(spec({ hazards: { [h.key]: [h.max, h.max] } }));
    for (let seed = 1; seed <= 5; seed++) assert.ok(generate(seed * 97, c.gen), `${h.key} seed ${seed}`);
    const text = [...c.intel.hazards, ...c.intel.terrain, ...c.intel.objects].join(" ");
    assert.ok(text.length > 0);
    assert.ok(!/\bx\s*[=:]|\by\s*[=:]|\(\s*\d+\s*,\s*\d+\s*\)/i.test(text));
  }
  for (const o of [{ levels: 2 as const, stairs: true }, { levels: 2 as const, elevator: true }, { levels: 3 as const, stairs: true }, { gate: true, cargo: true }, { checkpoints: 4 }]) {
    const g = genOf(spec(o));
    for (let seed = 1; seed <= 3; seed++) assert.ok(generate(seed * 131, g));
  }
});

test("the allowed-parts list and required equipment are enforced by the simulator", () => {
  const c = challengeFromSpec(spec({ hazards: {}, allow: { chassis: ["heavy"], sensors: ["gyro"] }, requires: ["float"] }));
  const out = runChallenge(DEFAULT_BLUEPRINT, { seed: 1, limit: c.limit, gen: c.gen, budget: c.budget, require: c.requires, allow: c.allow });
  assert.equal(out.ok, false);
  const errs = out.ok ? [] : out.errors.join(" ");
  assert.match(String(errs), /does not allow the .* chassis/);
  assert.match(String(errs), /needs a float fitted/);
});

test("briefings name every hazard kind (curriculum maps with crushers and sweepers are no longer described as open ground)", () => {
  for (const c of LADDER) {
    const g = c.gen;
    const text = [...c.intel.hazards, ...c.intel.terrain, ...c.intel.objects].join(" ").toLowerCase();
    if ((g.crushers?.[1] ?? 0) > 0) assert.match(text, /crusher/, c.id);
    if ((g.sweepers?.[1] ?? 0) > 0) assert.match(text, /sweeper/, c.id);
    if (g.gate) assert.match(text, /doorway/, c.id);
    if (g.cargo) assert.match(text, /crate/, c.id);
    assert.ok(!(text.includes("open ground") && Object.values(g).some((v) => Array.isArray(v) && v[1] > 0)), `${c.id} says open ground`);
  }
  assert.deepEqual(intelFor(genOf(spec({ hazards: {} }))).hazards, ["Nothing in the way: open ground."]);
});
