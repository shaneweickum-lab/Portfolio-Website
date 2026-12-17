import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { getChallenge } from "../src/game/robotics/briefing";
import { runChallenge } from "../src/game/robotics/sim";
import { generate, routeBetween, CHECKPOINT_R } from "../src/game/robotics/world";
import { STARTER_BLUEPRINT } from "../src/game/robotics/parts";
import { TRIALS, fingerprint, runTrial } from "../src/game/proving-ground/trials";
import { handleRequest } from "../src/game/proving-ground/protocol";
import { SessionStore } from "../src/game/proving-ground/session";

const wp = getChallenge("waypoint-run")!;
const WP_BOT = `
let turn = clamp(sense.goal_bearing * 1.5, -1, 1);
let speed = 1;
if (mem.hold > 0) { mem.hold = mem.hold - 1; turn = mem.dir; speed = 0.6; }
else if (sense.front < 4 || sense.ahead == PIT) { if (sense.goal_bearing > 0) { mem.dir = 1; } else { mem.dir = -1; } mem.hold = 10; }
drive(clamp(speed + turn * 0.5, -1, 1), clamp(speed - turn * 0.5, -1, 1));`;
const bot = { ...STARTER_BLUEPRINT, program: WP_BOT };

describe("checkpoints (multi-stage missions)", () => {
  it("every generated map has ordered, reachable checkpoints clear of hazards", () => {
    for (let i = 0; i < 40; i++) {
      const w = generate(900 + i * 17, wp.gen);
      assert.equal(w.checkpoints.length, 3);
      let prev = w.start as { x: number; y: number };
      let lastX = 0;
      for (const c of w.checkpoints) {
        assert.ok(c.x > lastX, "west to east"); lastX = c.x;
        assert.ok(routeBetween(w, prev, c, 1.5), "reachable");
        for (const r of w.rocks) assert.ok(Math.hypot(r.x - c.x, r.y - c.y) >= r.r + CHECKPOINT_R + 1.2 - 1e-9, "rock clear");
        prev = c;
      }
      assert.ok(routeBetween(w, prev, w.goal, 1.7));
    }
  });

  it("the beacon points at the current checkpoint, and the goal only counts after all of them", () => {
    let wins = 0;
    for (let i = 0; i < 30; i++) {
      const o = runChallenge(bot, { seed: 50 + i * 9, limit: wp.limit, gen: wp.gen, budget: wp.budget });
      assert.ok(o.ok, o.ok ? "" : o.errors.join());
      if (!o.ok) continue;
      const f = o.result.frames;
      assert.ok(f.every((x, k) => k === 0 || (x.cp ?? 0) >= (f[k - 1].cp ?? 0)), "stages only advance");
      if (o.result.ok) { wins++; assert.equal(f[f.length - 1].cp, 3); assert.equal(o.result.events.filter((e) => e.text.startsWith("Reached checkpoint")).length, 3); }
    }
    assert.ok(wins >= 3, `won ${wins}/30`);
  });

  it("a robot that heads straight for the goal ignoring the stages never wins", () => {
    const sloppy = { ...STARTER_BLUEPRINT, sensors: ["ranger_front", "ground", "gps", "gyro"], program: "drive(0.9, 0.9);" };
    for (let i = 0; i < 20; i++) {
      const o = runChallenge(sloppy, { seed: 70 + i, limit: wp.limit, gen: wp.gen, budget: wp.budget });
      if (o.ok) assert.equal(o.result.ok, false);
    }
  });

  it("maps without checkpoints are unaffected", () => {
    assert.deepEqual(generate(5, getChallenge("tidal-crossing")!.gen).checkpoints, []);
  });
});

describe("certification trials", () => {
  it("every trial refers to real missions and is passable in principle", () => {
    for (const t of TRIALS) {
      assert.ok(t.pass >= 1 && t.pass <= t.entries.length);
      for (const e of t.entries) assert.ok(getChallenge(e.challengeId), e.challengeId);
    }
  });

  it("running a trial is deterministic and reports why a map was lost", () => {
    const t = TRIALS[0];
    const a = runTrial(bot, t), b = runTrial(bot, t);
    assert.deepEqual(a, b);
    const broken = runTrial({ ...STARTER_BLUEPRINT, program: "let a = ;" }, t);
    assert.equal(broken.wins, 0);
    assert.ok(broken.entries.every((e) => !e.won && e.summary.length > 0));
    assert.equal(broken.passed, false);
  });

  it("each map keeps its own budget: an over-budget robot loses with the reason", () => {
    const rich = { ...STARTER_BLUEPRINT, chassis: "armored", motor: "large", battery: "large", extras: ["shield", "bumper", "repair", "solar"] };
    const r = runTrial(rich, TRIALS[0]);
    assert.ok(r.entries.every((e) => !e.won && /budget|mass/i.test(e.summary)), r.entries[0].summary);
  });

  it("a known-good robot can pass the Field Certificate sometimes, and the worker protocol returns the same result", () => {
    const direct = runTrial(STARTER_BLUEPRINT, TRIALS[0]);
    const via = handleRequest({ id: 1, kind: "trial", blueprint: STARTER_BLUEPRINT, trialId: TRIALS[0].id });
    assert.equal(via.kind, "trial");
    if (via.kind === "trial") assert.deepEqual(via.result, direct);
    const none = handleRequest({ id: 2, kind: "trial", blueprint: STARTER_BLUEPRINT, trialId: "nope" });
    if (none.kind === "trial") assert.equal(none.result, null);
  });

  it("certificates are kept per trial, the better result wins, and they persist", () => {
    const mem: Record<string, string> = {};
    const mkStore = () => new SessionStore({ getItem: (k) => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; } });
    const s = mkStore();
    s.award({ trialId: "field", wins: 4, of: 5, fingerprint: "aaaa" });
    s.award({ trialId: "field", wins: 5, of: 5, fingerprint: "bbbb" });
    s.award({ trialId: "field", wins: 4, of: 5, fingerprint: "cccc" });
    assert.equal(s.getState().certificates.length, 1);
    assert.equal(s.getState().certificates[0].wins, 5);
    const again = mkStore(); again.load();
    assert.equal(again.getState().certificates[0].fingerprint, "bbbb");
  });

  it("fingerprints differ for different designs and match for the same", () => {
    assert.equal(fingerprint("a"), fingerprint("a"));
    assert.notEqual(fingerprint("a"), fingerprint("b"));
  });
});
