/** Challenge definitions and the text a player copies to an AI. The briefing never reveals a map. */
import {
  BATTERIES, CHASSIS, CPUS, DEFAULT_BLUEPRINT, DRIVES, EXTRAS, MOTORS, SENSORS, serialize, type Part,
} from "./parts";
import { SCRIPT_REFERENCE } from "./script";
import type { GenConfig } from "./world";

export interface Challenge {
  id: string;
  name: string;
  tagline: string;
  story: string;
  limit: number;
  budget: { cost: number; mass: number };
  gen: GenConfig;
  /** What the player is told in advance: kinds of hazards and movers, never positions. */
  intel: { hazards: string[]; terrain: string[]; objects: string[] };
}

export const CHALLENGES: Challenge[] = [
  {
    id: "tidal-crossing",
    name: "Tidal Crossing",
    tagline: "Cross the flats between the tides.",
    story: "Your robot is dropped at the west edge of a tidal flat and must reach the recovery beacon at the east edge. The tide channels come and go.",
    limit: 70,
    budget: { cost: 90, mass: 38 },
    gen: { rocks: [3, 6], pits: [1, 2], floods: [1, 2], belts: [0, 0], shutters: [0, 0], drones: [0, 0] },
    intel: {
      hazards: ["1 to 2 bottomless pits, positions unknown", "Scattered boulders, layout unknown"],
      terrain: ["1 to 2 tide channels that run top to bottom of the map. Each is 3.5 to 6 units wide and fills and drains on a cycle of 8 to 16 seconds. Water slows you and damages you unless you have flotation."],
      objects: [],
    },
  },
  {
    id: "shifting-vault",
    name: "Shifting Vault",
    tagline: "The walls move. So does the floor.",
    story: "A collapsed storage vault. Shutters slide open and shut, belts shove anything on them sideways, and a maintenance drone still patrols.",
    limit: 80,
    budget: { cost: 100, mass: 40 },
    gen: { rocks: [2, 4], pits: [1, 1], floods: [0, 0], belts: [1, 2], shutters: [1, 2], drones: [1, 1] },
    intel: {
      hazards: ["1 bottomless pit, position unknown", "A few boulders, layout unknown"],
      terrain: [
        "1 to 2 sliding shutters: full-height walls with a 5 to 6.5 unit gap that slides up and down every 5 to 9 seconds.",
        "1 to 2 conveyor belts, 5 to 8 units wide, that push sideways (up or down the map) at 2 to 3 units per second and reverse direction every 5 to 11 seconds.",
      ],
      objects: ["1 patrol drone sweeping back and forth along a 6 to 12 unit line at 2 to 3.8 units per second. A hit costs 25 damage."],
    },
  },
  {
    id: "gauntlet",
    name: "The Gauntlet",
    tagline: "Everything at once.",
    story: "The final proving run. Tides, belts, shutters and two drones, all on one course, with a tighter budget.",
    limit: 90,
    budget: { cost: 110, mass: 42 },
    gen: { rocks: [3, 5], pits: [2, 3], floods: [1, 1], belts: [1, 1], shutters: [1, 1], drones: [2, 2] },
    intel: {
      hazards: ["2 to 3 bottomless pits, positions unknown", "Boulders, layout unknown"],
      terrain: [
        "1 tide channel (3.5 to 6 units wide, 8 to 16 second cycle).",
        "1 conveyor belt (5 to 8 units wide) that reverses every 5 to 11 seconds.",
        "1 sliding shutter wall with a moving gap.",
      ],
      objects: ["2 patrol drones on 6 to 12 unit lines, 2 to 3.8 units per second. A hit costs 25 damage."],
    },
  },
];

export const getChallenge = (id: string) => CHALLENGES.find((c) => c.id === id);

const row = (p: Part, extra = "") => `- ${p.id}: cost ${p.cost}, mass ${p.mass}${extra}. ${p.note}`;

/** The complete instructions to paste into any AI chat. It contains rules and the briefing, never a map. */
export function aiPrompt(c: Challenge): string {
  return `You are helping me design and program a robot for a 2D engineering game called The Proving Ground. I will paste your answer into the game, run it, and tell you what happened. Please design the robot as a COPY-AND-PASTE BLUEPRINT in exactly the format shown below.

CHALLENGE: ${c.name}
${c.story}
Goal: drive from the start (west side, heading east) to the goal circle (east side) within ${c.limit} seconds. The arena is 48 wide by 24 tall. The goal is reached within 2 units of its centre.
IMPORTANT: the map is procedurally generated on every run. You are NOT told where anything is. Your robot must sense and react, and it will be tested on several different maps. Think like an engineer: robustness beats luck.

What I know in advance (kinds only, never positions):
Hazards:
${c.intel.hazards.map((s) => `- ${s}`).join("\n") || "- none"}
Moving terrain:
${c.intel.terrain.map((s) => `- ${s}`).join("\n") || "- none"}
Moving objects:
${c.intel.objects.map((s) => `- ${s}`).join("\n") || "- none"}
Falling in a pit ends the run instantly. Running out of battery or integrity ends it too.

BUDGET: total cost must be at most ${c.budget.cost} and total mass at most ${c.budget.mass}. Heavier robots are slower and accelerate worse. Sensors and the computer drain the battery.

PARTS (pick exactly one chassis, drive, motor, battery and cpu; any number of sensors and extras):
Chassis:
${CHASSIS.map((p) => row(p, `, ${p.hp} hit points`)).join("\n")}
Drive:
${DRIVES.map((p) => row(p)).join("\n")}
Motor:
${MOTORS.map((p) => row(p, `, thrust ${p.thrust}, power draw ${p.draw}/s at full throttle`)).join("\n")}
Battery:
${BATTERIES.map((p) => row(p)).join("\n")}
CPU:
${CPUS.map((p) => row(p, `, ${p.cycles} cycles per tick`)).join("\n")}
Sensors (what each adds to the sense.* values):
${SENSORS.map((p) => row(p, ` (gives sense.${p.reads.join(", sense.")})`)).join("\n")}
Every robot also gets free telemetry: sense.t (seconds), sense.battery (0-100), sense.integrity (0-100).
Extras:
${EXTRAS.map((p) => row(p)).join("\n")}
Top speed is about min(6, 4.5 x thrust / total mass), 25% less on tracks. Terrain codes from the ground scanner: FLOOR=0, WATER=1, PIT=2, BELT=3.

${SCRIPT_REFERENCE}

ANSWER FORMAT (reply with ONE code block in exactly this shape, then briefly explain your engineering reasoning):
\`\`\`
${serialize({ ...DEFAULT_BLUEPRINT }).trim()}
\`\`\`
Rules for the block: one "key: value" per line; part ids lowercase exactly as listed; "sensors:" and "extras:" are comma separated lists (leave extras empty if none); everything after the "program:" line is RobotScript. A program may only use sense.* values from the sensors you fitted.

When I report a result, use it to improve the design. Change one thing at a time where you can.`;
}
