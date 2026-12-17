import test from "node:test";
import assert from "node:assert/strict";
import { translateCpp } from "../src/game/proving-ground/controller/cpp";
import { compile } from "../src/game/robotics/script";
import { STARTER_BLUEPRINT, senseNamesFor, type Blueprint } from "../src/game/robotics/parts";
import { runChallenge } from "../src/game/robotics/sim";
import { CHALLENGES } from "../src/game/robotics/briefing";

const BP: Blueprint = { ...STARTER_BLUEPRINT, sensors: ["ranger_front", "beacon", "gyro"] };
const GOOD = `#include <RoboScript.h>
Motor left("left_motor");
Motor right("right_motor");
DistanceSensor front("ranger_front");
GoalSensor goal("beacon");
int hold = 0;
float dir = 1;
float steer(float b) { return constrain(b * 1.5, -1, 1); }
void setup() { hold = 0; }
void loop() {
  float turn = steer(goal.bearing());
  float speed = 1;
  if (hold > 0) { hold--; turn = dir; speed = 0.6; }
  else if (front.readCM() < 400) { if (goal.bearing() > 0) { dir = 1; } else { dir = -1; } hold = 10; }
  left.setSpeed(constrain(speed + turn * 0.5, -1, 1));
  right.setSpeed(constrain(speed - turn * 0.5, -1, 1));
}`;

const t = (src: string, bp = BP) => translateCpp(src, bp);
const errs = (src: string, bp = BP) => { const r = t(src, bp); assert.ok(!r.ok, "expected failure"); return r.ok ? [] : r.errors; };

test("a typical Arduino-style controller translates and compiles", () => {
  const r = t(GOOD); assert.ok(r.ok, JSON.stringify(r));
  if (!r.ok) return;
  const c = compile(r.source, senseNamesFor(BP), senseNamesFor({ ...BP, sensors: ["ranger_front", "ranger_sides", "ground", "beacon", "gyro", "odometer", "radar", "lidar", "bump", "slip", "gps", "transit", "machine", "wind"] }));
  assert.ok(c.ok, JSON.stringify(c) + "\n" + r.source);
});

test("the translated controller drives a robot through real challenges", () => {
  const r = t(GOOD); assert.ok(r.ok); if (!r.ok) return;
  const ch = CHALLENGES.find((c) => c.id === "tidal-crossing")!;
  let wins = 0, moved = 0;
  for (let seed = 1; seed <= 12; seed++) {
    const o = runChallenge({ ...BP, program: r.source }, { seed, limit: ch.limit, gen: ch.gen, budget: ch.budget });
    assert.ok(o.ok, o.ok ? "" : o.errors.join());
    if (o.ok) { if (o.result.ok) wins++; if (o.result.progress > 0.2) moved++; }
  }
  assert.ok(wins >= 1 && moved >= 8, `wins ${wins}, moved ${moved}`);
});

test("setup runs once and globals persist between loop calls", () => {
  const r = t(`#include <RoboScript.h>\nMotor left("left_motor");\nint n = 5;\nvoid setup() { n = n + 100; }\nvoid loop() { n++; left.setSpeed(0); }`, BP);
  assert.ok(r.ok); if (!r.ok) return;
  assert.match(r.source, /mem\.__init == 0/); assert.match(r.source, /mem\.n = 5/); assert.match(r.source, /mem\.n = mem\.n \+ 1;/);
});

test("component binding is checked against the blueprint", () => {
  assert.match(errs(`#include <RoboScript.h>\nDistanceSensor s("ranger_sides");\nvoid loop(){}`)[0].message, /not installed/);
  assert.match(errs(`#include <RoboScript.h>\nMotor m("ranger_front");\nvoid loop(){}`)[0].message, /is a DistanceSensor, not a Motor/);
  assert.match(errs(`#include <RoboScript.h>\nGripper g("grabber");\nvoid loop(){}`)[0].message, /not installed/);
  const grab = translateCpp(`#include <RoboScript.h>\nGripper g("grabber");\nvoid loop(){ g.close(); }`, { ...BP, extras: ["grabber"] });
  assert.ok(grab.ok);
});

test("unsupported C++ is refused with the right line and a reason", () => {
  const cases: [string, RegExp][] = [
    ["while (1) { }", /while loops are not available/], ["delay(100);", /delay\(\) blocks/], ["Serial.println(1);", /Serial output/],
    ["float x = random(3);", /random\(\)/], ["int x = 1 ? 2 : 3;", /ternary/], ["int x = 5 & 3;", /Bit operation/], ["String s;", /Strings/],
    ["pinMode(3, OUTPUT);", /hardware backend/], ["int x = (int)2.5;", /Cast \(int\)/], ["float y = nothere;", /not declared/],
  ];
  for (const [body, re] of cases) { const e = errs(`#include <RoboScript.h>\nvoid loop() {\n${body}\n}`); assert.match(e[0].message, re, body); assert.equal(e[0].line, 3, body); }
  assert.match(errs(`#include <Servo.h>\nvoid loop(){}`)[0].message, /Only #include <RoboScript.h>/);
  assert.match(errs(`#include <RoboScript.h>\nvoid setup(){}`)[0].message, /No loop\(\)/);
});

test("bounded for loops need literal bounds", () => {
  const ok = t(`#include <RoboScript.h>\nfloat a[4];\nvoid loop() { for (int i = 0; i < 4; i++) { a[i] = i * 2; } }`); assert.ok(ok.ok);
  if (ok.ok) assert.match(ok.source, /for i in 0\.\.4 \{/);
  assert.match(errs(`#include <RoboScript.h>\nvoid loop() { int n = 3; for (int i = 0; i < n; i++) { } }`)[0].message, /whole numbers/);
});

test("millis is simulated time and int division is flagged", () => {
  const r = t(`#include <RoboScript.h>\nMotor left("left_motor");\nvoid loop() { int h = 7 / 2; if (millis() > 1000) { left.setSpeed(1); } }`);
  assert.ok(r.ok); if (!r.ok) return;
  assert.match(r.source, /sense\.t \* 1000/); assert.ok(r.warnings.length);
});

test("errors in the translated program map back to C++ lines", () => {
  const r = t(`#include <RoboScript.h>\nMotor left("left_motor");\nvoid loop() {\n  left.setSpeed(1);\n}`);
  assert.ok(r.ok); if (!r.ok) return;
  assert.equal(r.lineMap.length, r.source.split("\n").length);
});

import { DEFAULT_BLUEPRINT } from "../src/game/robotics/parts";
import { STARTER_CPP } from "../src/game/proving-ground/controller/cpp";
test("the C++ starter fits the basic computer's cycle budget", () => {
  const bp = { ...DEFAULT_BLUEPRINT, sensors: ["ranger_front", "beacon"] } as Blueprint;
  const r = translateCpp(STARTER_CPP, bp); assert.ok(r.ok); if (!r.ok) return;
  const ch = CHALLENGES[0];
  for (let seed = 1; seed <= 5; seed++) {
    const o = runChallenge({ ...bp, program: r.source }, { seed, limit: ch.limit, gen: ch.gen, budget: ch.budget });
    assert.ok(o.ok); if (o.ok) assert.ok(o.result.events.every((e) => !/out of cycles/.test(e.text)), "no cycle cut-off on the basic computer");
  }
});

import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
test("the C++ starter and the sample controller are valid C++ (checked with a real compiler when one is installed)", (ctx) => {
  const cxx = spawnSync("g++", ["--version"]);
  if (cxx.status !== 0) { ctx.skip("no g++ available"); return; }
  const dir = mkdtempSync(join(tmpdir(), "cppcheck-"));
  for (const [name, src] of [["starter", STARTER_CPP], ["sample", GOOD]] as const) {
    const f = join(dir, `${name}.cpp`); writeFileSync(f, src);
    try { execFileSync("g++", ["-std=c++17", "-fsyntax-only", "-Wall", "-Werror", "-I", join(process.cwd(), "src/game/proving-ground/controller/arduino"), f], { stdio: "pipe" }); }
    catch (e) { assert.fail(`${name} is not valid C++: ${(e as { stderr?: Buffer }).stderr?.toString()}`); }
  }
});
