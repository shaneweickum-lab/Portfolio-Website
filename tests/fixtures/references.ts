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

// ---- Course 6: designs by name "chassis/motor/battery[/pit][/float]" (the same naming the calibration sweep used) ----
export function designByName(name: string): Blueprint {
  const [chassis, motor, battery, ...flags] = name.split("/");
  const pit = flags.includes("pit");
  return B({
    chassis: chassis as Blueprint["chassis"], motor: motor as Blueprint["motor"], battery: battery as Blueprint["battery"],
    sensors: pit ? ["ground", "beacon"] : ["beacon"], extras: flags.includes("float") ? ["float"] : [], program: pit ? SPIN : STEER,
  });
}
/** At least two different winning designs per trade-off challenge (so there is a real choice), listed by name. */
export const SOLUTIONS: Record<string, string[]> = {
  "c6-heavy-or-light": ["heavy/large/small", "standard/medium/small"],
  "c6-last-drop": ["armored/medium/small", "heavy/large/small"],
  "c6-right-tool": ["light/medium/small/float", "sealed/medium/small"],
  "c6-penny-pincher": ["light/medium/small", "light/medium/small/pit"],
  "c6-weak-link": ["heavy/medium/medium/pit", "heavy/medium/small/pit"],
  "c6-pros-and-cons": ["heavy/large/small", "light/large/small"],
  "c6-decision-record": ["heavy/medium/small/pit/float", "armored/medium/small/pit"],
  "c6-fast-and-cheap": ["light/large/small"],
  "c6p-shoestring": ["light/medium/small"],
  "c6p-overbuilt": ["standard/large/small", "heavy/large/small"],
  "c6p-fuel-gauge": ["light/large/medium/pit", "standard/large/small/pit"],
  "c6p-heavy-haul": ["light/medium/small/pit"],
  "c6p-balanced-act": ["heavy/large/medium/pit/float"],
  "c6p-cheap-seats": ["light/medium/small/pit"],
  "c6p-overkill": ["heavy/medium/small", "sealed/large/small"],
  "c6p-two-budgets": ["heavy/medium/small/float", "heavy/large/small/float"],
  "c6p-quick-win": ["heavy/large/small", "heavy/large/medium"],
  "c6p-value-run": ["heavy/medium/small/pit", "heavy/medium/medium/pit"],
};
/** "Buy everything": the greatest armour, motor and battery, with both sensors and flotation. It must never fit a trade-off budget. */
export const BUY_EVERYTHING = designByName("armored/large/medium/pit/float");

// ---- Course 7: a robust design replaces the supplied version 1 ----
const patch = (name: string): Partial<Blueprint> => { const b = designByName(name); return { chassis: b.chassis, motor: b.motor, battery: b.battery, sensors: b.sensors, extras: b.extras, program: b.program }; };
Object.assign(FIXES, {
  "c7-field-test": patch("light/medium/small/pit"),
  "c7-five-maps": patch("armored/medium/small"),
  "c7-failure-list": patch("heavy/small/small"),
  "c7-safe-margin": patch("light/medium/small/pit"),
  "c7-hazard-mix": patch("heavy/medium/small/pit/float"),
  "c7-worst-start": patch("armored/medium/small"),
  "c7-harden-it": patch("armored/medium/small/float"),
  "c7-test-plan": patch("heavy/small/small/float"),
  "c7p-odd-seeds": patch("light/medium/small/pit"),
  "c7p-bad-luck": patch("armored/medium/small"),
  "c7p-moving-floor": patch("light/large/medium/pit"),
  "c7p-double-trouble": patch("heavy/medium/medium/pit"),
  "c7p-crush-zone": patch("armored/medium/small"),
  "c7p-sudden-tide": patch("light/small/small/float"),
  "c7p-tight-squeeze": patch("heavy/small/small"),
  "c7p-long-haul": patch("light/medium/small/pit"),
  "c7p-relentless": patch("armored/medium/small/float"),
  "c7p-survivor": patch("heavy/medium/small/pit/float"),
});

// ---- Course 8: machines and teams ----
const STEER_B = (b: string) => `
let turn = clamp(${b} * 1.5, -1, 1);
let speed = 1;
if (mem.hold > 0) { mem.hold = mem.hold - 1; turn = mem.dir; speed = 0.6; }
else if (sense.front < 4 || sense.ahead == PIT) { if (${b} > 0) { mem.dir = 1; } else { mem.dir = -1; } mem.hold = 10; }
drive(clamp(speed + turn * 0.5, -1, 1), clamp(speed - turn * 0.5, -1, 1));`;
const GATE_PROGRAM = `let b = sense.goal_bearing;
if (mem.thru == 0) {
  if (sense.door_open == 0) { b = sense.button_bearing; } else { b = sense.door_bearing; }
  if (sense.door_open == 1 && sense.door_dist < 2.5) { mem.thru = 1; }
}
${STEER_B("b")}`;
const CARGO_PROGRAM = `let b = sense.goal_bearing;
if (mem.have == 0) { b = sense.crate_bearing; if (sense.crate_dist < 1.8) { grab(); mem.have = 1; } }
else { grab(); }
${STEER_B("b")}`;
export const FOLLOW_PROGRAM = `deploy();
let turn = 0;
let speed = 0.4;
if (recv(0) > 0) {
  let want = wrap(atan2(recv(1) - sense.pos_y, recv(0) - sense.pos_x) - sense.heading);
  turn = clamp(want * 1.5, -1, 1);
  speed = 1;
}
if (mem.h > 0) {
  mem.h = mem.h - 1;
  drive(-0.5, 0.5);
} else {
  if (sense.ahead == PIT) {
    mem.h = 8;
    drive(-0.5, 0.5);
  } else {
    drive(clamp(speed + turn * 0.5, -1, 1), clamp(speed - turn * 0.5, -1, 1));
  }
}`;
export const LEAD_PROGRAM = `send(0, sense.x);
send(1, sense.y);
let b = sense.goal_bearing;
let go = 1;
if (sense.home_dist > 12) { go = 0; }
drive(go * clamp(0.9 + b, -1, 1), go * clamp(0.9 - b, -1, 1));`;
const LIGHTFAST = { chassis: "light" as const, cpu: "fast" as const };
REFERENCES.gateBot = B({ ...LIGHTFAST, sensors: ["ranger_front", "ground", "beacon", "machine"], program: GATE_PROGRAM });
REFERENCES.checkpointBot = B({ ...LIGHTFAST, sensors: ["ranger_front", "ground", "beacon"], program: STEER_B("sense.goal_bearing") });
REFERENCES.cargoBot = B({ ...LIGHTFAST, sensors: ["ranger_front", "ground", "beacon", "machine"], extras: ["grabber"], program: CARGO_PROGRAM });
REFERENCES.scoutTeam = B({ ...LIGHTFAST, sensors: ["ground", "gps", "gyro"], extras: ["scout_bay"], program: FOLLOW_PROGRAM, scoutProgram: LEAD_PROGRAM });
/** Fall back on the robot's own beacon when the scout goes quiet. */
export const FOLLOW_BEACON_PROGRAM = FOLLOW_PROGRAM.replace("let speed = 0.4;", "let speed = 0.9;\nturn = clamp(sense.goal_bearing * 1.5, -1, 1);").replace("if (recv(0) > 0) {", "if (recv(0) > 0 && sense.t < 5) {");
const SILENCE_FIX = { sensors: ["ground", "gps", "gyro", "beacon"], program: FOLLOW_BEACON_PROGRAM };
Object.assign(FIXES, {
  "c8-signal-check": { program: FOLLOW_PROGRAM },
  "c8-radio-silence": SILENCE_FIX,
  "c8-whose-fault": { scoutProgram: LEAD_PROGRAM },
  "c8p-hand-off": { program: FOLLOW_PROGRAM },
  "c8p-dead-radio": SILENCE_FIX,
});

// ---- Courses 9 and 10: the repairs reuse the Course 7 designs ----
Object.assign(FIXES, {
  "c9-reality-gap": patch("light/medium/small/pit"),
  "c9-setup-and-loop": patch("armored/medium/small"),
  "c9-pin-it-down": patch("heavy/small/small"),
  "c9-scale-it": patch("light/medium/small/pit"),
  "c9-fail-safe": patch("heavy/medium/small/pit/float"),
  "c9-readiness-check": patch("armored/medium/small"),
  "c9-shopping-list": patch("armored/medium/small/float"),
  "c9-code-review": patch("heavy/small/small/float"),
  "c9-bench-test": patch("light/medium/small/pit"),
  "c9-honest-report": patch("armored/medium/small"),
  "c9p-cycle-crunch": patch("light/large/medium/pit"),
  "c9p-wrong-units": patch("heavy/medium/medium/pit"),
  "c9p-runaway": patch("armored/medium/small"),
  "c9p-brownout": patch("light/small/small/float"),
  "c9p-sensor-swap": patch("heavy/small/small"),
  "c9p-loose-pin": patch("light/medium/small/pit"),
  "c9p-watchdog-bite": patch("armored/medium/small/float"),
  "c9p-cheap-board": patch("heavy/medium/small/pit/float"),
  "c9p-overheat": patch("light/medium/small/pit"),
  "c9p-field-fix": patch("armored/medium/small"),
  "c10-problem-first": patch("light/medium/small/pit"),
  "c10-write-the-spec": patch("heavy/medium/small/pit/float"),
  "c10-three-designs": patch("armored/medium/small"),
  "c10-red-team": patch("armored/medium/small/float"),
  "c10-verify-first": patch("heavy/small/small/float"),
  "c10-known-unknowns": patch("light/medium/small/pit"),
  "c10-peer-review": patch("armored/medium/small"),
  "c10-design-record": patch("light/large/medium/pit"),
  "c10-your-call": patch("heavy/medium/medium/pit"),
  "c10-capstone-mission": patch("armored/medium/small"),
  "c10p-impossible-brief": patch("armored/medium/small"),
  "c10p-conflicting-goals": patch("heavy/small/small"),
  "c10p-moving-target": patch("light/medium/small/pit"),
  "c10p-incomplete-data": patch("heavy/medium/small/pit/float"),
  "c10p-sabotage": patch("armored/medium/small"),
  "c10p-budget-cut": patch("armored/medium/small/float"),
  "c10p-zero-info": patch("heavy/small/small/float"),
  "c10p-audit": patch("light/medium/small/pit"),
  "c10p-hand-over": patch("armored/medium/small"),
  "c10p-final-exam": patch("light/large/medium/pit"),
});

/** Pit Stop: navigate the checkpoints, and when the battery drops below 35% break off, home on the nearest station and charge to 92%. */
const PS_NAV = `let turn = clamp(sense.goal_bearing * 1.5, -1, 1);
let speed = 1;
if (mem.hold > 0) { mem.hold = mem.hold - 1; turn = mem.dir; speed = 0.6; }
else if (sense.front < 4 || sense.ahead == PIT) { if (sense.goal_bearing > 0) { mem.dir = 1; } else { mem.dir = -1; } mem.hold = 10; }
drive(clamp(speed + turn * 0.5, -1, 1), clamp(speed - turn * 0.5, -1, 1));`;
export const PIT_STOP_NO_CHARGE: Blueprint = B({ chassis: "light", motor: "medium", battery: "small", cpu: "fast", sensors: ["ranger_front", "ground", "beacon", "dock"], program: PS_NAV });
export const PIT_STOP_REF: Blueprint = { ...PIT_STOP_NO_CHARGE, program: `if (sense.battery < 35 && mem.mode == 0) { mem.mode = 1; }
if (mem.mode == 1 && sense.charging == 1 && sense.battery > 92) { mem.mode = 0; }
if (mem.mode == 1) {
  if (sense.dock_dist < 0.9 || sense.charging == 1) { drive(0, 0); }
  else {
    let t2 = clamp(sense.dock_bearing * 1.5, -1, 1);
    let sp = 1;
    if (sense.dock_dist < 3) { sp = 0.35; }
    if (sense.front < 2.5 && sense.dock_dist > 3) { t2 = 1; }
    drive(clamp(sp + t2 * 0.5, -1, 1), clamp(sp - t2 * 0.5, -1, 1));
  }
} else {
${PS_NAV}
}` };
