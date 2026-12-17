/** Reference submersibles for Into the Abyss calibration tests. Test-only: never bundled for the browser. */
import { DEFAULT_SUB, type SubDesign } from "../../src/game/abyss/parts";

/** Steer to the pinger; sink fast while far above it, then hold depth with a PD controller; climb over rocks seen by sonar. */
export const PILOT = `let dx = sense.target_dx;
let dy = sense.target_dy;
let fwd = clamp(dx * 0.08, -1, 1);
let up = clamp(-dy * 0.15 - sense.vspeed * 0.8, -1, 1);
if (dy > 15) {
  ballast(1);
} else {
  ballast(0.6);
}
if (sense.front < 10 && abs(dx) > 8) {
  up = 1;
}
if (sense.altitude < 3 && dy < 3) {
  up = max(up, 0.5);
}
if (sense.altitude < 15 && sense.vspeed < -1) {
  up = 1;
}
thrust(fwd, up);`;

/** The same, but after reaching the target it empties the ballast and climbs. */
export const ROUND_TRIP = `if (sense.target_dist < 4) {
  mem.done = 1;
}
if (mem.done == 1) {
  ballast(0);
  thrust(0, 1);
} else {
  let dx = sense.target_dx;
  let dy = sense.target_dy;
  let up = clamp(-dy * 0.15 - sense.vspeed * 0.8, -1, 1);
  if (dy > 15) {
    ballast(1);
  } else {
    ballast(0.6);
  }
  thrust(clamp(dx * 0.08, -1, 1), up);
}`;

/** For very deep dives: sink with full ballast and the drop weight, then drop it near the bottom. */
export const DEEP = PILOT.replace("thrust(fwd, up);", "if (sense.target_dy < 60) {\n  drop();\n}\nthrust(fwd, up);");

const S = (o: Partial<SubDesign>): SubDesign => ({ ...DEFAULT_SUB, sensors: ["depth", "pinger", "altimeter", "sonar"], program: PILOT, ...o });

export const SUBS: Record<string, SubDesign> = {
  starter: DEFAULT_SUB,
  /** Floods the tank and steers: no depth control at all. */
  naive: { ...DEFAULT_SUB, program: "ballast(1);\nthrust(clamp(sense.target_dx * 0.05, -1, 1), 0);" },
  pilotAlu: S({}),
  pilotAluMed: S({ thrusters: "medium", battery: "medium" }),
  pilotSteel: S({ hull: "steel", tank: "large", thrusters: "medium", battery: "medium" }),
  pilotTitanium: S({ hull: "titanium", tank: "large", thrusters: "medium", battery: "large" }),
  roundTrip: S({ program: ROUND_TRIP, tank: "small" }),
  tetherSteel: S({ hull: "steel", tank: "large", thrusters: "medium", extras: ["tether"] }),
  hadal: S({ hull: "abyssal", tank: "large", thrusters: "large", battery: "large", extras: ["drop_weight"], program: DEEP }),
  longHaul: S({ thrusters: "large", battery: "large", extras: ["foam"] }),
  longHaulMed: S({ thrusters: "medium", battery: "large", extras: ["foam"] }),
  currentSub: S({ thrusters: "large", battery: "medium" }),
};

/** Which reference is expected to clear each dive, and which simple design should not. */
export const ABYSS_EXPECT: Record<string, { win: string; lose?: string }> = {
  "abyss-first-dive": { win: "pilotAlu" },
  "abyss-mid-water": { win: "pilotAlu", lose: "naive" },
  "abyss-crush-depth": { win: "pilotSteel", lose: "pilotAlu" },
  "abyss-rock-garden": { win: "pilotAlu", lose: "starter" },
  "abyss-undertow": { win: "currentSub", lose: "pilotAlu" },
  "abyss-there-and-back": { win: "roundTrip", lose: "pilotAlu" },
  "abyss-the-trench": { win: "pilotTitanium", lose: "pilotSteel" },
  "abyss-long-haul": { win: "longHaul", lose: "pilotAlu" },
  "abyss-on-a-leash": { win: "tetherSteel" },
  "abyss-hadal-zone": { win: "hadal", lose: "pilotTitanium" },
};
