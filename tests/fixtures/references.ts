/**
 * Reference robots used ONLY by tests to prove curriculum challenges are winnable. They are deliberately kept out of src/
 * so they are never bundled for the browser (a solution key would spoil the challenges).
 */
import { DEFAULT_BLUEPRINT, STARTER_PROGRAM, type Blueprint } from "../../src/game/robotics/parts";

const STEER = `let turn = clamp(sense.goal_bearing * 1.5, -1, 1);
drive(clamp(1 + turn * 0.5, -1, 1), clamp(1 - turn * 0.5, -1, 1));`;
const B = (o: Partial<Blueprint>): Blueprint => ({ ...DEFAULT_BLUEPRINT, ...o });

export const NAIVE: Blueprint = B({ chassis: "light", battery: "small", sensors: [], program: "drive(1, 1);" });
export const REFERENCES: Record<string, Blueprint> = {
  straight: B({ sensors: [], program: "drive(1, 1);" }),
  steer: B({ program: STEER }),
  steerLight: B({ chassis: "light", program: STEER }),
  steerLarge: B({ chassis: "light", motor: "large", program: STEER }),
  steerSmall: B({ chassis: "light", battery: "small", motor: "small", program: STEER }),
  pitL: B({ chassis: "light", sensors: ["ground", "beacon"], program: STEER.replace("drive(", "if (sense.ahead == PIT) { turn = 1; }\ndrive(") }),
  pitAware: B({ chassis: "light", cpu: "fast", sensors: ["ranger_front", "ground", "beacon"], extras: ["float"], program: STARTER_PROGRAM }),
};

/** Minimal repairs for the "Reading the Machine" challenges: patches applied to the flawed robot the challenge supplies. */
const S15 = (extra = "") => `let turn = clamp(sense.goal_bearing * 1.5, -1, 1);\n${extra}drive(clamp(1 + turn * 0.5, -1, 1), clamp(1 - turn * 0.5, -1, 1));`;
const RNG = S15("if (sense.front < 4) { turn = 1; }\n");
export const FIXES: Record<string, Partial<Blueprint>> = {
  "c3-plausible-nonsense": { program: S15() },
  "c3-trust-the-replay": { program: S15() },
  "c3-phantom-sensor": { sensors: ["ranger_front", "beacon"] },
  "c3-count-the-cost": { chassis: "light", motor: "medium", battery: "medium" },
  "c3-show-your-work": { program: S15() },
  "c3-second-look": { program: RNG },
  "c3-line-by-line": { program: RNG },
  "c3-two-answers": { program: S15() },
  "c3-pre-flight": { chassis: "light", sensors: ["ground", "beacon"] },
  "c3p-wrong-turn": { program: S15() },
  "c3p-quiet-bug": { program: RNG },
  "c3p-off-by-ten": { program: RNG },
  "c3p-sensor-mix-up": { sensors: ["ground", "beacon"] },
  "c3p-sure-but-wrong": { program: S15() },
  "c3p-dead-code": { program: S15() },
  "c3p-budget-lie": { chassis: "light" },
  "c3p-silent-failure": { program: RNG },
  "c3p-misread-brief": { motor: "large", battery: "medium" },
  "c3p-second-opinion": { sensors: ["ground", "beacon"], program: S15("if (sense.ahead == PIT) { turn = 1; }\n") },
};
