import { test } from "node:test";
import assert from "node:assert/strict";
import { compileSketch } from "../src/game/proving-ground/arduino/compiler";
import { DEFAULT_WIRING, Uno, type WorldPort } from "../src/game/proving-ground/arduino/board";

const open: WorldPort = { echoCm: () => null, bumped: () => false, beacon: () => null, dock: () => null };

function boot(src: string, world: WorldPort = open, us = 200_000) {
  const r = compileSketch(src);
  if (!r.ok) throw new Error(r.errors.map((e) => `${e.line}: ${e.message}`).join("\n"));
  const b = new Uno(r.program, DEFAULT_WIRING, 1, world);
  b.run(us);
  return b;
}
const out = (b: Uno) => b.serial.map((l) => l.text);

test("int is 16 bits on an Uno: 1000 * 60 overflows", () => {
  const b = boot(`void setup(){ Serial.begin(9600); int x = 1000 * 60; Serial.println(x); long y = 1000L * 60; Serial.println(y); }
void loop(){}`);
  assert.deepEqual(out(b).slice(0, 2), ["-5536", "60000"]);
});

test("integer division truncates, unsigned wraps, float prints two decimals", () => {
  const b = boot(`void setup(){ Serial.begin(9600); Serial.println(7 / 2); Serial.println(-7 / 2); unsigned int u = 0; u--; Serial.println(u);
float f = 7 / 2; Serial.println(f); Serial.println(7.0 / 2); }
void loop(){}`);
  assert.deepEqual(out(b).slice(0, 5), ["3", "-3", "65535", "3.00", "3.50"]);
});

test("compile errors carry line numbers and refuse unsupported features", () => {
  const r = compileSketch(`void setup(){\n  int x = ;\n}\nvoid loop(){}`);
  assert.equal(r.ok, false);
  if (!r.ok) assert.equal(r.errors[0].line, 2);
  const s = compileSketch(`String name = "bot";\nvoid setup(){}\nvoid loop(){}`);
  assert.equal(s.ok, false);
  const n = compileSketch(`void setup(){}`);
  assert.equal(n.ok, false, "a sketch needs loop()");
});

test("delay and millis advance simulated time", () => {
  const b = boot(`unsigned long t0; void setup(){ Serial.begin(115200); t0 = millis(); delay(250); Serial.println(millis() - t0); }
void loop(){}`, open, 1_000_000);
  const ms = Number(out(b)[0]);
  assert.ok(ms >= 250 && ms <= 252, `elapsed ${ms}`);
});

const PING = `const int TRIG = 12, ECHO = 11;
void setup(){ Serial.begin(115200); pinMode(TRIG, OUTPUT); pinMode(ECHO, INPUT); }
void loop(){
  digitalWrite(TRIG, LOW); delayMicroseconds(2);
  digitalWrite(TRIG, HIGH); delayMicroseconds(PULSE);
  digitalWrite(TRIG, LOW);
  unsigned long us = pulseIn(ECHO, HIGH, 30000UL);
  Serial.println(us);
  delay(60);
}`;

test("HC-SR04 echo time is the round trip at the speed of sound", () => {
  const b = boot(PING.replace("PULSE", "10"), { ...open, echoCm: () => 100 }, 300_000);
  const us = Number(out(b)[0]);
  const expected = (2 * 1.0 / 343) * 1e6; // 100 cm there and back
  assert.ok(Math.abs(us - expected) < 30, `echo ${us} µs, expected about ${expected.toFixed(0)}`);
});

test("a trigger pulse shorter than 10 µs starts no measurement", () => {
  const b = boot(PING.replace("PULSE", "3"), { ...open, echoCm: () => 100 }, 300_000);
  assert.equal(out(b)[0], "0");
});

test("motors stay off without pinMode, run with it, and stall below the deadband", () => {
  const drive = (setupPins: string, duty: number) => boot(`void setup(){ ${setupPins} }
void loop(){ digitalWrite(7, HIGH); digitalWrite(8, LOW); analogWrite(5, ${duty}); digitalWrite(9, HIGH); digitalWrite(10, LOW); analogWrite(6, ${duty}); }`).motors();
  const pins = "pinMode(5,OUTPUT); pinMode(6,OUTPUT); pinMode(7,OUTPUT); pinMode(8,OUTPUT); pinMode(9,OUTPUT); pinMode(10,OUTPUT);";
  assert.deepEqual(drive("", 200), { left: 0, right: 0 });
  const on = drive(pins, 200);
  assert.ok(on.left > 0.5 && on.right > 0.5, JSON.stringify(on));
  assert.deepEqual(drive(pins, 40), { left: 0, right: 0 });
});

test("an out-of-range array index crashes the board instead of reading garbage", () => {
  const b = boot(`int a[3]; void setup(){ Serial.begin(9600); int i = 5; a[i] = 1; Serial.println("after"); }
void loop(){}`);
  assert.ok(b.status.crashed);
  assert.ok(!out(b).includes("after"));
});

test("a bump switch needs INPUT_PULLUP and reads LOW when pressed", () => {
  const b = boot(`void setup(){ Serial.begin(115200); pinMode(2, INPUT_PULLUP); Serial.println(digitalRead(2)); }
void loop(){}`, { ...open, bumped: () => true });
  assert.equal(out(b)[0], "0");
});

// ---- the sketch driving a robot in a challenge ----
import { getChallenge } from "../src/game/robotics/briefing";
import { runChallenge } from "../src/game/robotics/sim";
import { STARTER_SKETCH, sketchReport } from "../src/game/proving-ground/arduino/robot";
import { REFERENCES } from "./fixtures/references";

const tc = getChallenge("tidal-crossing")!;
const tcOpt = (seed: number) => ({ seed, limit: tc.limit, gen: tc.gen, budget: tc.budget, allow: tc.allow });
const ardBot = { ...REFERENCES.pitL, sensors: ["beacon", "ranger_front"], arduino: STARTER_SKETCH };

test("the starter sketch drives a robot to the goal on Tidal Crossing", () => {
  let wins = 0;
  for (let i = 0; i < 20; i++) {
    const r = runChallenge(ardBot, tcOpt(1000 + i * 17));
    assert.ok(r.ok, r.ok ? "" : r.errors.join("; "));
    if (r.result.ok) wins++;
    if (i === 0) {
      assert.equal(r.result.board?.serial[0].text, "Robot ready");
      assert.ok(r.result.board!.serial.some((l) => /^cm=\d+$/.test(l.text)));
    }
  }
  assert.ok(wins >= 6, `${wins} of 20`);
});

test("a sketch that reads the beacon needs a beacon fitted", () => {
  const r = runChallenge({ ...ardBot, sensors: ["ranger_front"] }, tcOpt(1));
  assert.equal(r.ok, false);
  if (!r.ok) assert.match(r.errors.join(" "), /beaconBearing\(\) needs a goal beacon/);
  assert.equal(sketchReport(STARTER_SKETCH, { ...ardBot, sensors: ["ranger_front"] }).ok, false);
});

test("a sketch that never sets pinMode leaves the robot standing still", () => {
  const still = STARTER_SKETCH.replace(/pinMode\([^)]*\);\s*/g, "");
  const r = runChallenge({ ...ardBot, arduino: still }, tcOpt(3));
  assert.ok(r.ok);
  if (r.ok) assert.ok(r.result.progress < 0.05, `progress ${r.result.progress}`);
});

test("a board crash stops the robot and is reported", () => {
  const crash = STARTER_SKETCH.replace("void loop() {", "int hist[4]; int k = 0;\nvoid loop() {\n  hist[k++] = 1;");
  const r = runChallenge({ ...ardBot, arduino: crash }, tcOpt(3));
  assert.ok(r.ok);
  if (r.ok) {
    assert.ok(r.result.board?.crashed);
    assert.ok(r.result.events.some((e) => /Arduino crashed/.test(e.text)));
  }
});

test("an Arduino sketch survives the blueprint envelope byte for byte", async () => {
  const { serializeEnvelope, parseEnvelope } = await import("../src/game/proving-ground/blueprint/envelope");
  const { programFingerprint } = await import("../src/game/proving-ground/session");
  const text = serializeEnvelope(ardBot);
  assert.match(text, /language: arduino-uno/);
  const back = parseEnvelope(text);
  assert.ok(back.ok, back.ok ? "" : back.errors.join("; "));
  if (back.ok) {
    assert.equal(back.blueprint.arduino, STARTER_SKETCH);
    assert.equal(programFingerprint(back.blueprint), programFingerprint({ ...ardBot, program: back.blueprint.program }));
  }
  assert.notEqual(programFingerprint(ardBot), programFingerprint({ ...ardBot, arduino: STARTER_SKETCH + "// edit\n" }));
});
