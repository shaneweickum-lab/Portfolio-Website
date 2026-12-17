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

// ---- Courses 4 and 5 ----
export const SPIN = `let turn = clamp(sense.goal_bearing * 1.5, -1, 1);
if (mem.h > 0) {
  mem.h = mem.h - 1;
  drive(-0.5, 0.5);
} else {
  if (sense.ahead == PIT) {
    mem.h = 8;
    drive(-0.5, 0.5);
  } else {
    drive(clamp(1 + turn * 0.5, -1, 1), clamp(1 - turn * 0.5, -1, 1));
  }
}`;
const PIT = { sensors: ["ground", "beacon"], program: SPIN };
const ARMOR = { chassis: "armored" as const };
const FLOAT = { extras: ["float"] };
Object.assign(FIXES, {
  "c4-single-variable": FLOAT,
  "c4-change-log": ARMOR,
  "c4-evidence-pack": PIT,
  "c4-root-cause": ARMOR,
  "c4-going-nowhere": PIT,
  "c4-undo": { program: S15() },
  "c4-fresh-start": { ...ARMOR, ...PIT },
  "c4-beat-your-best": { ...ARMOR, ...PIT, ...FLOAT },
  "c4p-slow-drift": { ...PIT, ...FLOAT },
  "c4p-wobble": ARMOR,
  "c4p-stuck-robot": PIT,
  "c4p-chasing-ghosts": ARMOR,
  "c4p-plateau": PIT,
  "c4p-regression": { program: S15() },
  "c4p-lucky-run": PIT,
  "c4p-half-fixed": { ...PIT, ...FLOAT },
  "c4p-patchwork": { ...ARMOR, ...PIT },
  "c4p-clean-rebuild": { ...ARMOR, ...PIT, ...FLOAT },
});
/** Course 5 has no supplied robot; these are the reference designs (light hull, ground scanner and the spin-on-pit rule). */
export const PIT_ROBOT: Blueprint = B({ chassis: "light", sensors: ["ground", "beacon"], program: SPIN });
export const PIT_ROBOT_FLOAT: Blueprint = B({ chassis: "light", sensors: ["ground", "beacon"], extras: ["float"], program: SPIN });
export const PIT_ROBOT_RANGER: Blueprint = B({ chassis: "light", sensors: ["ground", "beacon", "ranger_front"], program: SPIN });

REFERENCES.pitRobot = PIT_ROBOT;
REFERENCES.pitRobotFloat = PIT_ROBOT_FLOAT;
REFERENCES.pitRobotRanger = PIT_ROBOT_RANGER;
REFERENCES.pitArmor = { ...PIT_ROBOT, chassis: "armored" };
REFERENCES.pitArmorFloat = { ...PIT_ROBOT_FLOAT, chassis: "armored" };
