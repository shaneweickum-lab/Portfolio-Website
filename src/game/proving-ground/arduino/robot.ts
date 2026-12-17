/**
 * How a real Arduino sketch meets the Proving Ground robot: which parts it needs, a starter sketch that runs unchanged
 * on a real Uno (apart from the clearly marked simulation-only beacon lines), and a report the Lab shows while you type.
 */
import type { Blueprint } from "../../robotics/parts";
import { compileSketch, type CompileError, type Program } from "./compiler";
import { CORE_RAM, DEFAULT_WIRING, SRAM_BYTES } from "./board";
import { LEG_NAMES, LEG_WIRING } from "./legs";

/** Which part each simulation-only function reads. */
const SIM_ONLY_PART: Record<string, { part: string; label: string }> = {
  "beaconBearing()": { part: "beacon", label: "goal beacon" },
  "beaconDistance()": { part: "beacon", label: "goal beacon" },
  "dockBearing()": { part: "dock", label: "dock finder" },
  "dockDistance()": { part: "dock", label: "dock finder" },
};

/** Errors that stop a launch: the sketch reads an instrument the robot does not carry. */
export function sketchHardwareErrors(p: Program, bp: Blueprint): string[] {
  const out = new Set<string>();
  for (const s of p.simOnlyLines) {
    const need = SIM_ONLY_PART[s.what];
    if (need && !bp.sensors.includes(need.part)) out.add(`Sketch line ${s.line}: ${s.what} needs a ${need.label} fitted.`);
  }
  return [...out];
}

/** One row of the wiring table shown in the Lab. */
export interface WireRow { device: string; pin: string; arduino: string; part: string | null }
export function wiringTable(bp?: Blueprint): WireRow[] {
  const w = DEFAULT_WIRING;
  const sensors: WireRow[] = [
    { device: "HC-SR04 ultrasonic", pin: "TRIG / ECHO", arduino: `D${w.hcsr04.trig} / D${w.hcsr04.echo}`, part: "ranger_front" },
    { device: "Bump switch (to GND)", pin: "signal", arduino: `D${w.bump.pin}`, part: "bump" },
  ];
  if (bp?.drive === "legs") return [
    ...LEG_NAMES.map((n, i) => ({ device: `Servo: ${n} hip`, pin: "signal (orange)", arduino: `D${LEG_WIRING.hip[i]}`, part: null })),
    ...LEG_NAMES.map((n, i) => ({ device: `Servo: ${n} knee`, pin: "signal (orange)", arduino: `D${LEG_WIRING.knee[i]}`, part: null })),
    ...sensors,
  ];
  return [
    { device: "L298N motor driver", pin: "ENA (left speed, PWM)", arduino: `D${w.l298n.ena}`, part: null },
    { device: "L298N motor driver", pin: "IN1 / IN2 (left direction)", arduino: `D${w.l298n.in1} / D${w.l298n.in2}`, part: null },
    { device: "L298N motor driver", pin: "ENB (right speed, PWM)", arduino: `D${w.l298n.enb}`, part: null },
    { device: "L298N motor driver", pin: "IN3 / IN4 (right direction)", arduino: `D${w.l298n.in3} / D${w.l298n.in4}`, part: null },
    { device: "HC-SR04 ultrasonic", pin: "TRIG / ECHO", arduino: `D${w.hcsr04.trig} / D${w.hcsr04.echo}`, part: "ranger_front" },
    { device: "Bump switch (to GND)", pin: "signal", arduino: `D${w.bump.pin}`, part: "bump" },
  ];
}

export interface SketchReport {
  ok: boolean;
  errors: CompileError[];
  warnings: string[];
  /** Estimated SRAM for global variables plus the Arduino core, of 2048 bytes. Locals and the call stack come on top at run time. */
  ram: { globals: number; core: number; total: number; of: number } | null;
  /** Lines that will not compile for a real board until replaced with real sensor code. */
  simOnly: { line: number; what: string }[];
  includes: string[];
}

export function sketchReport(src: string, bp: Blueprint): SketchReport {
  const r = compileSketch(src);
  if (!r.ok) return { ok: false, errors: r.errors, warnings: [], ram: null, simOnly: [], includes: [] };
  const p = r.program;
  const warnings = p.warnings.map((w) => `Line ${w.line}: ${w.message}`);
  for (const e of sketchHardwareErrors(p, bp)) warnings.unshift(e);
  const uses = (pin: number) => new RegExp(`\\b(${pin}|TRIG|ECHO|TRIG_PIN|ECHO_PIN)\\b`).test(src);
  if (uses(DEFAULT_WIRING.hcsr04.echo) && /pulseIn/.test(src) && !bp.sensors.includes("ranger_front")) warnings.push("The sketch reads an ultrasonic ranger, but no front ranger (HC-SR04) is fitted: pulseIn() will time out and return 0.");
  const attaches = /\.attach\s*\(/.test(src);
  if (bp.drive === "legs" && !attaches) warnings.push("This robot walks on eight servos (hips D3–D6, knees D7–D10) and has no motor driver: motor code will not move it. Start from the starter sketch, which walks.");
  if (bp.drive !== "legs" && attaches) warnings.push("This robot has no servos fitted, so Servo outputs drive nothing. Choose the leg drive in the workshop for a servo walker.");
  if (bp.extras.some((x) => x === "grabber" || x === "scout_bay")) warnings.push("The grabber and scout bay are not wired to the Uno yet; in Arduino mode they do nothing.");
  const isError = (w: string) => /needs a .* fitted\.$/.test(w);
  return {
    ok: !warnings.some(isError),
    errors: warnings.filter(isError).map((m) => ({ line: Number(/line (\d+)/i.exec(m)?.[1] ?? 0), message: m.replace(/^Sketch line \d+: /, "") })),
    warnings: warnings.filter((w) => !isError(w)),
    ram: { globals: p.globalsBytes, core: CORE_RAM, total: p.globalsBytes + CORE_RAM, of: SRAM_BYTES },
    simOnly: p.simOnlyLines,
    includes: p.includes,
  };
}

/**
 * The starter sketch. Everything except the two lines marked SIMULATION ONLY is ordinary Arduino code for an Uno with
 * an L298N and an HC-SR04 wired as in the wiring table. On a real robot you would replace the beacon with your own
 * navigation (a compass, a line to follow, a GPS module).
 */
/** The starter sketch that fits the robot's drive. */
export const starterSketchFor = (bp: Blueprint) => (bp.drive === "legs" ? STARTER_GAIT_SKETCH : STARTER_SKETCH);

export const STARTER_SKETCH = `// Arduino Uno + L298N motor driver + HC-SR04 ultrasonic sensor
#include <ProvingGround.h>   // SIMULATION ONLY: the goal beacon. Remove for a real robot.

// L298N: ENA/ENB set speed (PWM pins), IN1..IN4 set direction.
const int ENA = 5, IN1 = 7, IN2 = 8;    // left motor
const int ENB = 6, IN3 = 9, IN4 = 10;   // right motor
// HC-SR04
const int TRIG = 12, ECHO = 11;

void setMotor(int en, int a, int b, int speed) {
  speed = constrain(speed, -255, 255);
  digitalWrite(a, speed > 0 ? HIGH : LOW);
  digitalWrite(b, speed < 0 ? HIGH : LOW);
  analogWrite(en, abs(speed));
}

void drive(int left, int right) {
  setMotor(ENA, IN1, IN2, left);
  setMotor(ENB, IN3, IN4, right);
}

// Distance in cm, or -1 when nothing echoes back.
long readCm() {
  digitalWrite(TRIG, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG, HIGH);      // the module needs a 10 µs pulse
  delayMicroseconds(10);
  digitalWrite(TRIG, LOW);
  unsigned long us = pulseIn(ECHO, HIGH, 25000UL);  // ~4 m round trip
  if (us == 0) return -1;
  return us / 58;                // 58 µs of echo per cm of distance
}

void setup() {
  Serial.begin(115200);
  pinMode(ENA, OUTPUT); pinMode(IN1, OUTPUT); pinMode(IN2, OUTPUT);
  pinMode(ENB, OUTPUT); pinMode(IN3, OUTPUT); pinMode(IN4, OUTPUT);
  pinMode(TRIG, OUTPUT);
  pinMode(ECHO, INPUT);
  Serial.println(F("Robot ready"));
}

void loop() {
  long cm = readCm();
  float bearing = beaconBearing();   // SIMULATION ONLY: degrees to the goal, + means right

  if (cm > 0 && cm < 40) {
    drive(-150, 150);                // something close ahead: spin left
  } else {
    int turn = constrain((int)(bearing * 3), -120, 120);
    drive(180 + turn, 180 - turn);
  }

  Serial.print(F("cm="));
  Serial.println(cm);
  delay(60);                         // the HC-SR04 needs about 60 ms between pings
}
`;

/**
 * Starter sketch for the four-legged robot: eight servos, a wave gait (one foot in the air at a time, so three always
 * hold the body up), steering by giving the two sides different stride lengths. As with STARTER_SKETCH, only the lines
 * marked SIMULATION ONLY are not ordinary Arduino code.
 */
export const STARTER_GAIT_SKETCH = `// Four-legged spider robot: 8 servos + HC-SR04
#include <Servo.h>
#include <ProvingGround.h>   // SIMULATION ONLY: the goal beacon. Remove for a real robot.

// Legs: 0 front-left, 1 front-right, 2 rear-left, 3 rear-right.
Servo hip[4];    // swing each leg forward and back
Servo knee[4];   // lift and lower each foot
const int HIP_PIN[4]  = {3, 4, 5, 6};
const int KNEE_PIN[4] = {7, 8, 9, 10};
const int TRIG = 12, ECHO = 11;

const int KNEE_DOWN = 90;    // foot on the ground
const int KNEE_UP = 50;      // foot lifted clear
const int STRIDE = 20;       // degrees of hip swing either side of centre
const int MOVE_MS = 70;      // time for a servo move to finish (~600 deg/s, so 40 deg needs ~67 ms)

// Each leg's place in its stride: -STRIDE (back) to +STRIDE (forward).
int pos[4];
// The order legs step in: rear-left, front-left, rear-right, front-right.
const int ORDER[4] = {2, 0, 3, 1};
float turn = 0;              // -1 hard left .. +1 hard right

// All hip servos are mounted the same way up, so a bigger angle swings a LEFT leg
// forward but a RIGHT leg backward. Write every hip through this one function.
void setHip(int leg, int p) {
  int side = (leg == 0 || leg == 2) ? 1 : -1;
  float scale = (side == 1) ? 1 + turn : 1 - turn;   // longer strides on the outside of a turn
  hip[leg].write(90 + side * (int)(p * scale));
}

long readCm() {
  digitalWrite(TRIG, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG, LOW);
  unsigned long us = pulseIn(ECHO, HIGH, 25000UL);
  if (us == 0) return -1;
  return us / 58;
}

void setup() {
  Serial.begin(115200);
  pinMode(TRIG, OUTPUT);
  pinMode(ECHO, INPUT);
  for (int k = 0; k < 4; k++) pos[ORDER[k]] = -STRIDE + k * STRIDE / 2;
  for (int leg = 0; leg < 4; leg++) {
    hip[leg].attach(HIP_PIN[leg]);
    knee[leg].attach(KNEE_PIN[leg]);
    knee[leg].write(KNEE_DOWN);
    setHip(leg, pos[leg]);
  }
  delay(500);                // let every servo reach its starting angle
  Serial.println(F("Standing"));
}

void loop() {
  for (int k = 0; k < 4; k++) {
    // Steer toward the goal, or turn away from anything close ahead.
    long cm = readCm();
    float bearing = beaconBearing();               // SIMULATION ONLY: degrees, + means right
    turn = constrain(bearing / 45.0, -0.8, 0.8);
    if (cm > 0 && cm < 30) turn = -0.8;

    int leg = ORDER[k];
    knee[leg].write(KNEE_UP);                      // 1. lift the foot
    delay(MOVE_MS);
    pos[leg] = STRIDE;                             // 2. swing it forward through the air
    setHip(leg, pos[leg]);
    delay(MOVE_MS);
    knee[leg].write(KNEE_DOWN);                    // 3. put it down
    delay(MOVE_MS);
    for (int j = 0; j < 4; j++) {                  // 4. all four feet push back a quarter
      pos[j] -= STRIDE / 2;                        //    stride: the body moves forward
      setHip(j, pos[j]);
    }
    delay(MOVE_MS);
  }
}
`;
