import { test } from "node:test";
import assert from "node:assert/strict";
import { ATM, G0, RHO_SEAWATER } from "../src/engine/core/units";
import { stress } from "../src/engine/pack";
import { ABYSS_CHALLENGES } from "../src/game/abyss/challenges";
import { ABYSS_PACK } from "../src/game/abyss/pack";
import { DEFAULT_SUB, HULLS, subStats, type SubDesign } from "../src/game/abyss/parts";
import { runDive, type AbyssResult } from "../src/game/abyss/sim";
import type { AbyssSpec } from "../src/game/abyss/world";
import { PACKS } from "../src/game/packs";
import { compile } from "../src/game/robotics/script";
import { ABYSS_EXPECT, SUBS } from "./fixtures/abyss";

const dive = (d: SubDesign, spec: AbyssSpec, limit = 600, seed = 5): AbyssResult => {
  const o = runDive(d, { seed, limit, spec, budget: { cost: 999 } });
  assert.ok(o.ok, o.ok ? "" : o.errors.join(" "));
  return o.result;
};
const rate = (d: SubDesign, id: string) => {
  const c = ABYSS_CHALLENGES.find((x) => x.id === id)!;
  let w = 0;
  for (let s = 1; s <= 10; s++) { const o = runDive(d, { seed: s * 131 + 7, limit: c.limit, spec: c.spec, budget: c.budget }); if (o.ok && o.result.ok) w++; }
  return w / 10;
};

test("sinking: a flooded submersible settles at the analytic terminal speed", () => {
  const d: SubDesign = { ...DEFAULT_SUB, program: "ballast(1);\nthrust(0, 0);" };
  const st = subStats(d)!;
  const net = (st.mass + st.tank.capacity * RHO_SEAWATER - RHO_SEAWATER * st.volume) * G0;
  const vt = Math.sqrt((2 * net) / (RHO_SEAWATER * st.hull.cd * st.hull.area));
  const r = dive(d, { width: [200, 200], depth: [180, 180], target: "seabed" }, 120);
  const a = r.frames.find((f) => f.t >= 30)!, b = r.frames.find((f) => f.t >= 40)!;
  const v = (b.z - a.z) / (b.t - a.t);
  assert.ok(Math.abs(v - vt) / vt < 0.03, `sinking at ${v.toFixed(3)} m/s, expected ${vt.toFixed(3)}`);
});

test("an empty tank floats: positive buoyancy keeps the sub at the surface", () => {
  const r = dive({ ...DEFAULT_SUB, program: "ballast(0);\nthrust(0, 0);" }, { width: [100, 100], depth: [50, 50], target: "seabed" }, 60);
  assert.ok(r.stats.maxDepth < 1.2);
});

test("the hull implodes where its pressure rating says it will", () => {
  const r = dive({ ...DEFAULT_SUB, tank: "large", program: "ballast(1);\nthrust(0, -1);" }, { width: [300, 300], depth: [600, 600], target: "seabed" }, 2000);
  assert.equal(r.cause, "implosion");
  const rated = ((HULLS[0].ratingAtm - 1) * ATM) / (RHO_SEAWATER * G0);
  assert.ok(Math.abs(r.stats.maxDepth - rated) < 2, `imploded at ${r.stats.maxDepth.toFixed(1)} m, rating gives ${rated.toFixed(1)} m`);
});

test("pumping ballast out costs more energy the deeper you are", () => {
  const prog = (depth: number) => `if (sense.depth < ${depth} && mem.go == 0) {\n  ballast(1);\n  thrust(1, -1);\n} else {\n  mem.go = 1;\n  ballast(0);\n  thrust(0, 0);\n}`;
  const steel = { ...DEFAULT_SUB, hull: "steel", tank: "large", thrusters: "medium", battery: "large", sensors: ["depth"] };
  const shallow = dive({ ...steel, program: prog(20) }, { width: [300, 300], depth: [550, 550], target: "seabed" }, 400);
  const deep = dive({ ...steel, program: prog(400) }, { width: [300, 300], depth: [550, 550], target: "seabed" }, 1500);
  assert.ok(deep.stats.pumpWh > shallow.stats.pumpWh * 5, `deep ${deep.stats.pumpWh.toFixed(1)} Wh vs shallow ${shallow.stats.pumpWh.toFixed(1)} Wh`);
});

test("the tether never lets the sub past the cable length", () => {
  const spec: AbyssSpec = { width: [400, 400], depth: [100, 100], target: "seabed", tetherLength: 120 };
  const r = dive({ ...DEFAULT_SUB, extras: ["tether"], program: "ballast(1);\nthrust(1, -1);" }, spec, 600);
  for (const f of r.frames) assert.ok(Math.hypot(f.x - r.world.ship.x, f.z) <= 120.01);
});

test("dives are deterministic and briefings never give positions", () => {
  const c = ABYSS_CHALLENGES[3];
  const a = runDive(SUBS.pilotAlu, { seed: 9, limit: c.limit, spec: c.spec, budget: c.budget }), b = runDive(SUBS.pilotAlu, { seed: 9, limit: c.limit, spec: c.spec, budget: c.budget });
  assert.deepEqual(a, b);
  for (const ch of ABYSS_CHALLENGES) {
    const text = Object.values(ABYSS_PACK.briefing(ch.spec)).flat().join(" ");
    assert.ok(!/\bx\s*[=:]|\(\s*\d+\s*,\s*\d+\s*\)|at x\b/i.test(text), ch.id);
  }
});

test("submersible programs use thrust and ballast, not drive", () => {
  const acts = { thrust: 2, ballast: 1, drop: 0 };
  assert.equal(compile("drive(1, 1);", [], [], { actuators: acts }).ok, false);
  const none = compile("let a = 1;", [], [], { actuators: acts });
  assert.ok(!none.ok && /never calls thrust\(\)/.test(none.errors[0].message));
  assert.ok(compile("thrust(1, 0);\nballast(0.5);\ndrop();", [], [], { actuators: acts }).ok);
  assert.equal(compile("function thrust(a, b) { return 1; }\nthrust(1, 0);", [], [], { actuators: acts }).ok, false);
});

test("every dive: its reference submersible clears it, and a simpler design does not", () => {
  assert.equal(ABYSS_CHALLENGES.length, 10);
  for (const c of ABYSS_CHALLENGES) {
    const e = ABYSS_EXPECT[c.id];
    assert.ok(e, `${c.id} has no expectation`);
    assert.ok(rate(SUBS[e.win], c.id) >= 0.7, `${c.id}: ${e.win} should clear at least 7 of 10`);
    if (e.lose) assert.ok(rate(SUBS[e.lose], c.id) <= 0.4, `${c.id}: ${e.lose} should not clear more than 4 of 10`);
  }
});

test("both editions load through the same pack interface", () => {
  assert.deepEqual(PACKS.map((p) => p.edition.id), ["proving-ground", "into-the-abyss"]);
  for (const p of PACKS) { assert.ok(p.challenges.length >= 10); assert.ok(p.scriptReference.length > 100); assert.ok(Object.keys(p.slots).length >= 4); }
  const s = stress(ABYSS_PACK, SUBS.pilotAlu, ABYSS_CHALLENGES[0], 1, 3);
  assert.ok("wins" in s && s.runs === 3);
});
