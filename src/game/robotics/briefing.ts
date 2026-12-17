/** Challenge definitions and the text a player copies to an AI. The briefing never reveals a map. */
import {
  BATTERIES, CHASSIS, CPUS, DEFAULT_BLUEPRINT, DRIVES, EXTRAS, MOTORS, SENSORS, serialize, type Blueprint, type Part,
} from "./parts";
import { SCRIPT_REFERENCE } from "./script";
import type { GenConfig } from "./world";
import { LADDER } from "../proving-ground/curriculum/ladder";
import { customChallenge } from "./custom";
import type { PartSlot } from "./sim";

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
  /** Curriculum "reading the machine" challenges: a ready-made robot with a flaw in it. It is a puzzle to diagnose, never a solution. */
  given?: { note: string; blueprint: Blueprint };
  /** Curriculum: clear at least this many of 10 maps with Stress ×10 to count as done. Shown on the mission screen and in the stress banner. */
  target?: number;
  /** Curriculum: Blind Mode is switched on when this mission is chosen (the learner may switch it off). */
  blind?: boolean;
  /** Curriculum: extras the robot must carry (the mission cannot start without them). */
  requires?: string[];
  /** Player-made challenges: the only parts allowed in each slot. */
  allow?: Partial<Record<PartSlot, string[]>>;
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
        "1 to 2 conveyor belts, 5 to 8 units wide, that push sideways (up or down the map) at 3 to 4.5 units per second and reverse direction every 5 to 11 seconds.",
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
  {
    id: "rolling-thunder",
    name: "Rolling Thunder",
    tagline: "The boulders are not staying put.",
    story: "A quarry floor where loose boulders roll back and forth along fixed lanes. They hit hard, and they do not slow down for you.",
    limit: 80,
    budget: { cost: 100, mass: 40 },
    gen: { rocks: [3, 5], pits: [1, 1], floods: [0, 0], belts: [0, 0], shutters: [0, 0], drones: [0, 0], rollers: [2, 3] },
    intel: {
      hazards: ["1 bottomless pit, position unknown", "3 to 5 fixed boulders, layout unknown"],
      terrain: [],
      objects: ["2 to 3 rolling boulders, 1 to 1.6 units in radius, moving along straight 7 to 13 unit lanes (east-west or north-south) at 2.5 to 4.5 units per second. A hit costs 20 damage and shoves you."],
    },
  },
  {
    id: "crusher-corridor",
    name: "Crusher Corridor",
    tagline: "Time the stamp.",
    story: "An abandoned press line. Hydraulic crushers stamp down from the ceiling or up from the floor, and a shutter wall guards the way through.",
    limit: 85,
    budget: { cost: 105, mass: 42 },
    gen: { rocks: [2, 3], pits: [0, 0], floods: [0, 0], belts: [0, 0], shutters: [1, 1], drones: [0, 0], crushers: [2, 3] },
    intel: {
      hazards: ["2 to 3 fixed boulders, layout unknown"],
      terrain: [
        "2 to 3 crushers, each 2.2 units wide, reaching 14 to 19 units in from the top or the bottom of the map. Each is retracted for about a third of its 4.5 to 8 second cycle. Contact costs 35 damage.",
        "1 sliding shutter wall with a 5 to 6.5 unit gap.",
      ],
      objects: [],
    },
  },
  {
    id: "gale-ridge",
    name: "Gale Ridge",
    tagline: "A light robot is a kite.",
    story: "An exposed ridge with pits on both sides. Gusts of wind pulse across it, pushing lighter and looser robots sideways, towards the edge.",
    limit: 75,
    budget: { cost: 95, mass: 36 },
    gen: { rocks: [3, 4], pits: [2, 3], floods: [0, 0], belts: [0, 0], shutters: [0, 0], drones: [0, 0], winds: [1, 2] },
    intel: {
      hazards: ["2 to 3 bottomless pits, positions unknown", "3 to 4 boulders, layout unknown"],
      terrain: ["1 to 2 wind belts, 6 to 9 units wide, running top to bottom of the map. Gusts of 4 to 6 units of push on a 5 to 10 second cycle that swing north then south. Light robots, hover pads and loose drives are pushed hardest. Heavy robots and legs resist."],
      objects: [],
    },
  },
  {
    id: "sweeper-hall",
    name: "Sweeper Hall",
    tagline: "Rotating arms and watchful drones.",
    story: "A cleaning facility gone wrong. Rotating sweeper arms on fixed posts cut across the hall while maintenance drones patrol between them.",
    limit: 85,
    budget: { cost: 105, mass: 40 },
    gen: { rocks: [1, 2], pits: [1, 1], floods: [0, 0], belts: [0, 0], shutters: [0, 0], drones: [1, 2], sweepers: [2, 3] },
    intel: {
      hazards: ["1 bottomless pit, position unknown", "A couple of boulders, layout unknown"],
      terrain: [],
      objects: [
        "2 to 3 sweeper arms, 4.5 to 6.5 units long, turning at 0.6 to 1.2 radians per second on a solid post 1.4 units wide. A hit costs 30 damage.",
        "1 to 2 patrol drones on 6 to 12 unit lines, 2 to 3.8 units per second. A hit costs 25 damage.",
      ],
    },
  },
  {
    id: "proving-finals",
    name: "Proving Finals",
    tagline: "Every hazard the Ground has.",
    story: "The graduation run. Tides, belts, a shutter, a crusher, wind, rolling boulders, a sweeper and a drone share one course. There is no single trick that clears it.",
    limit: 100,
    budget: { cost: 130, mass: 46 },
    gen: { rocks: [3, 4], pits: [2, 2], floods: [1, 1], belts: [1, 1], shutters: [1, 1], drones: [1, 1], rollers: [1, 1], crushers: [1, 1], sweepers: [1, 1], winds: [1, 1] },
    intel: {
      hazards: ["2 bottomless pits, positions unknown", "3 to 4 boulders, layout unknown"],
      terrain: [
        "1 tide channel (3.5 to 6 units wide, 8 to 16 second cycle).",
        "1 conveyor belt that reverses every 5 to 11 seconds.",
        "1 sliding shutter wall with a moving gap.",
        "1 crusher stamping from the top or bottom (35 damage on contact).",
        "1 wind belt with gusts of 4 to 6 units on a 5 to 10 second cycle.",
      ],
      objects: [
        "1 rolling boulder on a straight lane (20 damage).",
        "1 sweeper arm on a post (30 damage).",
        "1 patrol drone (25 damage).",
      ],
    },
  },
  {
    id: "stair-climb",
    name: "Stair Climb",
    tagline: "The goal is one floor up.",
    story: "A two-storey depot. The recovery beacon is on the upper floor, and the only way up is a staircase somewhere on the ground floor. Wheels were not made for stairs.",
    limit: 90,
    budget: { cost: 125, mass: 48 },
    gen: { rocks: [2, 3], pits: [0, 1], floods: [0, 0], belts: [0, 0], shutters: [0, 0], drones: [1, 1], levels: 2, stairs: true },
    intel: {
      hazards: ["Up to 1 bottomless pit per floor, positions unknown", "2 to 3 boulders per floor, layout unknown"],
      terrain: ["2 floors. One staircase joins them: 5 units long and 4 wide, climbed by driving east through it, position unknown. Only treads and legs can climb stairs (at 60% and 75% of their speed). Wheels and hover pads treat it as a wall. The goal is on the upper floor."],
      objects: ["1 patrol drone per floor on a 6 to 12 unit line, 2 to 3.8 units per second. A hit costs 25 damage."],
    },
  },
  {
    id: "lift-lobby",
    name: "Lift Lobby",
    tagline: "Press the button. Wait. Get in.",
    story: "A two-storey tower with no stairs, only an elevator. Its doors only open when it has been called, and it will not move until a rider presses the button inside.",
    limit: 100,
    budget: { cost: 125, mass: 48 },
    gen: { rocks: [2, 3], pits: [1, 1], floods: [0, 0], belts: [0, 0], shutters: [0, 0], drones: [1, 1], levels: 2, elevator: true },
    intel: {
      hazards: ["1 bottomless pit per floor, positions unknown", "2 to 3 boulders per floor, layout unknown"],
      terrain: [
        "2 floors joined only by an elevator. Its shaft is 4.4 units square with open doors on its west and east sides (you drive in one side and out the other), somewhere in the east half of each floor.",
        "Each floor has one call button (a 1.8 unit pad on the floor, position unknown). Driving onto it calls the elevator, which takes 2.5 seconds per floor to arrive. Its doors stay open for 16 seconds, or as long as you are inside. It starts on the upper floor.",
        "Inside the cab is a ride button (a pad on the floor at the back). Driving onto it sends the cab one floor up, or back to the ground floor from the top. The goal is on the upper floor.",
      ],
      objects: ["1 patrol drone per floor on a 6 to 12 unit line, 2 to 3.8 units per second. A hit costs 25 damage."],
    },
  },
  {
    id: "skyline-run",
    name: "Skyline Run",
    tagline: "Three floors, two ways up, one you need.",
    story: "A three-storey tower. A staircase joins the ground floor to the first floor, but only the elevator reaches the top, where the goal is.",
    limit: 130,
    budget: { cost: 140, mass: 52 },
    gen: { rocks: [2, 3], pits: [1, 1], floods: [0, 0], belts: [0, 1], shutters: [0, 0], drones: [1, 1], levels: 3, stairs: true, elevator: true },
    intel: {
      hazards: ["1 bottomless pit per floor, positions unknown", "2 to 3 boulders per floor, layout unknown"],
      terrain: [
        "3 floors. One staircase joins the ground floor to the first floor (5 by 4 units, driven east). Only treads and legs can climb it.",
        "An elevator serves all three floors, with a call button on each floor and a ride button inside the cab. The ride button goes up one floor, and wraps from the top back to the ground. It starts on the top floor. The goal is on the top floor.",
        "0 or 1 conveyor belt per floor.",
      ],
      objects: ["1 patrol drone per floor, 25 damage a hit."],
    },
  },
  {
    id: "vault-run",
    name: "Vault Run",
    tagline: "A locked door and a button somewhere else.",
    story: "A strongroom wall runs across the arena with a single doorway, shut tight. The opening button is on the floor on your side of the wall, not on the door.",
    limit: 80,
    budget: { cost: 120, mass: 45 },
    gen: { rocks: [2, 3], pits: [1, 1], floods: [0, 0], belts: [0, 0], shutters: [0, 0], drones: [0, 0], gate: true },
    intel: {
      hazards: ["1 bottomless pit, position unknown", "2 to 3 boulders, layout unknown"],
      terrain: [
        "A solid wall across the whole arena, in the middle third, with one doorway about 4.8 units wide. The door is shut until something presses the button.",
        "The button is a 2.2 unit pad on the floor on the start side of the wall, position unknown. Driving onto it opens the door for 14 seconds (stepping on it again restarts the timer). The door never closes on a robot in the doorway.",
      ],
      objects: [],
    },
  },
  {
    id: "cargo-run",
    name: "Cargo Run",
    tagline: "Fetch the crate. Open the door. Deliver.",
    story: "A crate sits near the start. The goal zone only counts if the crate is inside it, and there is a locked door in the way.",
    limit: 110,
    budget: { cost: 140, mass: 50 },
    gen: { rocks: [2, 3], pits: [1, 1], floods: [0, 0], belts: [0, 0], shutters: [0, 0], drones: [1, 1], gate: true, cargo: true },
    intel: {
      hazards: ["1 bottomless pit, position unknown (a crate dropped into it is lost)", "2 to 3 boulders, layout unknown"],
      terrain: [
        "One crate, 1.4 units across, on the start side of the arena. Fit a grabber, then grab() when it is within 2.2 units ahead and release() to put it down. Carrying it adds 5 mass.",
        "A wall across the arena with one doorway about 4.8 units wide, shut until a floor button on the start side (2.2 unit pad) is driven onto. It then stays open 14 seconds.",
        "The goal counts only when the crate is inside the goal zone with you.",
      ],
      objects: ["1 patrol drone on a 6 to 12 unit line, 2 to 3.8 units per second. A hit costs 25 damage."],
    },
  },
  {
    id: "scout-ahead",
    name: "Scout Ahead",
    tagline: "Send something small to look first.",
    story: "A long crossing with a bigger budget, built for a robot that carries a scout. The scout flies over everything and can tell you what it sees, if you teach the two of you to talk.",
    limit: 90,
    budget: { cost: 150, mass: 50 },
    gen: { rocks: [4, 6], pits: [2, 3], floods: [1, 1], belts: [0, 0], shutters: [0, 0], drones: [1, 1] },
    intel: {
      hazards: ["2 to 3 bottomless pits, positions unknown", "4 to 6 boulders, layout unknown"],
      terrain: ["1 flood channel that comes and goes, position unknown."],
      objects: ["1 patrol drone on a 6 to 12 unit line, 2 to 3.8 units per second. A hit costs 25 damage.", "Your scout (if you fit a scout bay) flies over everything, so none of the above can hurt it, but it only has 45 energy."],
    },
  },
  {
    id: "waypoint-run",
    name: "Waypoint Run",
    tagline: "Three stops, in order, then home.",
    story: "A survey route: the robot must pass through three marked zones in order before the recovery beacon will accept it. Skipping a stop does not count.",
    limit: 100,
    budget: { cost: 110, mass: 42 },
    gen: { rocks: [3, 4], pits: [1, 2], floods: [1, 1], belts: [0, 0], shutters: [0, 0], drones: [0, 1], checkpoints: 3 },
    intel: {
      hazards: ["1 to 2 bottomless pits, positions unknown", "3 to 4 boulders, layout unknown"],
      terrain: [
        "3 checkpoint zones, each 4 units across, spread west to east in the order you must visit them. Driving into one counts it. The goal only counts after all three.",
        "1 flood channel that comes and goes, position unknown.",
      ],
      objects: ["0 or 1 patrol drone on a 6 to 12 unit line. A hit costs 25 damage."],
    },
  },
  {
    id: "pit-stop",
    name: "Pit Stop",
    tagline: "A long route on a small battery. Plan to recharge.",
    story: "Four survey stops and the recovery beacon, and only the small battery is allowed. Two charging stations sit somewhere on the route. A robot that never stops to charge will usually run flat. Teach yours when to break off, find a station, charge, and carry on.",
    limit: 150,
    budget: { cost: 100, mass: 40 },
    allow: { battery: ["small"] },
    gen: { rocks: [3, 5], pits: [1, 2], floods: [0, 0], belts: [0, 0], shutters: [0, 0], drones: [0, 0], winds: [1, 1], checkpoints: 4, chargers: 2 },
    intel: {
      hazards: ["1 to 2 bottomless pits, positions unknown", "3 to 5 boulders, layout unknown"],
      terrain: [
        "4 checkpoint zones, spread west to east in the order you must visit them. The goal only counts after all four.",
        "2 charging stations, positions unknown. Park on one, nearly still (under 0.4 units a second), and it refills the battery at about 12 energy a second. A dock finder points to the nearest one and reports when you are charging.",
        "1 wind belt running top to bottom of the map, with gusts that swing north then south. Fighting it costs energy.",
        "Only the small battery (60 energy) is allowed.",
      ],
      objects: [],
    },
  },
];

/** Free-play missions are CHALLENGES; curriculum challenges (LADDER) are found by id but are not listed as free-play missions. */
export const getChallenge = (id: string): Challenge | undefined => CHALLENGES.find((c) => c.id === id) ?? LADDER.find((c) => c.id === id) ?? customChallenge(id) ?? undefined;

const row = (p: Part, extra = "") => `- ${p.id}: cost ${p.cost}, mass ${p.mass}${extra}. ${p.note}`;

/**
 * What the player pastes into an AI first: the rules of the game and the RobotScript structure, and nothing about
 * any particular challenge. The player has to describe their challenge to the AI themselves.
 */
export function aiPrompt(): string {
  return `You are helping me design and program a robot for a 2D engineering game called The Proving Ground. I will describe a challenge to you in my own words. You then design the robot as a COPY-AND-PASTE BLUEPRINT in exactly the format shown below. I will paste your answer into the game, run it, and tell you what happened.

Do not guess the challenge. If my description is missing something you need (budget limits, time limit, which hazards exist), ask me before designing.

GENERAL RULES OF THE GAME
- The robot starts at the west edge of a 48 by 24 arena, facing east, and must get within 2 units of the goal circle on the east side before time runs out.
- The map is procedurally generated on every run and the robot is never told where anything is. It must sense and react, and it will be tested on many different maps. Robustness beats luck.
- A challenge has a cost budget and a mass limit (I will tell you them). Heavier robots are slower and accelerate worse. Sensors and the computer drain the battery.
- Things a map can contain: boulders (solid; crashing into one at speed damages the hull, more for heavy robots); bottomless pits (falling in ends the run, unless hover pads are moving faster than 1.2 units/s); tide channels that fill with water and drain on a cycle (water slows a robot and damages it unless it has flotation skirts, a sealed hull or hover pads); conveyor belts that push a robot sideways and reverse direction (wheels slip badly, treads grip, legs barely slip, hover pads ignore them); sliding shutter walls with a moving gap; patrol drones (25 damage, 12 with shield plating); rolling boulders on fixed lanes (20 damage); crushers stamping from the top or bottom edge (35 damage); rotating sweeper arms on posts (30 damage); wind belts whose gusts push sideways harder on light robots and on hover pads. Crash bumpers halve all collision damage. Some maps have several floors: stairs join two floors and can be climbed only by treads (60% speed) and legs (75% speed), while wheels and hover pads treat them as walls; an elevator serves every floor, is called by driving onto the call button on your floor, takes 2.5 seconds per floor, keeps its doors open for 16 seconds (or while you are inside), and carries you up one floor when you drive onto the ride button inside it. The goal is on the top floor. Not every map has every kind.
- A run also ends if the battery is empty and the robot stops, or its integrity reaches 0.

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
Top speed is about min(6, 4.5 x thrust / total mass) times the drive's speed (wheels 1.0, treads 0.75, legs 0.8, hover 1.0). Collision damage grows with mass and the square of speed.  Terrain codes from the ground scanner: FLOOR=0, WATER=1, PIT=2, BELT=3, STAIRS=4, PAD=5 (a button), LIFT=6 (the floor of an open elevator).

${SCRIPT_REFERENCE}

ANSWER FORMAT (reply with ONE code block in exactly this shape, then briefly explain your engineering reasoning):
\`\`\`
${serialize({ ...DEFAULT_BLUEPRINT }).trim()}
\`\`\`
Rules for the block: one "key: value" per line; part ids lowercase exactly as listed; "sensors:" and "extras:" are comma separated lists (leave extras empty if none); everything after the "program:" line is RobotScript. A program may only use sense.* values from the sensors you fitted.

OPTIONAL: Arduino-style C++ instead of RobotScript. If I ask for it, put the controller in a version-2 block: first lines "roboscript_version: 2", "name: ...", "target: simulation", then "build:" (the same key: value lines, indented two spaces), then "controller main:" with "  language: arduino-cpp" and "  source: |" followed by the C++ indented four spaces. The C++ is a SUBSET: #include <RoboScript.h>; global int/float/bool variables and fixed arrays (kept between loop() calls); component objects bound by id, only for parts fitted: Motor left("left_motor"); Motor right("right_motor") with setSpeed(-1..1); DistanceSensor f("ranger_front") with readCM(); GoalSensor g("beacon") with bearing(), distance(); Gripper("grabber") with close(), open(); Gyro("gyro") with heading(); void setup() (once) and void loop() (every tick); helper functions; if/else; for loops with literal bounds; constrain, min, max, abs, sqrt, sin, cos, atan2, floor, round; millis() (simulated time). Not available: while, delay(), Serial, strings, classes, pointers, random, pin I/O. All numbers are floating point. The same cycle budget applies, so keep it short.

When I report a result, use it to improve the design. Change one thing at a time where you can.`;
}
