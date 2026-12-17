import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { assess } from "../src/game/proving-ground/export/readiness";
import { buildProject } from "../src/game/proving-ground/export/package";
import { crc32, zip } from "../src/game/proving-ground/export/zip";
import { DEFAULT_BLUEPRINT, type Blueprint } from "../src/game/robotics/parts";

const CPP = `#include <RoboScript.h>
Motor left("left_motor");
Motor right("right_motor");
DistanceSensor front("ranger_front");
void loop() {
  if (front.readCM() < 300) { left.setSpeed(-0.5); right.setSpeed(0.5); }
  else { left.setSpeed(0.6); right.setSpeed(0.6); }
}
`;
const bp = (over: Partial<Blueprint> = {}): Blueprint => ({ ...DEFAULT_BLUEPRINT, sensors: ["ranger_front"], cpp: CPP, ...over });

test("readiness never overclaims", () => {
  assert.equal(assess({ ...DEFAULT_BLUEPRINT }).readiness, "simulation-only");
  const ok = assess(bp()); assert.equal(ok.readiness, "physically-compatible-design"); assert.ok(ok.issues.some((i) => /Scale/.test(i.message)));
  const goal = assess(bp({ sensors: ["ranger_front", "beacon"], cpp: CPP + '\nGoalSensor g("beacon");' }));
  assert.equal(goal.readiness, "hardware-config-incomplete"); assert.ok(goal.issues.some((i) => /mission provider/.test(i.message)));
  const gyro = assess(bp({ sensors: ["ranger_front", "gyro"], cpp: CPP + '\nGyro g("gyro");' }));
  assert.equal(gyro.readiness, "hardware-config-incomplete");
  for (const r of [ok, goal, gyro]) assert.ok(!["firmware-compiled", "validated"].includes(r.readiness));
});

test("the project contains the documented files and keeps the controller", () => {
  const f = buildProject(bp(), "Path finder");
  assert.deepEqual(Object.keys(f).map((k) => k.split("/")[1]).sort(), ["HardwareConfig.h", "Path_finder.ino", "README.md", "RoboScript.h", "bill_of_materials.csv", "blueprint.roboscript.txt", "readiness.json"].sort());
  const ino = f["Path_finder/Path_finder.ino"];
  assert.match(ino, /front\.readCM\(\) < 300/); assert.match(ino, /void user_loop\(/); assert.match(ino, /void loop\(\) \{\n  rs_pace_begin/);
  assert.match(f["Path_finder/README.md"], /has \*\*not\*\* been compiled with Arduino tooling/);
});

test("the generated sketch is valid C++ against a stub Arduino core (real compiler, not Arduino toolchain)", (ctx) => {
  if (spawnSync("g++", ["--version"]).status !== 0) { ctx.skip("no g++"); return; }
  const dir = mkdtempSync(join(tmpdir(), "ino-")); mkdirSync(join(dir, "p"));
  const f = buildProject(bp(), "P");
  for (const [k, v] of Object.entries(f)) if (/\.(h)$/.test(k)) writeFileSync(join(dir, "p", k.split("/")[1]), v);
  writeFileSync(join(dir, "p", "sketch.cpp"), '#include "stub.h"\n' + f["P/P.ino"]);
  writeFileSync(join(dir, "p", "stub.h"), `#pragma once
#include <stdint.h>
#define HIGH 1
#define LOW 0
#define OUTPUT 1
#define INPUT 0
#define INPUT_PULLUP 2
void pinMode(int,int); void digitalWrite(int,int); int digitalRead(int); void analogWrite(int,int); unsigned long millis(); void delay(unsigned long); void delayMicroseconds(unsigned int); unsigned long pulseIn(int,int,unsigned long);
`);
  // RoboScript.h includes <Arduino.h>: provide it as the stub.
  writeFileSync(join(dir, "p", "Arduino.h"), '#include "stub.h"\n');
  try { execFileSync("g++", ["-std=c++11", "-fsyntax-only", "-Wall", "-Werror", "-I", join(dir, "p"), join(dir, "p", "sketch.cpp")], { stdio: "pipe" }); }
  catch (e) { assert.fail((e as { stderr?: Buffer }).stderr?.toString()); }
});

test("a controller needing unprofiled hardware does not compile against the hardware library", (ctx) => {
  if (spawnSync("g++", ["--version"]).status !== 0) { ctx.skip("no g++"); return; }
  const dir = mkdtempSync(join(tmpdir(), "ino2-"));
  const f = buildProject(bp({ cpp: CPP + '\nGoalSensor g("beacon");' }), "Q");
  for (const [k, v] of Object.entries(f)) if (/\.h$/.test(k)) writeFileSync(join(dir, k.split("/")[1]), v);
  writeFileSync(join(dir, "Arduino.h"), "#pragma once\nvoid pinMode(int,int);\n#define HIGH 1\n");
  writeFileSync(join(dir, "s.cpp"), f["Q/Q.ino"]);
  const r = spawnSync("g++", ["-std=c++11", "-fsyntax-only", "-I", dir, join(dir, "s.cpp")]);
  assert.notEqual(r.status, 0);
});

test("zip output is a valid archive", (ctx) => {
  const z = zip({ "a/b.txt": "hello", "c.txt": "world é" });
  assert.equal(crc32(new TextEncoder().encode("123456789")), 0xcbf43926);
  const dir = mkdtempSync(join(tmpdir(), "z-")); const f = join(dir, "t.zip"); writeFileSync(f, z);
  const r = spawnSync("python3", ["-c", "import zipfile,sys;z=zipfile.ZipFile(sys.argv[1]);assert z.testzip() is None;assert z.read('a/b.txt')==b'hello';assert z.read('c.txt').decode()=='world é';print('ok')", f]);
  if (r.error) { ctx.skip("no python3"); return; }
  assert.equal(r.stdout.toString().trim(), "ok", r.stderr.toString());
});
