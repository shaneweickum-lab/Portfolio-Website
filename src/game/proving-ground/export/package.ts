/**
 * "Bring it to life": turns an Arduino-C++ blueprint into a downloadable Arduino project. It only describes what
 * the repo can honestly produce: a sketch, a small hardware library for the profiled parts, pin assignments, a bill
 * of materials, wiring/assembly/calibration/safety notes and a readiness report. The sketch has NOT been compiled
 * with Arduino tooling by this app and no robot has been built from it; the README says so.
 */
import type { Blueprint } from "../../robotics/parts";
import { serializeEnvelope } from "../blueprint/envelope";
import { assess, PROFILES, READINESS_LABEL } from "./readiness";

export const PINS = { ENA: 5, IN1: 7, IN2: 8, ENB: 6, IN3: 9, IN4: 10, TRIG: 11, ECHO: 12, ESTOP: 2 } as const;

export const HARDWARE_CONFIG_H = `// Pin assignments and calibration for an Arduino Uno-compatible board.
// Edit these to match YOUR wiring. Nothing here has been verified on hardware.
#pragma once
#define PIN_MOTOR_L_EN ${PINS.ENA}   // PWM speed, left motor driver channel A
#define PIN_MOTOR_L_IN1 ${PINS.IN1}
#define PIN_MOTOR_L_IN2 ${PINS.IN2}
#define PIN_MOTOR_R_EN ${PINS.ENB}   // PWM speed, right motor driver channel B
#define PIN_MOTOR_R_IN1 ${PINS.IN3}
#define PIN_MOTOR_R_IN2 ${PINS.IN4}
#define PIN_US_TRIG ${PINS.TRIG}       // HC-SR04 trigger
#define PIN_US_ECHO ${PINS.ECHO}       // HC-SR04 echo
#define PIN_ESTOP ${PINS.ESTOP}         // emergency stop: wire a normally-open button between this pin and GND

// The simulated robot is about 5x the size of a hobby robot. A controller written in simulated centimetres sees
// real distances multiplied by this factor, so its thresholds keep their meaning. Recalibrate for your chassis.
#define SIM_SCALE 5.0f
#define MOTOR_MAX_PWM 200        // cap on PWM (0-255) so a first test is slow
#define ARM_DELAY_MS 3000        // motors stay disabled this long after power-up
#define LOOP_MS 50               // matches the simulator's 20 loops per second
#define WATCHDOG_MS 500          // motors stop if a loop takes longer than this
`;

export const ROBOSCRIPT_H = `// RoboScript hardware library for Arduino Uno-compatible boards (Motor, DistanceSensor).
// Header-only; include it once from the sketch. Parts without a profile here (GoalSensor, Gripper, Gyro) are
// deliberately missing, so a controller that needs them fails to compile instead of faking hardware.
#pragma once
#include <Arduino.h>
#include <string.h>
#include "HardwareConfig.h"

static bool rs_armed = false;
static unsigned long rs_boot = 0, rs_loop_start = 0;

class Motor {
 public:
  explicit Motor(const char* id) : left_(strcmp(id, "left_motor") == 0), cmd_(0) { list()[count()++] = this; }
  void setSpeed(float s) { cmd_ = s < -1 ? -1 : (s > 1 ? 1 : s); }
  void stop() { cmd_ = 0; }
  void init() const { pinMode(en(), OUTPUT); pinMode(in1(), OUTPUT); pinMode(in2(), OUTPUT); drive(0); }
  void commit(bool enabled) const { drive(enabled ? cmd_ : 0); }
  static Motor** list() { static Motor* l[2]; return l; }
  static int& count() { static int n = 0; return n; }
 private:
  int en() const { return left_ ? PIN_MOTOR_L_EN : PIN_MOTOR_R_EN; }
  int in1() const { return left_ ? PIN_MOTOR_L_IN1 : PIN_MOTOR_R_IN1; }
  int in2() const { return left_ ? PIN_MOTOR_L_IN2 : PIN_MOTOR_R_IN2; }
  void drive(float s) const {
    digitalWrite(in1(), s > 0 ? HIGH : LOW); digitalWrite(in2(), s < 0 ? HIGH : LOW);
    float a = s < 0 ? -s : s; analogWrite(en(), (int)(a * MOTOR_MAX_PWM));
  }
  bool left_; float cmd_;
};

class DistanceSensor {
 public:
  explicit DistanceSensor(const char*) {}
  // Returns centimetres in SIMULATED units (real distance x SIM_SCALE). No echo reads as 400 simulated cm.
  float readCM() const {
    digitalWrite(PIN_US_TRIG, LOW); delayMicroseconds(2); digitalWrite(PIN_US_TRIG, HIGH); delayMicroseconds(10); digitalWrite(PIN_US_TRIG, LOW);
    unsigned long us = pulseIn(PIN_US_ECHO, HIGH, 25000UL);
    if (us == 0) return 400.0f;
    float cm = (us / 58.0f) * SIM_SCALE; return cm > 400.0f ? 400.0f : cm;
  }
  float readMeters() const { return readCM() / 100.0f; }
};

inline bool rs_estop() { return digitalRead(PIN_ESTOP) == LOW; }
inline void rs_begin() {
  pinMode(PIN_ESTOP, INPUT_PULLUP); pinMode(PIN_US_TRIG, OUTPUT); pinMode(PIN_US_ECHO, INPUT);
  for (int i = 0; i < Motor::count(); i++) Motor::list()[i]->init();
  rs_boot = millis();
}
// True when the user's loop may run: armed (start-up delay over), no emergency stop.
inline bool rs_service() { if (!rs_armed && millis() - rs_boot >= ARM_DELAY_MS) rs_armed = true; return rs_armed && !rs_estop(); }
inline void rs_commit(bool enabled) {
  bool slow = millis() - rs_loop_start > WATCHDOG_MS;
  for (int i = 0; i < Motor::count(); i++) Motor::list()[i]->commit(enabled && !slow);
}
inline void rs_pace_begin() { rs_loop_start = millis(); }
inline void rs_pace_end() { unsigned long used = millis() - rs_loop_start; if (used < LOOP_MS) delay(LOOP_MS - used); }
`;

export function sketchOf(bp: Blueprint): string {
  const src = (bp.cpp ?? "").replace(/#include\s*<RoboScript\.h>/, '#include "RoboScript.h"').replace(/\bvoid\s+setup\s*\(/, "void user_setup(").replace(/\bvoid\s+loop\s*\(/, "void user_loop(");
  return `// Generated by The Proving Ground from a RoboScript blueprint. Your controller is unchanged except that
// setup()/loop() were renamed user_setup()/user_loop() so safety code can wrap them.
${src.trimEnd()}
${/\bvoid\s+setup\s*\(/.test(bp.cpp ?? "") ? "" : "\nstatic void user_setup() {}  // the controller has no setup()\n"}
void setup() { rs_begin(); user_setup(); }
void loop() {
  rs_pace_begin();
  bool run = rs_service();
  if (run) user_loop();
  rs_commit(run);
  rs_pace_end();
}
`;
}

const safe = (n: string) => n.replace(/[^A-Za-z0-9_-]+/g, "_").replace(/^_+|_+$/g, "") || "Robot";

export function buildProject(bp: Blueprint, name = "Robot"): Record<string, string> {
  const a = assess(bp), dir = safe(name);
  const used = a.components.filter((c) => c.profile && new RegExp(`"${c.id}"`).test(bp.cpp ?? ""));
  const bom = ["item,quantity,notes", "Arduino Uno R3 compatible board,1,", "Motor driver (L298N or equivalent dual H-bridge),1,", "Battery pack for the motors (check motor voltage),1,", "Power switch,1,Physical switch within reach", "Emergency stop button (normally open),1,Wired to the E-stop pin and GND", "Chassis with two driven wheels and a caster,1,Not generated yet", "Jumper wires and breadboard,1,",
    ...used.map((c) => `${c.profile!.model},${c.cls === "Motor" ? 1 : 1},${c.profile!.notes.replace(/,/g, ";")}`)].join("\n") + "\n";
  const readme = `# ${name}

Status: **${READINESS_LABEL[a.readiness]}**

This project was generated from a RoboScript blueprint. It has **not** been compiled with Arduino tooling by The Proving Ground and **no robot has been built or tested from it**. Treat it as a starting point you check yourself.

## Files
- \`${dir}.ino\` — your controller wrapped with safety code
- \`RoboScript.h\`, \`HardwareConfig.h\` — hardware library and pin/calibration settings
- \`bill_of_materials.csv\`, \`blueprint.roboscript.txt\`, \`readiness.json\`

## Readiness
${a.issues.map((i) => `- **${i.level}**: ${i.message}`).join("\n")}

## Wiring (Arduino Uno)
Left motor: EN ${PINS.ENA} (PWM), IN1 ${PINS.IN1}, IN2 ${PINS.IN2}. Right motor: EN ${PINS.ENB} (PWM), IN1 ${PINS.IN3}, IN2 ${PINS.IN4}. HC-SR04: TRIG ${PINS.TRIG}, ECHO ${PINS.ECHO}. E-stop button: pin ${PINS.ESTOP} to GND. Share grounds between the board and the motor driver. Check every voltage against your modules' datasheets.

## Calibration
1. With the wheels off the ground, confirm each motor turns the right way at positive speed; swap its two wires if not.
2. Measure the sensor against a ruler and adjust \`SIM_SCALE\` so thresholds behave as in simulation.
3. Raise \`MOTOR_MAX_PWM\` only after slow tests behave.

## Safety
Motors stay off for ${3} seconds after power-up, stop on the emergency-stop button, and stop if a loop overruns the watchdog. Test with the wheels lifted, a power switch in reach and an adult supervising. A passing simulation is not evidence of safe physical behaviour.
`;
  return {
    [`${dir}/${dir}.ino`]: sketchOf(bp),
    [`${dir}/RoboScript.h`]: ROBOSCRIPT_H,
    [`${dir}/HardwareConfig.h`]: HARDWARE_CONFIG_H,
    [`${dir}/bill_of_materials.csv`]: bom,
    [`${dir}/blueprint.roboscript.txt`]: serializeEnvelope(bp, { name }),
    [`${dir}/readiness.json`]: JSON.stringify({ readiness: a.readiness, label: READINESS_LABEL[a.readiness], issues: a.issues, components: a.components.map((c) => ({ id: c.id, class: c.cls, profile: c.profile?.model ?? null })), profiles: Object.keys(PROFILES) }, null, 2) + "\n",
    [`${dir}/README.md`]: readme,
  };
}
