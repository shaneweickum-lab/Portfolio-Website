import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { STARTER_BLUEPRINT, DEFAULT_BLUEPRINT, SENSORS, senseNamesFor, serialize, type Blueprint } from "../src/game/robotics/parts";
import { compile } from "../src/game/robotics/script";
import { runChallenge } from "../src/game/robotics/sim";
import { CHALLENGES } from "../src/game/robotics/briefing";
import { handleRequest } from "../src/game/proving-ground/protocol";
import { SessionStore, runRequestOf, BLUEPRINT_KEY, SESSION_KEY } from "../src/game/proving-ground/session";
import { metricsOf } from "../src/game/proving-ground/metrics";
import { QUALITIES } from "../src/game/proving-ground/quality";

class Mem { m = new Map<string, string>(); getItem(k: string) { return this.m.get(k) ?? null; } setItem(k: string, v: string) { this.m.set(k, v); } }

describe("Proving Ground session", () => {
  it("shares one blueprint and challenge across scenes and persists them", () => {
    const mem = new Mem();
    const a = new SessionStore(mem);
    a.setChallenge("gauntlet");
    a.setBlueprint(STARTER_BLUEPRINT);
    a.go("workshop");
    const b = new SessionStore(mem);
    b.load();
    assert.equal(b.getState().challengeId, "gauntlet");
    assert.equal(serialize(b.getState().blueprint), serialize(STARTER_BLUEPRINT));
    assert.equal(b.getState().scene, "menu", "the scene itself is not restored");
    assert.equal(b.getState().started, true);
  });
  it("notifies subscribers and keeps state immutable between updates", () => {
    const s = new SessionStore();
    let n = 0;
    const off = s.subscribe(() => n++);
    const before = s.getState();
    s.go("mission");
    assert.notEqual(s.getState(), before);
    assert.equal(before.scene, "menu");
    off(); s.go("lab");
    assert.equal(n, 1);
  });
  it("survives corrupt or hostile stored data", () => {
    const mem = new Mem();
    mem.setItem(BLUEPRINT_KEY, "chassis: <script>");
    mem.setItem(SESSION_KEY, '{"challengeId":"nope","quality":"ultra","library":[1,{"id":"x"}]}');
    const s = new SessionStore(mem);
    s.load();
    assert.equal(s.getState().quality, "medium");
    assert.equal(s.getState().library.length, 0);
    assert.equal(s.getState().challengeId, CHALLENGES[0].id);
    mem.setItem(SESSION_KEY, "{not json");
    new SessionStore(mem).load();
  });
  it("saves, loads and removes blueprints in the library", () => {
    const s = new SessionStore(new Mem());
    s.setBlueprint(STARTER_BLUEPRINT);
    s.saveToLibrary("Starter");
    s.setBlueprint(DEFAULT_BLUEPRINT);
    const id = s.getState().library[0].id;
    assert.ok(s.loadFromLibrary(id));
    assert.equal(s.getState().blueprint.chassis, STARTER_BLUEPRINT.chassis);
    s.removeFromLibrary(id);
    assert.equal(s.getState().library.length, 0);
  });
});

describe("Simulation worker protocol", () => {
  it("gives exactly the same result as running the simulation directly", () => {
    const s = new SessionStore();
    s.setChallenge("tidal-crossing");
    s.setBlueprint(STARTER_BLUEPRINT);
    const { blueprint, options } = runRequestOf(s.getState(), 4242);
    const direct = runChallenge(blueprint, options);
    const viaWorker = handleRequest({ id: 1, kind: "run", blueprint, options });
    assert.equal(viaWorker.kind, "run");
    assert.deepEqual(viaWorker.outcome, direct);
  });
  it("never lets graphics quality reach the simulation", () => {
    const base = new SessionStore();
    base.setBlueprint(STARTER_BLUEPRINT);
    const results = QUALITIES.map((q) => {
      const s = new SessionStore();
      s.setBlueprint(STARTER_BLUEPRINT);
      s.set({ quality: q });
      const req = runRequestOf(s.getState(), 77);
      assert.ok(!JSON.stringify(req).includes(q === "medium" ? "\"quality\"" : q), "request contains no quality");
      return JSON.stringify(runChallenge(req.blueprint, req.options));
    });
    assert.equal(new Set(results).size, 1);
  });
});

describe("Hidden information", () => {
  const FORBIDDEN = ["seed", "world", "map", "x", "y", "pos", "hidden", "rocks", "pits", "elevator", "stairs_x"];
  it("no sensor exposes world internals by name", () => {
    for (const s of SENSORS) for (const r of s.reads) assert.ok(!FORBIDDEN.includes(r), `${s.id} reads ${r}`);
  });
  it("a controller cannot read values it has no hardware for, or anything about the world", () => {
    const bp: Blueprint = { ...STARTER_BLUEPRINT, sensors: [] };
    const all = senseNamesFor(STARTER_BLUEPRINT);
    for (const name of ["seed", "world", "x", "y", "goal_bearing", "lift_state"]) {
      const c = compile(`let a = sense.${name}; drive(a, a);`, senseNamesFor(bp), all);
      assert.equal(c.ok, false, `sense.${name} should not compile`);
    }
  });
  it("the program cannot reach the host: no globals, no strings, no calls beyond the built-ins", () => {
    const all = senseNamesFor(STARTER_BLUEPRINT);
    for (const src of ["window.alert(1);", "let a = fetch(1); drive(a, a);", "drive(constructor, 1);", "let s = \"x\"; drive(1, 1);", "eval(1);", "mem.constructor = 1; drive(1, 1);", "let a = __proto__; drive(a, a);", "let a = toString; drive(a, a);"]) {
      assert.equal(compile(src, all, all).ok, false, src);
    }
  });
});

describe("Debrief metrics", () => {
  it("derives measurements from the recorded run", () => {
    const c = CHALLENGES.find((x) => x.id === "tidal-crossing")!;
    const o = runChallenge(STARTER_BLUEPRINT, { seed: 9, limit: c.limit, gen: c.gen, budget: c.budget });
    assert.ok(o.ok);
    if (!o.ok) return;
    const m = metricsOf(o.result);
    assert.ok(m.distance > 0);
    assert.ok(m.routeEfficiency > 0 && m.routeEfficiency <= 1);
    assert.ok(m.timeSeconds > 0);
  });
});

import { programFingerprint, UPLOAD_MISSING, UPLOAD_STALE } from "../src/game/proving-ground/session";
import { test } from "node:test";
test("a robot with no uploaded program cannot launch; editing the program makes the upload stale", () => {
  const s = new SessionStore(null);
  assert.deepEqual(s.buildProblems(), [UPLOAD_MISSING]);
  s.upload();
  assert.deepEqual(s.buildProblems(), []);
  const bp = s.getState().blueprint;
  s.set({ blueprint: { ...bp, program: bp.program + "\n// edit" } });
  assert.deepEqual(s.buildProblems(), [UPLOAD_STALE]);
  s.upload();
  assert.equal(s.getState().uploaded, programFingerprint(s.getState().blueprint));
  assert.deepEqual(s.buildProblems(), []);
});
