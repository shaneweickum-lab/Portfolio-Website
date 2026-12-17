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
  assert.match(bad(good.replace("language: roboscript", "language: arduino-cpp")), /Controller main, line \d+/);
  assert.match(bad(good.replace("language: roboscript", "language: fortran")), /unknown language/);
  assert.match(bad(good.replace("roboscript_version: 2", "roboscript_version: 9")), /Unsupported roboscript_version/);
  assert.match(bad(good.replace("target: simulation", "target: arduino-uno")), /not available yet/);
});

test("a v2 blueprint with a fenced paste still parses", () => {
  const r = parseEnvelope("```\n" + serializeEnvelope(STARTER_BLUEPRINT) + "```");
  assert.ok(r.ok);
});

import { STARTER_CPP } from "../src/game/proving-ground/controller/cpp";
test("an arduino-cpp controller round-trips through the envelope and runs as its translation", () => {
  const bp = { ...STARTER_BLUEPRINT, sensors: ["ranger_front", "beacon"], extras: [] };
  const first = parseEnvelope(serializeEnvelope({ ...bp, cpp: STARTER_CPP, program: "" }).replace("language: roboscript", "language: arduino-cpp"));
  assert.ok(first.ok, JSON.stringify(first));
  if (!first.ok) return;
  assert.equal(first.blueprint.cpp?.trim(), STARTER_CPP.trim());
  assert.match(first.blueprint.program, /drive\(mem\.__l, mem\.__r\)/);
  const again = parseEnvelope(serializeEnvelope(first.blueprint));
  assert.ok(again.ok && again.blueprint.cpp === first.blueprint.cpp && again.blueprint.program === first.blueprint.program);
});
test("a C++ controller that names a part the robot lacks is refused with its line", () => {
  const bp = { ...STARTER_BLUEPRINT, sensors: ["beacon"], extras: [] };
  const r = parseEnvelope(serializeEnvelope({ ...bp, cpp: STARTER_CPP }));
  assert.ok(!r.ok);
  if (!r.ok) assert.match(r.errors.join(), /line 5.*not installed/);
});
