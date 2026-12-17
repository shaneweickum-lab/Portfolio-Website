import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { getChallenge } from "../src/game/robotics/briefing";
import { runChallenge, SCOUT_ENERGY } from "../src/game/robotics/sim";
import { parseBlueprint, serialize, STARTER_BLUEPRINT, type Blueprint } from "../src/game/robotics/parts";

const tidal = getChallenge("tidal-crossing")!;
const opts = (seed = 1) => ({ seed, limit: tidal.limit, gen: tidal.gen, budget: { cost: 999, mass: 999 } });
const mk = (program: string, scoutProgram: string | undefined, extras = ["scout_bay"], sensors = ["ranger_front", "ground", "gps", "gyro"]): Blueprint =>
  ({ ...STARTER_BLUEPRINT, chassis: "standard", sensors, extras, program, ...(scoutProgram ? { scoutProgram } : {}) });

const FOLLOW = `
deploy();
let turn = 0;
let speed = 0.4;
if (recv(0) > 0) {
  let want = wrap(atan2(recv(1) - sense.pos_y, recv(0) - sense.pos_x) - sense.heading);
  turn = clamp(want * 1.5, -1, 1);
  speed = 1;
}
if (mem.hold > 0) { mem.hold = mem.hold - 1; turn = mem.dir; speed = 0.6; }
else if (sense.front < 4 || sense.ahead == PIT) { if (turn > 0) { mem.dir = 1; } else { mem.dir = -1; } mem.hold = 10; }
drive(clamp(speed + turn * 0.5, -1, 1), clamp(speed - turn * 0.5, -1, 1));`;
const LEAD = `
send(0, sense.x);
send(1, sense.y);
let b = sense.goal_bearing;
let go = 1;
if (sense.home_dist > 12) { go = 0; }
drive(go * clamp(0.9 + b, -1, 1), go * clamp(0.9 - b, -1, 1));`;

describe("multi-robot: the scout", () => {
  it("deploy, dock, send and recv need a scout bay; the scout cannot deploy", () => {
    const noBay = runChallenge(mk("deploy(); drive(1,1);", undefined, []), opts());
    assert.equal(noBay.ok, false);
    if (!noBay.ok) assert.ok(noBay.errors.some((e) => e.includes("needs a scout bay")));
    for (const call of ["dock();", "send(0, 1);", "let a = recv(0);"]) assert.equal(runChallenge(mk(`${call} drive(1,1);`, undefined, []), opts()).ok, false, call);
    const bad = runChallenge(mk("drive(1,1);", "deploy(); drive(1,1);"), opts());
    assert.equal(bad.ok, false);
    if (!bad.ok) assert.ok(bad.errors.some((e) => e.startsWith("Scout, line 1")));
    assert.equal(runChallenge(mk("drive(1,1);", "drive(1,1);", []), opts()).ok, false, "a scout program without a bay");
    assert.equal(runChallenge(mk("send(1);", "drive(1,1);"), opts()).ok, false, "wrong arity");
  });

  it("the scout stays docked until deployed, then flies, drains power and can be lost", () => {
    const o = runChallenge(mk("if (sense.t > 1) { deploy(); } drive(0, 0);", "drive(1, 1);"), { ...opts(), limit: 60 });
    assert.ok(o.ok);
    if (!o.ok) return;
    const f = o.result.frames;
    assert.equal(f[0].ss, 0);
    assert.equal(f[10].ss, 0, "still docked before deploy");
    assert.ok(f.some((x) => x.ss === 1), "flies");
    const dead = f.findIndex((x) => x.ss === 2);
    assert.ok(dead > 0, "runs out of power");
    assert.ok(o.result.events.some((e) => e.text === "Scout deployed.") && o.result.events.some((e) => e.text.includes("ran out of power")));
    assert.ok(Math.hypot(f[dead].sx! - f[0].sx!, f[dead].sy! - f[0].sy!) > 5, "it flew away");
    assert.ok(SCOUT_ENERGY > 0);
  });

  it("messages arrive one tick later, and not at all beyond range", () => {
    // The main robot shouts 1 on channel 0; the scout drives at that speed.
    const o = runChallenge(mk("deploy(); send(0, 1); drive(0, 0);", "drive(recv(0), recv(0));"), { ...opts(), limit: 4 });
    assert.ok(o.ok);
    if (!o.ok) return;
    const f = o.result.frames;
    assert.equal(f[0].sx, o.result.world.start.x, "nothing heard on the first tick");
    assert.ok(f[1].sx! > f[0].sx!, "moves once the message arrives");
    // Beyond 25 units the scout stops hearing: it speeds up only while it hears the main robot.
    const far = runChallenge(mk("deploy(); send(0, 1); drive(0, 0);", "let v = 0.2; if (recv(0) > 0) { v = 1; } drive(v, v);"), { ...opts(), limit: 30 });
    assert.ok(far.ok);
    if (!far.ok) return;
    const ff = far.result.frames;
    const dist = ff.map((x) => Math.hypot(x.sx! - x.x, x.sy! - x.y));
    const out = dist.findIndex((d) => d > 25);
    assert.ok(out > 10, "it does leave range");
    const speedAt = (i: number) => Math.hypot(ff[i + 1].sx! - ff[i].sx!, ff[i + 1].sy! - ff[i].sy!) / 0.05;
    assert.ok(speedAt(out - 5) > 3, "fast while it hears the main robot");
    assert.ok(speedAt(out + 5) < 1.2, "slow once the link is lost");
  });

  it("docking needs the scout nearby and recharges it", () => {
    const o = runChallenge(mk("deploy(); if (sense.t > 3) { dock(); } drive(0, 0);", "drive(0.2, 0.2);"), { ...opts(), limit: 8 });
    assert.ok(o.ok);
    if (!o.ok) return;
    const text = o.result.events.map((e) => e.text);
    assert.ok(text.some((x) => x.includes("docked")), text.join("|"));
    assert.equal(o.result.frames[o.result.frames.length - 1].ss, 0);
    const far = runChallenge(mk("deploy(); if (sense.t > 3) { dock(); } drive(0, 0);", "drive(1, 1);"), { ...opts(), limit: 8 });
    assert.ok(far.ok);
    if (far.ok) assert.ok(far.result.events.some((e) => e.text.includes("more than 2.5 units")));
  });

  it("shared perception: a robot with no beacon can follow its scout to the goal", () => {
    let wins = 0;
    for (let i = 0; i < 30; i++) {
      const o = runChallenge(mk(FOLLOW, LEAD), opts(400 + i * 13));
      assert.ok(o.ok, o.ok ? "" : o.errors.join("; "));
      if (o.ok && o.result.ok) wins++;
    }
    assert.ok(wins >= 3, `followed the scout to the goal on ${wins}/30 maps`);
  });

  it("without the scout's messages the same robot does far worse", () => {
    let withScout = 0, without = 0;
    for (let i = 0; i < 30; i++) {
      const seed = 400 + i * 13;
      const a = runChallenge(mk(FOLLOW, LEAD), opts(seed)), b = runChallenge(mk(FOLLOW, "drive(0, 0);"), opts(seed));
      if (a.ok && a.result.ok) withScout++;
      if (b.ok && b.result.ok) without++;
    }
    assert.ok(withScout > without + 2, `with ${withScout}, without ${without}`);
  });

  it("the scout program survives the copy-and-paste blueprint text", () => {
    const bp = mk(FOLLOW, LEAD);
    const back = parseBlueprint(serialize(bp));
    assert.ok(back.ok);
    if (back.ok) { assert.equal(back.blueprint.scoutProgram?.trim(), LEAD.trim()); assert.equal(back.blueprint.program.trim(), FOLLOW.trim()); }
    const plain = parseBlueprint(serialize(STARTER_BLUEPRINT));
    assert.ok(plain.ok);
    if (plain.ok) assert.equal(plain.blueprint.scoutProgram, undefined);
  });

  it("robots without a bay run exactly as before (no scout fields in frames)", () => {
    const o = runChallenge(STARTER_BLUEPRINT, opts());
    assert.ok(o.ok);
    if (o.ok) assert.equal(o.result.frames[0].ss, undefined);
  });
});
