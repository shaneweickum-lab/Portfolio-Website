/**
 * Deployment readiness. A robot that works in simulation is not automatically ready to build. This assessment is
 * conservative and never reports a state it has no evidence for: nothing here can reach "Firmware compilation
 * verified" or beyond, because that needs real toolchain and hardware evidence this app does not have.
 */
import type { Blueprint } from "../../robotics/parts";
import { componentIds } from "../controller/cpp";

export type Readiness = "simulation-only" | "hardware-config-incomplete" | "physically-compatible-design";
export const READINESS_LABEL: Record<Readiness, string> = {
  "simulation-only": "Simulation only",
  "hardware-config-incomplete": "Physical hardware configuration incomplete",
  "physically-compatible-design": "Physically compatible design (not yet compiled or tested on hardware)",
};
export interface HardwareProfile { id: string; part: string; model: string; interface: string; pins: number; notes: string }
/** The small, deliberately limited set of components with a documented hardware profile. */
export const PROFILES: Record<string, HardwareProfile> = {
  left_motor: { id: "left_motor", part: "Geared DC motor + driver channel", model: "TT gear motor (3-6 V) on L298N or equivalent H-bridge channel A", interface: "PWM + 2 direction pins", pins: 3, notes: "Calibrate max speed; add a flyback-protected driver." },
  right_motor: { id: "right_motor", part: "Geared DC motor + driver channel", model: "TT gear motor (3-6 V) on L298N or equivalent H-bridge channel B", interface: "PWM + 2 direction pins", pins: 3, notes: "Calibrate max speed; add a flyback-protected driver." },
  ranger_front: { id: "ranger_front", part: "Ultrasonic distance sensor", model: "HC-SR04", interface: "trigger + echo pins", pins: 2, notes: "2-400 cm range; use a 5 V board or level shifting as the module requires." },
};
export interface Issue { level: "blocker" | "warning" | "info"; message: string }
export interface Assessment { readiness: Readiness; issues: Issue[]; components: { id: string; cls: string; profile: HardwareProfile | null }[] }

export function assess(bp: Blueprint): Assessment {
  const issues: Issue[] = [];
  const comps = Object.entries(componentIds(bp)).map(([id, cls]) => ({ id, cls, profile: PROFILES[id] ?? null }));
  if (bp.cpp === undefined) {
    issues.push({ level: "blocker", message: "The controller is RoboScript. Only Arduino C++ controllers can be exported; switch the controller language in the Laboratory." });
    return { readiness: "simulation-only", issues, components: comps };
  }
  const uses = (cls: string, id: string) => new RegExp(`\\b${cls}\\s+\\w+\\s*\\(\\s*"${id}"\\s*\\)`).test(bp.cpp ?? "");
  for (const c of comps) {
    if (!uses(c.cls, c.id) && c.cls !== "Sensor") continue;
    if (c.id === "beacon") issues.push({ level: "blocker", message: 'The controller reads GoalSensor "beacon". A real robot has no goal location unless a mission provider exists (waypoints, GPS, a radio beacon or visual markers). None is configured, so this controller cannot be called physically deployable.' });
    else if (!c.profile) issues.push({ level: "blocker", message: `Component "${c.id}" (${c.cls}) has no hardware profile yet, so no driver or pins can be generated for it.` });
  }
  if (bp.sensors.some((s) => !["ranger_front", "beacon", "gyro"].includes(s))) issues.push({ level: "warning", message: "Installed parts without a hardware profile are ignored by the export: " + bp.sensors.filter((s) => !["ranger_front", "beacon", "gyro"].includes(s)).join(", ") + "." });
  issues.push({ level: "warning", message: "Scale: the simulated robot is about a metre long. A hobby robot is about 20 cm. Distances, speeds and thresholds in the controller are in simulated metres and must be recalibrated for the real chassis (HardwareConfig.h SIM_SCALE)." });
  issues.push({ level: "info", message: "Simulation timing is 20 loops per second; the generated sketch paces loop() to 50 ms. Real motors, sensors and batteries are noisier and slower than the simulation." });
  issues.push({ level: "info", message: "Never run a first test on the floor: wheels off the ground, a physical power switch within reach, and an adult supervising. A passing simulation is not evidence of safe physical behaviour." });
  const blockers = issues.some((i) => i.level === "blocker");
  return { readiness: blockers ? "hardware-config-incomplete" : "physically-compatible-design", issues, components: comps };
}
