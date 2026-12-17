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
