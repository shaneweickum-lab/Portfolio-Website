import test from "node:test";
import assert from "node:assert/strict";
import { parseEnvelope, serializeEnvelope } from "../src/game/proving-ground/blueprint/envelope";
import { STARTER_BLUEPRINT, serialize } from "../src/game/robotics/parts";

test("a v2 envelope round-trips a blueprint exactly, source included", () => {
  const bp = { ...STARTER_BLUEPRINT, scoutProgram: "if (sense.x > 1) {\n  send(0, 1);\n}" };
  const r = parseEnvelope(serializeEnvelope(bp, { name: "Pathfinder" }));
  assert.ok(r.ok, JSON.stringify(r));
  if (!r.ok) return;
  assert.equal(r.meta.name, "Pathfinder");
  assert.deepEqual(r.blueprint, bp);
});

test("version 1 text still imports, flagged as migrated, source untouched", () => {
  const r = parseEnvelope(serialize(STARTER_BLUEPRINT));
  assert.ok(r.ok);
  if (r.ok) { assert.equal(r.meta.migratedFrom, 1); assert.equal(r.blueprint.program.trimEnd(), STARTER_BLUEPRINT.program.trimEnd()); assert.ok(r.warnings.length); }
});

test("diagnostics: unknown part, missing controller, planned language, bad version, bad target", () => {
  const good = serializeEnvelope(STARTER_BLUEPRINT);
  const bad = (t: string) => { const r = parseEnvelope(t); assert.ok(!r.ok); return r.ok ? [] : r.errors.join(" | "); };
  assert.match(bad(good.replace("chassis: light", "chassis: wooden")), /Unknown chassis/);
  assert.match(bad(good.replace("controller main:", "controller mainx:")), /No "controller main:"|no matching hardware/);
  assert.match(bad(good.replace("language: roboscript", "language: arduino-cpp")), /planned but not executable/);
  assert.match(bad(good.replace("roboscript_version: 2", "roboscript_version: 9")), /Unsupported roboscript_version/);
  assert.match(bad(good.replace("target: simulation", "target: arduino-uno")), /not available yet/);
});

test("a v2 blueprint with a fenced paste still parses", () => {
  const r = parseEnvelope("```\n" + serializeEnvelope(STARTER_BLUEPRINT) + "```");
  assert.ok(r.ok);
});
