import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { getChallenge } from "../src/game/robotics/briefing";
import { runChallenge } from "../src/game/robotics/sim";
import { generate, routeBetween, CHARGER_R } from "../src/game/robotics/world";
import { statsOf, validate } from "../src/game/robotics/parts";
import { normalizeSpec, genOf, encodeSpec, decodeSpec } from "../src/game/robotics/custom";
import { PIT_STOP_NO_CHARGE, PIT_STOP_REF } from "./fixtures/references";

const ps = getChallenge("pit-stop")!;
const opt = (seed: number) => ({ seed, limit: ps.limit, gen: ps.gen, budget: ps.budget, allow: ps.allow });

describe("charging stations", () => {
  it("every Pit Stop map has two reachable stations clear of rocks and pits", () => {
    for (let i = 0; i < 30; i++) {
      const w = generate(700 + i * 31, ps.gen);
      assert.equal(w.chargers.length, 2);
      for (const c of w.chargers) {
        assert.ok(routeBetween(w, w.start, c, 1.6) && routeBetween(w, c, w.goal, 1.6));
        for (const r of [...w.rocks, ...w.pits]) assert.ok(Math.hypot(r.x - c.x, r.y - c.y) >= r.r + CHARGER_R + 1.2 - 1e-9);
      }
    }
  });

  it("maps without chargers are unchanged", () => {
    const tc = getChallenge("tidal-crossing")!;
    const w = generate(42, tc.gen);
    assert.deepEqual(w.chargers, []);
    assert.deepEqual(generate(42, { ...tc.gen, chargers: 0 }), w);
  });

  it("the reference robot fits the rules", () => {
    assert.deepEqual(validate(PIT_STOP_REF, ps.budget), []);
    assert.ok(statsOf(PIT_STOP_REF).capacity === 60);
  });

  it("charging makes the mission winnable; never charging usually runs flat", () => {
    let withCharge = 0, without = 0, flat = 0, charged = 0;
    for (let i = 0; i < 20; i++) {
      const a = runChallenge(PIT_STOP_REF, opt(3000 + i * 13));
      const b = runChallenge(PIT_STOP_NO_CHARGE, opt(3000 + i * 13));
      assert.ok(a.ok && b.ok);
      if (a.ok && a.result.ok) withCharge++;
      if (a.ok) charged += a.result.stats.charged;
      if (b.ok && b.result.ok) without++;
      if (b.ok && b.result.cause === "battery") flat++;
    }
    assert.ok(withCharge >= 13, `charging robot cleared ${withCharge}/20`);
    assert.ok(without <= 8, `non-charging robot cleared ${without}/20`);
    assert.ok(flat >= 10, `non-charging robot ran flat ${flat}/20`);
    assert.ok(charged > 0);
  });

  it("the dock finder reads 99 on maps without stations and charging stays 0", () => {
    const tc = getChallenge("tidal-crossing")!;
    const bp = { ...PIT_STOP_REF, battery: "small", program: "mem.d = sense.dock_dist; mem.c = sense.charging; if (mem.d != 99 || mem.c != 0) { drive(-1, 1); } else { drive(1, 1); }" };
    const r = runChallenge(bp, { seed: 9, limit: 5, gen: tc.gen, budget: { cost: 999, mass: 999 } });
    assert.ok(r.ok);
    if (r.ok) assert.ok(r.result.frames.every((f) => f.l === 1 || f.l === 0), "never saw a station");
  });

  it("player-made challenges can place charging stations and keep them through a share link", () => {
    const s = normalizeSpec({ chargers: 9, hazards: {} });
    assert.equal(s.chargers, 3);
    assert.equal(genOf(s).chargers, 3);
    assert.equal(decodeSpec(encodeSpec(s))?.chargers, 3);
    assert.equal(normalizeSpec({ chargers: 2, levels: 2 }).chargers, 0);
  });
});
