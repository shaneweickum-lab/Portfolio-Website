import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { compile, runTick, MEM_LIMITS } from "../src/game/robotics/script";

const ALL = ["t", "front"];
const run = (src: string, sense: Record<string, number> = {}, mem: Record<string, number> = {}, budget = 400) => {
  const c = compile(src, ALL, ALL);
  assert.ok(c.ok, c.ok ? "" : c.errors.map((e) => e.message).join("; "));
  if (!c.ok) throw new Error("x");
  return runTick(c.body, sense, mem, budget, c);
};
const errs = (src: string, opts = {}) => { const c = compile(src, ALL, ALL, opts); return c.ok ? [] : c.errors.map((e) => e.message); };

describe("RoboScript v2", () => {
  it("bounded loops add up", () => {
    const r = run("let s = 0; for i in 0..5 { s = s + i; } drive(s / 10, 0);");
    assert.equal(r.left, 1); // 0+1+2+3+4 = 10
  });

  it("loops must be bounded by written-out numbers, at most 16, at most 2 deep", () => {
    assert.ok(errs("while (1) { drive(1,1); }")[0].includes("bounded"));
    assert.ok(errs("let n = 4; for i in 0..n { } drive(1,1);").length);
    assert.ok(errs("for i in 0..17 { } drive(1,1);")[0].includes("at most 16"));
    assert.ok(errs("for i in 3..3 { } drive(1,1);").length);
    assert.ok(errs("for a in 0..2 { for b in 0..2 { for c in 0..2 { } } } drive(1,1);")[0].includes("nested"));
    assert.deepEqual(errs("for a in 0..2 { for b in 0..2 { } } drive(1,1);"), []);
  });

  it("a runaway nested loop is cut off by the cycle budget, not hung", () => {
    const r = run("let s = 0; for a in 0..16 { for b in 0..16 { s = s + 1; } } drive(1, 1);", {}, {}, 100);
    assert.equal(r.truncated, true);
  });

  it("functions take arguments, return values and keep their own locals", () => {
    const r = run("function mix(a, b) { let t = a * 2; return t + b; } let t = 5; drive(mix(1, 2) / 10, t / 10);");
    assert.ok(Math.abs(r.left - 0.4) < 1e-9);
    assert.ok(Math.abs(r.right - 0.5) < 1e-9, "the caller's t is untouched");
  });

  it("functions can call earlier or later functions but never themselves", () => {
    assert.deepEqual(errs("function a(x) { return b(x) + 1; } function b(x) { return x; } drive(a(1), 0);"), []);
    assert.ok(errs("function a(x) { return a(x); } drive(a(1), 0);")[0].includes("Recursion"));
    assert.ok(errs("function a(x) { return b(x); } function b(x) { return a(x); } drive(a(1), 0);")[0].includes("Recursion"));
  });

  it("function rules: top level only, return only inside, arity, no built-in names, limits", () => {
    assert.ok(errs("if (1) { function f() { } } drive(1,1);").length);
    assert.ok(errs("return 1; drive(1,1);")[0].includes("inside a function"));
    assert.ok(errs("function f(a) { return a; } drive(f(1, 2), 0);")[0].includes("argument"));
    assert.ok(errs("function min(a) { return a; } drive(1,1);")[0].includes("built-in"));
    assert.ok(errs("function f(a,b,c,d,e) { return 1; } drive(1,1);")[0].includes("at most 4"));
    const nine = Array.from({ length: 9 }, (_, i) => `function f${i}() { return 1; }`).join(" ");
    assert.ok(errs(nine + " drive(1,1);")[0].includes("At most 8"));
  });

  it("a function can drive the robot", () => {
    const r = run("function go(x) { drive(x, x); } go(0.5);");
    assert.equal(r.left, 0.5);
  });

  it("arrays persist between ticks, ignore out-of-range access and reject undeclared names", () => {
    const mem: Record<string, number> = {};
    const c = compile("array h[3]; h[sense.t] = sense.t + 10; h[7] = 99; drive(h[0] / 100, h[9] + h[1] / 100);", ALL, ALL);
    assert.ok(c.ok);
    if (!c.ok) return;
    runTick(c.body, { t: 0 }, mem, 100, c);
    const r = runTick(c.body, { t: 1 }, mem, 100, c);
    assert.equal(r.left, 0.1);
    assert.equal(r.right, 0.11);
    assert.equal(mem["h#7"], undefined);
    assert.ok(errs("x[0] = 1; drive(1,1);")[0].includes("no array"));
    assert.ok(errs("drive(y[0], 0);")[0].includes("no array"));
    assert.ok(errs("array a[0]; drive(1,1);").length);
    assert.ok(errs("array a[33]; drive(1,1);").length);
    assert.ok(errs("array a[2]; array a[2]; drive(1,1);")[0].includes("twice"));
  });

  it("memory is limited by the computer: named values plus array cells", () => {
    assert.deepEqual(errs("array a[8]; mem.x = 1; drive(1,1);", { memLimit: MEM_LIMITS.basic }), []);
    assert.ok(errs("array a[16]; mem.x = 1; drive(1,1);", { memLimit: MEM_LIMITS.basic })[0].includes("memory cells"));
    assert.deepEqual(errs("array a[32]; array b[16]; drive(1,1);", { memLimit: MEM_LIMITS.fast }), []);
  });

  it("the sandbox still holds: built-in names and prototype keys are rejected", () => {
    assert.ok(errs("array constructor[2]; drive(1,1);").length);
    assert.ok(errs("function toString() { return 1; } drive(1,1);").length);
    assert.ok(errs("let a = __proto__; drive(1,1);").length);
  });

  it("decimals and ranges lex correctly", () => {
    const r = run("let a = 0.25; let s = 0; for i in 0..2 { s = s + a; } drive(s, 1.5 - 0.5);");
    assert.equal(r.left, 0.5);
    assert.equal(r.right, 1);
  });

  it("old v1 programs behave the same", () => {
    const r = run("let a = 2 * 3; if (a > 5) { drive(0.5, -0.5); } else { drive(1, 1); }");
    assert.equal(r.left, 0.5);
  });
});

import { getChallenge } from "../src/game/robotics/briefing";
import { runChallenge } from "../src/game/robotics/sim";
import { STARTER_BLUEPRINT } from "../src/game/robotics/parts";
import { SessionStore } from "../src/game/proving-ground/session";

describe("RoboScript v2 in the simulation", () => {
  const V2 = `array bearings[4];
function smooth() {
  let sum = 0;
  for i in 0..4 { sum = sum + bearings[i]; }
  return sum / 4;
}
function steer(b) { return clamp(b * 1.5, -1, 1); }
mem.slot = (mem.slot + 1) % 4;
bearings[mem.slot] = sense.goal_bearing;
let turn = steer(smooth());
let speed = 1;
if (mem.hold > 0) { mem.hold = mem.hold - 1; turn = mem.dir; speed = 0.6; }
else if (sense.front < 4 || sense.ahead == PIT) { if (sense.goal_bearing > 0) { mem.dir = 1; } else { mem.dir = -1; } mem.hold = 10; }
drive(clamp(speed + turn * 0.5, -1, 1), clamp(speed - turn * 0.5, -1, 1));`;

  it("a v2 program with a loop, functions and an array runs and wins on some maps", () => {
    const c = getChallenge("tidal-crossing")!;
    let wins = 0;
    for (let i = 0; i < 30; i++) {
      const o = runChallenge({ ...STARTER_BLUEPRINT, program: V2 }, { seed: 300 + i * 11, limit: c.limit, gen: c.gen, budget: c.budget });
      assert.ok(o.ok, o.ok ? "" : o.errors.join("; "));
      if (o.ok && o.result.ok) wins++;
    }
    assert.ok(wins >= 3, `won ${wins}/30`);
  });

  it("a slower computer cannot hold as much memory as a fast one", () => {
    const c = getChallenge("tidal-crossing")!;
    const big = "array a[20]; drive(1, 1);";
    const basic = runChallenge({ ...STARTER_BLUEPRINT, cpu: "basic", program: big }, { seed: 1, limit: c.limit, gen: c.gen, budget: c.budget });
    const fast = runChallenge({ ...STARTER_BLUEPRINT, cpu: "fast", program: big }, { seed: 1, limit: c.limit, gen: c.gen, budget: c.budget });
    assert.equal(basic.ok, false);
    assert.equal(fast.ok, true);
  });

  it("Blind Mode is a saved setting and defaults off", () => {
    const mem: Record<string, string> = {};
    const store = new SessionStore({ getItem: (k) => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; } });
    assert.equal(store.getState().blind, false);
    store.set({ blind: true });
    const again = new SessionStore({ getItem: (k) => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; } });
    again.load();
    assert.equal(again.getState().blind, true);
  });
});
