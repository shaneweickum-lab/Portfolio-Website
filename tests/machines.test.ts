import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { CHALLENGES, getChallenge } from "../src/game/robotics/briefing";
import { runChallenge } from "../src/game/robotics/sim";
import { generate, gateRects } from "../src/game/robotics/world";
import { STARTER_BLUEPRINT, type Blueprint } from "../src/game/robotics/parts";

const STEER = `
let turn = clamp(__B__ * 1.5, -1, 1);
let speed = 1;
if (mem.hold > 0) { mem.hold = mem.hold - 1; turn = mem.dir; speed = 0.6; }
else if (sense.front < 4 || sense.ahead == PIT) { if (__B__ > 0) { mem.dir = 1; } else { mem.dir = -1; } mem.hold = 10; }
drive(clamp(speed + turn * 0.5, -1, 1), clamp(speed - turn * 0.5, -1, 1));`;

const GATE_BOT = `
let b = sense.goal_bearing;
if (mem.thru == 0) {
  if (sense.door_open == 0) { b = sense.button_bearing; } else { b = sense.door_bearing; }
  if (sense.door_open == 1 && sense.door_dist < 2.5) { mem.thru = 1; }
}
${STEER.replace(/__B__/g, "b")}`;

const CARGO_BOT = `
let b = sense.goal_bearing;
if (mem.have == 0) {
  b = sense.crate_bearing;
  if (sense.crate_dist < 1.8) { grab(); mem.have = 1; }
} else {
  grab();
  if (mem.thru == 0) {
    if (sense.door_open == 0) { b = sense.button_bearing; } else { b = sense.door_bearing; }
    if (sense.door_open == 1 && sense.door_dist < 2.5) { mem.thru = 1; }
  }
}
${STEER.replace(/__B__/g, "b")}`;

const bot = (program: string, extras: string[]): Blueprint => ({ ...STARTER_BLUEPRINT, chassis: "standard", sensors: ["ranger_front", "ground", "beacon", "machine"], extras, program });
function wins(id: string, bp: Blueprint, n = 30) {
  const c = getChallenge(id)!;
  let w = 0;
  for (let i = 0; i < n; i++) { const o = runChallenge(bp, { seed: 1000 + i * 7, limit: c.limit, gen: c.gen, budget: c.budget }); assert.ok(o.ok, o.ok ? "" : o.errors.join()); if (o.ok && o.result.ok) w++; }
  return w;
}

describe("machines: gate and cargo", () => {
  it("every generated gate map has a wall, a reachable button side and a clear doorway", () => {
    for (const id of ["vault-run", "cargo-run"]) {
      const c = getChallenge(id)!;
      for (let i = 0; i < 40; i++) {
        const w = generate(500 + i * 13, c.gen);
        assert.ok(w.gate, "gate");
        assert.ok(w.start.x < w.gate!.wx && w.goal.x > w.gate!.wx + 1);
        assert.ok(w.gate!.button.x < w.gate!.wx - 2, "button on the start side");
        for (const r of w.rocks) assert.ok(Math.hypot(r.x - (w.gate!.wx + 0.5), r.y - w.gate!.y) >= r.r + 4.2 - 1e-9, "doorway clear");
        assert.equal(gateRects(w.gate!, true).length, 2);
        assert.equal(gateRects(w.gate!, false).length, 3);
        if (id === "cargo-run") assert.ok(w.crate);
      }
    }
  });

  it("the same seed gives the same gate world", () => {
    const c = getChallenge("cargo-run")!;
    assert.deepEqual(generate(77, c.gen), generate(77, c.gen));
  });

  it("a robot that opens the door and drives through can win Vault Run", () => {
    const n = wins("vault-run", bot(GATE_BOT, []));
    assert.ok(n >= 5, `won ${n}/30`);
  });

  it("the door only opens by the button: every win, even by a robot that ignores it, pressed it first", () => {
    const c = getChallenge("vault-run")!;
    for (let i = 0; i < 30; i++) {
      const o = runChallenge({ ...STARTER_BLUEPRINT, sensors: ["ranger_front", "ground", "beacon"], extras: [] }, { seed: 1000 + i * 7, limit: c.limit, gen: c.gen, budget: c.budget });
      if (o.ok && o.result.ok) assert.ok(o.result.events.some((e) => e.text.includes("Pressed the floor button")), `seed ${i} won through a shut door`);
    }
  });

  it("Cargo Run needs the crate: a robot that ignores it never wins", () => {
    assert.equal(wins("cargo-run", bot(GATE_BOT, ["grabber"])), 0);
  });

  it("a robot with a grabber can fetch the crate, open the door and deliver it", () => {
    const n = wins("cargo-run", bot(CARGO_BOT, ["grabber"]));
    assert.ok(n >= 3, `won ${n}/30`);
  });

  it("grab() with no grabber fitted is a compile error (the API follows the hardware)", () => {
    const c = getChallenge("cargo-run")!;
    const o = runChallenge(bot(CARGO_BOT, []), { seed: 1, limit: c.limit, gen: c.gen, budget: c.budget });
    assert.equal(o.ok, false);
    if (!o.ok) assert.ok(o.errors.some((e) => e.includes("needs a grabber")));
  });

  it("the scripts reject extra arguments", () => {
    const c = getChallenge("cargo-run")!;
    const o = runChallenge(bot("grab(1); drive(1,1);", ["grabber"]), { seed: 1, limit: c.limit, gen: c.gen, budget: c.budget });
    assert.equal(o.ok, false);
  });

  it("existing challenges are unchanged: none have a gate or crate", () => {
    for (const c of CHALLENGES.filter((x) => !x.gen.gate && !x.gen.cargo)) { const w = generate(5, c.gen); assert.equal(w.gate, null); assert.equal(w.crate, null); }
  });
});
