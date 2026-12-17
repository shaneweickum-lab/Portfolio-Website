/**
 * Curriculum challenges (Course 1 so far). They use the same simulator and the same rules as every other mission; only the
 * map settings, budgets and stories are gentler. The maps are still generated fresh for every run and the briefing lists
 * kinds only, never positions. Reference solutions live in tests/fixtures (NOT here) so they never ship to the browser;
 * a test proves every challenge here is winnable within its budget.
 */
import type { Challenge } from "../../robotics/briefing";
import { DEFAULT_BLUEPRINT, type Blueprint } from "../../robotics/parts";
import type { GenConfig, Range } from "../../robotics/world";

const R0: Range = [0, 0];
const base: GenConfig = { rocks: R0, pits: R0, floods: R0, belts: R0, shutters: R0, drones: R0 };

const count = (r: Range) => (r[0] === r[1] ? `${r[0]}` : `${r[0]} to ${r[1]}`);
function intelFor(g: GenConfig): Challenge["intel"] {
  const hazards: string[] = [], terrain: string[] = [];
  if (g.pits[1] > 0) hazards.push(`${count(g.pits)} bottomless ${g.pits[1] === 1 ? "pit" : "pits"}, positions unknown`);
  if (g.rocks[1] > 0) hazards.push(`${count(g.rocks)} ${g.rocks[1] === 1 ? "boulder" : "boulders"}, layout unknown`);
  if (g.floods[1] > 0) terrain.push(`${count(g.floods)} tide ${g.floods[1] === 1 ? "channel" : "channels"} that run top to bottom of the map and fill and drain on a cycle. Water slows you and damages you unless you have flotation.`);
  if (!hazards.length && !terrain.length) hazards.push("Nothing in the way: open ground.");
  if (g.shutters[1] > 0) terrain.push(`${count(g.shutters)} sliding ${g.shutters[1] === 1 ? "shutter" : "shutters"}: full-height walls with a gap that slides up and down every few seconds.`);
  if (g.belts[1] > 0) terrain.push(`${count(g.belts)} conveyor ${g.belts[1] === 1 ? "belt" : "belts"} that push sideways (up or down the map) and reverse direction every few seconds.`);
  if (g.checkpoints) terrain.push(`${g.checkpoints} checkpoint zones, spread west to east in the order you must visit them. The goal only counts after all of them.`);
  const objects = g.drones[1] > 0 ? [`${count(g.drones)} patrol ${g.drones[1] === 1 ? "drone" : "drones"} sweeping back and forth along a line. A hit costs 25 damage.`] : [];
  if (g.align) terrain.push("The beacon is straight ahead of you, due east.");
  return { hazards, terrain, objects };
}

interface Def {
  id: string; name: string; tagline: string; story: string; limit: number; budget: { cost: number; mass: number };
  gen?: Partial<GenConfig>;
  given?: { note: string; blueprint: Blueprint };
  target?: number;
  blind?: boolean;
  requires?: string[];
}
const make = (d: Def): Challenge => {
  const gen: GenConfig = { ...base, ...d.gen };
  return { id: d.id, name: d.name, tagline: d.tagline, story: d.story, limit: d.limit, budget: d.budget, gen, intel: intelFor(gen), ...(d.given ? { given: d.given } : {}), ...(d.target ? { target: d.target } : {}), ...(d.blind ? { blind: true } : {}), ...(d.requires ? { requires: d.requires } : {}) };
};

/** Course 1, First Words: the ten guided challenges that go with the ten lessons (step 9 is the existing Tidal Crossing). */
export const COURSE1_GUIDED: Challenge[] = [
  make({ id: "c1-hello-robot", name: "Hello, Robot", tagline: "Your first drive.", story: "Open ground and a beacon straight ahead. All your robot has to do is go forward.", limit: 60, budget: { cost: 80, mass: 34 }, gen: { align: true } }),
  make({ id: "c1-straight-line", name: "Straight Line", tagline: "Say it clearly, and quickly.", story: "The same straight road, but the recovery crew will not wait. Ask for full speed.", limit: 30, budget: { cost: 80, mass: 34 }, gen: { align: true } }),
  make({ id: "c1-turn-left", name: "Turn Left", tagline: "The beacon is not straight ahead.", story: "Open ground again, but the beacon sits off to one side. Your robot has to turn toward it.", limit: 60, budget: { cost: 80, mass: 34 } }),
  make({ id: "c1-round-the-rock", name: "Round the Rock", tagline: "Something is in the way.", story: "A few boulders are scattered across the field. Go round them, not through them.", limit: 60, budget: { cost: 85, mass: 36 }, gen: { rocks: [1, 2] } }),
  make({ id: "c1-wet-feet", name: "Wet Feet", tagline: "The ground is soaked.", story: "A tide channel crosses the field and comes and goes. Water slows you down, so plan for the time.", limit: 70, budget: { cost: 85, mass: 36 }, gen: { floods: [1, 1] } }),
  make({ id: "c1-pit-stop", name: "Pit Stop", tagline: "There is a hole, and you cannot see it.", story: "One bottomless pit somewhere on the route. Your robot needs a way to sense the ground ahead.", limit: 70, budget: { cost: 95, mass: 38 }, gen: { pits: [1, 1] } }),
  make({ id: "c1-narrow-gap", name: "Narrow Gap", tagline: "Boulders everywhere.", story: "A rock field with narrow gaps. Careful steering gets through; bumping costs time.", limit: 70, budget: { cost: 85, mass: 36 }, gen: { rocks: [4, 6] } }),
  make({ id: "c1-mind-the-edge", name: "Mind the Edge", tagline: "Rocks and a pit together.", story: "Boulders to dodge and a pit to avoid. Describe both problems to your AI.", limit: 75, budget: { cost: 95, mass: 38 }, gen: { rocks: [2, 3], pits: [1, 1] } }),
  make({ id: "c1-beacon-at-dusk", name: "Beacon at Dusk", tagline: "Put the whole loop together.", story: "Boulders, a pit and a tide channel. Everything you have practised in this course, in one run.", limit: 80, budget: { cost: 100, mass: 40 }, gen: { rocks: [2, 3], pits: [1, 1], floods: [1, 1] } }),
];

/** Ten practice challenges that the lessons never teach: they only combine and stretch what was taught. */
export const COURSE1_PRACTICE: Challenge[] = [
  make({ id: "c1p-wide-open", name: "Wide Open", tagline: "Fast, on open ground.", story: "No hazards, but a short clock.", limit: 28, budget: { cost: 80, mass: 34 } }),
  make({ id: "c1p-two-rocks", name: "Two Rocks", tagline: "A light build.", story: "A few boulders, and a smaller budget than you are used to.", limit: 60, budget: { cost: 70, mass: 30 }, gen: { rocks: [2, 3] } }),
  make({ id: "c1p-puddle-hop", name: "Puddle Hop", tagline: "Tides, and rocks.", story: "A tide channel with boulders on either side.", limit: 65, budget: { cost: 85, mass: 36 }, gen: { floods: [1, 1], rocks: [2, 3] } }),
  make({ id: "c1p-dead-end", name: "Dead End", tagline: "Many boulders, short clock.", story: "A crowded field and not much time.", limit: 45, budget: { cost: 85, mass: 36 }, gen: { rocks: [5, 7] } }),
  make({ id: "c1p-first-flood", name: "First Flood", tagline: "Two channels.", story: "Two tide channels, closer together than you would like.", limit: 70, budget: { cost: 85, mass: 36 }, gen: { floods: [2, 2] } }),
  make({ id: "c1p-edge-walker", name: "Edge Walker", tagline: "Pits and boulders.", story: "A pit and a crowd of boulders to weave through.", limit: 70, budget: { cost: 95, mass: 38 }, gen: { pits: [1, 1], rocks: [4, 5] } }),
  make({ id: "c1p-quiet-field", name: "Quiet Field", tagline: "Cheapest robot that works.", story: "Open ground, a very small budget.", limit: 60, budget: { cost: 60, mass: 26 }, gen: { align: true } }),
  make({ id: "c1p-tight-start", name: "Tight Start", tagline: "Pit and a tide.", story: "A pit and a tide channel on the same crossing.", limit: 75, budget: { cost: 95, mass: 38 }, gen: { pits: [1, 1], floods: [1, 1] } }),
  make({ id: "c1p-long-way-round", name: "Long Way Round", tagline: "Pits, rocks and tides.", story: "Everything, with a slightly shorter clock than the guided finish.", limit: 70, budget: { cost: 100, mass: 40 }, gen: { rocks: [3, 4], pits: [1, 1], floods: [1, 1] } }),
  make({ id: "c1p-slow-and-steady", name: "Slow and Steady", tagline: "Two pits.", story: "Two bottomless pits on the route. Take your time, but not too much.", limit: 85, budget: { cost: 100, mass: 40 }, gen: { pits: [2, 2], rocks: [1, 2] } }),
];

/**
 * Course 2, Clear Instructions. The hazards stay mild, so what separates a good prompt from a vague one is the clock and the
 * budget: the limits are short (14 to 22 s) and the budgets are tight, so the motor choice and the wording of the request matter.
 * Step 10 is the existing Shifting Vault.
 */
export const COURSE2_GUIDED: Challenge[] = [
  make({ id: "c2-fetch-the-beacon", name: "Fetch the Beacon", tagline: "Goal first, then details.", story: "A short clock and a few boulders. Lead with the outcome you want.", limit: 20, budget: { cost: 70, mass: 30 }, gen: { rocks: [1, 2] } }),
  make({ id: "c2-budgeted-build", name: "Budgeted Build", tagline: "Give the facts, including the numbers.", story: "A small budget. Tell your assistant exactly what you can spend.", limit: 20, budget: { cost: 60, mass: 26 }, gen: { rocks: [2, 3] } }),
  make({ id: "c2-light-load", name: "Light Load", tagline: "Name the limits.", story: "Open ground, but the mass limit is low. Every part has a weight.", limit: 16, budget: { cost: 55, mass: 22 } }),
  make({ id: "c2-copy-this-shape", name: "Copy This Shape", tagline: "Show an example.", story: "A hidden pit. Paste a robot that worked before and ask for a change.", limit: 16, budget: { cost: 65, mass: 26 }, gen: { pits: [1, 1] } }),
  make({ id: "c2-exact-format", name: "Exact Format", tagline: "Ask for something you can paste.", story: "Two checkpoints in order. A reply in the wrong format will not even start.", limit: 18, budget: { cost: 70, mass: 28 }, gen: { rocks: [1, 2], checkpoints: 2 } }),
  make({ id: "c2-no-shortcuts", name: "No Shortcuts", tagline: "Say what NOT to do.", story: "Three checkpoints and a pit. Skipping one does not count.", limit: 22, budget: { cost: 70, mass: 28 }, gen: { pits: [1, 1], checkpoints: 3 } }),
  make({ id: "c2-pick-a-winner", name: "Pick a Winner", tagline: "Ask for options.", story: "A very short clock. The cheapest motor is too slow. Compare designs before you commit.", limit: 12, budget: { cost: 75, mass: 30 }, gen: { rocks: [2, 3] } }),
  make({ id: "c2-mission-engineer", name: "Mission Engineer", tagline: "Give it a role, then check.", story: "Two patrol drones and some boulders, against a short clock.", limit: 14, budget: { cost: 75, mass: 30 }, gen: { drones: [2, 2], rocks: [1, 2] } }),
  make({ id: "c2-two-step-crossing", name: "Two-Step Crossing", tagline: "One step per message.", story: "A sliding shutter to time. Get the driving right first, then the timing.", limit: 18, budget: { cost: 75, mass: 30 }, gen: { shutters: [1, 1], rocks: [1, 2] } }),
];

export const COURSE2_PRACTICE: Challenge[] = [
  make({ id: "c2p-featherweight", name: "Featherweight", tagline: "As light as it goes.", story: "No hazards, a tiny budget and a short clock.", limit: 14, budget: { cost: 50, mass: 20 } }),
  make({ id: "c2p-brick-budget", name: "Brick Budget", tagline: "Crowded field.", story: "Lots of boulders and a tight clock.", limit: 16, budget: { cost: 70, mass: 28 }, gen: { rocks: [3, 4] } }),
  make({ id: "c2p-hidden-tide", name: "Hidden Tide", tagline: "Water in the way.", story: "Tide channels and a few boulders.", limit: 20, budget: { cost: 65, mass: 26 }, gen: { floods: [1, 2], rocks: [1, 2] } }),
  make({ id: "c2p-sloppy-spec", name: "Sloppy Spec", tagline: "Three stops, tight budget.", story: "Three checkpoints in order, on a small budget.", limit: 20, budget: { cost: 65, mass: 26 }, gen: { checkpoints: 3 } }),
  make({ id: "c2p-tight-gate", name: "Tight Gate", tagline: "Shutters and a clock.", story: "One or two sliding shutters.", limit: 20, budget: { cost: 75, mass: 30 }, gen: { shutters: [1, 2], rocks: [1, 2] } }),
  make({ id: "c2p-one-shot", name: "One Shot", tagline: "Pits and speed.", story: "One or two hidden pits and a short clock.", limit: 16, budget: { cost: 70, mass: 28 }, gen: { pits: [1, 2] } }),
  make({ id: "c2p-overstuffed-brief", name: "Overstuffed Brief", tagline: "Everything at once.", story: "Drones, boulders and a pit.", limit: 18, budget: { cost: 80, mass: 32 }, gen: { drones: [1, 2], rocks: [2, 3], pits: [1, 1] } }),
  make({ id: "c2p-minimal-words", name: "Minimal Words", tagline: "Tide and belt.", story: "A tide channel and a conveyor belt on the same crossing.", limit: 18, budget: { cost: 65, mass: 26 }, gen: { floods: [1, 1], belts: [1, 1] } }),
  make({ id: "c2p-spec-swap", name: "Spec Swap", tagline: "Shutter and drone.", story: "A sliding shutter and a patrol drone.", limit: 20, budget: { cost: 80, mass: 32 }, gen: { shutters: [1, 1], drones: [1, 1] } }),
  make({ id: "c2p-cheap-crossing", name: "Cheap Crossing", tagline: "Pit and boulders on a shoestring.", story: "A pit and boulders, with barely any budget.", limit: 16, budget: { cost: 60, mass: 24 }, gen: { rocks: [2, 3], pits: [1, 1] } }),
];

/**
 * Course 3, Reading the Machine. Each challenge hands you a robot "written by an assistant" with a flaw in it. It looks plausible and
 * fails. The job is to find out why, from the run and from reading it, and fix it (yourself or with your assistant). The flawed robots are
 * the puzzles; the fixes live only in tests/fixtures.
 */
const STEER = (gain: string) => `let turn = clamp(sense.goal_bearing * ${gain}, -1, 1);\ndrive(clamp(1 + turn * 0.5, -1, 1), clamp(1 - turn * 0.5, -1, 1));`;
const LIGHT: Blueprint = { ...DEFAULT_BLUEPRINT, chassis: "light", sensors: ["beacon"], extras: [], program: STEER("1.5") };
const bad = (note: string, o: Partial<Blueprint>) => ({ note, blueprint: { ...LIGHT, ...o } });

export const COURSE3_GUIDED: Challenge[] = [
  make({ id: "c3-plausible-nonsense", name: "Plausible Nonsense", tagline: "It sounds right. Is it?", story: "Your assistant says its robot steers toward the beacon. It reads fluently and has a neat explanation. Test it.", limit: 25, budget: { cost: 70, mass: 30 }, gen: { rocks: [1, 2] },
    given: bad("The assistant's reply says: 'This robot steers toward the beacon using its bearing.'", { program: STEER("-1.5") }) }),
  make({ id: "c3-trust-the-replay", name: "Trust the Replay", tagline: "The run is the judge.", story: "The robot is described as 'a careful, smooth steerer'. Watch the replay, then decide whether the description is true.", limit: 25, budget: { cost: 70, mass: 30 },
    given: bad("The assistant's reply says: 'A smooth, careful steerer.'", { program: STEER("0.01") }) }),
  make({ id: "c3-phantom-sensor", name: "Phantom Sensor", tagline: "A part that is not there.", story: "The program reads a sensor the robot was never given. The game will tell you, if you let it.", limit: 25, budget: { cost: 75, mass: 30 }, gen: { rocks: [1, 2] },
    given: bad("The program uses the front rangefinder to avoid boulders.", { program: `let turn = clamp(sense.goal_bearing * 1.5, -1, 1);\nif (sense.front < 4) { turn = 1; }\ndrive(clamp(1 + turn * 0.5, -1, 1), clamp(1 - turn * 0.5, -1, 1));` }) }),
  make({ id: "c3-count-the-cost", name: "Count the Cost", tagline: "Add it up yourself.", story: "The assistant says this robot is 'comfortably within budget'. Add up the part costs and masses before you believe it.", limit: 25, budget: { cost: 60, mass: 26 }, gen: { rocks: [2, 3] },
    given: bad("The assistant's reply says: 'Total cost 55, total mass 24.'", { chassis: "armored", motor: "large", battery: "large" }) }),
  make({ id: "c3-show-your-work", name: "Show Your Work", tagline: "Ask how it knows.", story: "The robot is meant to be 'careful and efficient'. Ask your assistant to explain every number in the program, then test it.", limit: 25, budget: { cost: 70, mass: 30 },
    given: bad("The assistant's reply says: 'Drives gently to save battery.'", { program: `let turn = clamp(sense.goal_bearing * 1.5, -1, 1);\ndrive(clamp(0.2 + turn * 0.5, -1, 1), clamp(0.2 - turn * 0.5, -1, 1));` }) }),
  make({ id: "c3-second-look", name: "Second Look", tagline: "Make it find its own bug.", story: "Ask your assistant to review its own program. Does it find the problem? Does it find a problem that is not there?", limit: 25, budget: { cost: 75, mass: 30 }, gen: { rocks: [3, 4] },
    given: bad("The program steers to the goal and turns away from boulders.", { sensors: ["ranger_front", "beacon"], program: `let turn = clamp(sense.goal_bearing * 1.5, -1, 1);\nif (sense.front < 4) { turn = 1; }\nmem.n = mem.n + 1;\nif (mem.n > 10) { turn = 0; }\ndrive(clamp(1 + turn * 0.5, -1, 1), clamp(1 - turn * 0.5, -1, 1));` }) }),
  make({ id: "c3-line-by-line", name: "Line by Line", tagline: "Read it yourself.", story: "One condition in this program is the wrong way round. Read it slowly, one line at a time.", limit: 25, budget: { cost: 75, mass: 30 }, gen: { rocks: [1, 2] },
    given: bad("The program avoids obstacles ahead.", { sensors: ["ranger_front", "beacon"], program: `let turn = clamp(sense.goal_bearing * 1.5, -1, 1);\nif (sense.front > 4) { turn = 1; }\ndrive(clamp(1 + turn * 0.5, -1, 1), clamp(1 - turn * 0.5, -1, 1));` }) }),
  make({ id: "c3-two-answers", name: "Two Answers", tagline: "Same question, a different answer.", story: "Ask your assistant the same question twice and compare. Here is one of its answers. Is it any good?", limit: 25, budget: { cost: 70, mass: 30 }, gen: { rocks: [1, 2] },
    given: bad("The program points the robot at the goal using the distance reading.", { program: `let turn = clamp(sense.goal_dist * 0.1, -1, 1);\ndrive(clamp(1 + turn * 0.5, -1, 1), clamp(1 - turn * 0.5, -1, 1));` }) }),
  make({ id: "c3-pre-flight", name: "Pre-Flight", tagline: "Check before you launch.", story: "Two things are wrong with this robot. A short checklist would catch both before launch.", limit: 25, budget: { cost: 65, mass: 26 }, gen: { pits: [1, 1] },
    given: bad("The assistant's reply says: 'Ready to launch.'", { chassis: "heavy", program: `let turn = clamp(sense.goal_bearing * 1.5, -1, 1);\nif (sense.ahead == PIT) { turn = 1; }\ndrive(clamp(1 + turn * 0.5, -1, 1), clamp(1 - turn * 0.5, -1, 1));` }) }),
];

export const COURSE3_PRACTICE: Challenge[] = [
  make({ id: "c3p-wrong-turn", name: "Wrong Turn", tagline: "Drones about.", story: "A flawed robot, a patrol drone and boulders.", limit: 25, budget: { cost: 70, mass: 30 }, gen: { drones: [1, 1], rocks: [1, 2] },
    given: bad("Steers toward the beacon.", { program: STEER("-1.2") }) }),
  make({ id: "c3p-quiet-bug", name: "Quiet Bug", tagline: "It never recovers.", story: "A robot that commits to a dodge and never lets go.", limit: 25, budget: { cost: 75, mass: 30 }, gen: { rocks: [6, 7] },
    given: bad("Dodges boulders and then returns to the goal.", { sensors: ["ranger_front", "beacon"], program: `let turn = clamp(sense.goal_bearing * 1.5, -1, 1);\nif (sense.front < 4) { mem.hold = 1; }\nif (mem.hold == 1) { turn = 1; }\ndrive(clamp(1 + turn * 0.5, -1, 1), clamp(1 - turn * 0.5, -1, 1));` }) }),
  make({ id: "c3p-off-by-ten", name: "Off by Ten", tagline: "A number that is too big.", story: "A threshold written in the wrong units.", limit: 25, budget: { cost: 75, mass: 30 }, gen: { rocks: [2, 3] },
    given: bad("Avoids anything closer than four units.", { sensors: ["ranger_front", "beacon"], program: `let turn = clamp(sense.goal_bearing * 1.5, -1, 1);\nif (sense.front < 40) { turn = 1; }\ndrive(clamp(1 + turn * 0.5, -1, 1), clamp(1 - turn * 0.5, -1, 1));` }) }),
  make({ id: "c3p-sensor-mix-up", name: "Sensor Mix-up", tagline: "Right idea, wrong part.", story: "The program needs a sensor the robot does not carry.", limit: 25, budget: { cost: 75, mass: 30 }, gen: { floods: [1, 1] },
    given: bad("Steers to the beacon, slowing in water.", { sensors: [], program: `let turn = clamp(sense.goal_bearing * 1.5, -1, 1);\nlet s = 1;\nif (sense.under == WATER) { s = 0.6; }\ndrive(clamp(s + turn * 0.5, -1, 1), clamp(s - turn * 0.5, -1, 1));` }) }),
  make({ id: "c3p-sure-but-wrong", name: "Sure but Wrong", tagline: "Confident, and slow.", story: "A robot that crawls.", limit: 22, budget: { cost: 70, mass: 30 }, gen: { rocks: [1, 2] },
    given: bad("Moves at a safe speed.", { program: `let turn = clamp(sense.goal_bearing * 1.5, -1, 1);\ndrive(clamp(0.3 + turn * 0.5, -1, 1), clamp(0.3 - turn * 0.5, -1, 1));` }) }),
  make({ id: "c3p-dead-code", name: "Dead Code", tagline: "A line that undoes the rest.", story: "The last line of a program decides what the robot does.", limit: 25, budget: { cost: 70, mass: 30 }, gen: { floods: [1, 1] },
    given: bad("Steers toward the beacon.", { program: `let turn = clamp(sense.goal_bearing * 1.5, -1, 1);\ndrive(clamp(1 + turn * 0.5, -1, 1), clamp(1 - turn * 0.5, -1, 1));\ndrive(1, 1);` }) }),
  make({ id: "c3p-budget-lie", name: "Budget Lie", tagline: "Two over.", story: "The assistant swears it fits. It does not.", limit: 25, budget: { cost: 60, mass: 24 }, gen: { rocks: [1, 2] },
    given: bad("Total cost 58, total mass 23.", { chassis: "standard", sensors: ["beacon"] }) }),
  make({ id: "c3p-silent-failure", name: "Silent Failure", tagline: "It just stops.", story: "A robot that freezes when something is close.", limit: 25, budget: { cost: 75, mass: 30 }, gen: { rocks: [6, 7] },
    given: bad("Stops when something is in the way.", { sensors: ["ranger_front", "beacon"], program: `let turn = clamp(sense.goal_bearing * 1.5, -1, 1);\nif (sense.front < 4) {\n  drive(0, 0);\n} else {\n  drive(clamp(1 + turn * 0.5, -1, 1), clamp(1 - turn * 0.5, -1, 1));\n}` }) }),
  make({ id: "c3p-misread-brief", name: "Misread Brief", tagline: "A cheap, slow build.", story: "The clock is only 11 seconds. Read the briefing again before you read the robot.", limit: 11, budget: { cost: 75, mass: 30 }, gen: { rocks: [1, 2] },
    given: bad("A thrifty robot that fits the budget.", { motor: "small", battery: "small" }) }),
  make({ id: "c3p-second-opinion", name: "Second Opinion", tagline: "Two flaws in one.", story: "A weak steering gain and a part that is not fitted.", limit: 25, budget: { cost: 70, mass: 30 }, gen: { pits: [1, 1] },
    given: bad("Steers to the beacon and avoids pits.", { program: `let turn = clamp(sense.goal_bearing * 0.1, -1, 1);\nif (sense.ahead == PIT) { turn = 1; }\ndrive(clamp(1 + turn * 0.5, -1, 1), clamp(1 - turn * 0.5, -1, 1));` }) }),
];

/**
 * Courses 4 and 5 use the hazards that genuinely separate designs in this simulator (measured, see docs/curriculum-plan.md):
 * crushers and sweepers (armour helps), flood channels without flotation, and several pits (a robot that senses the ground and
 * backs away wins about 85% of pit-heavy maps; one that does not wins about 25 to 50%).
 */
const v = (o: Partial<Blueprint>): Blueprint => ({ ...LIGHT, ...o });
const ver = (note: string, o: Partial<Blueprint>) => ({ note, blueprint: v(o) });

/** Course 4, The Iteration Loop. Each challenge supplies "version 1" that partly works; the target is a result that holds across maps. */
export const COURSE4_GUIDED: Challenge[] = [
  make({ id: "c4-single-variable", name: "Single Variable", tagline: "Change one thing.", story: "Three tide channels. Version 1 loses most runs. Find what is hurting it and change exactly one thing.", limit: 40, budget: { cost: 70, mass: 28 }, gen: { floods: [3, 3] }, target: 8,
    given: ver("Version 1. It wins some runs and loses others.", {}) }),
  make({ id: "c4-change-log", name: "Change Log", tagline: "Write down what you changed.", story: "Two crushers. Keep a short log of each change and its result, and give the log to your assistant.", limit: 40, budget: { cost: 80, mass: 40 }, gen: { crushers: [2, 2] }, target: 8,
    given: ver("Version 1. It is fast and fragile.", {}) }),
  make({ id: "c4-evidence-pack", name: "Evidence Pack", tagline: "Bring the debrief with your question.", story: "Several pits. The debrief says how each run ended. Paste that with your question.", limit: 40, budget: { cost: 65, mass: 26 }, gen: { pits: [2, 3] }, target: 7,
    given: ver("Version 1. It has a ground scanner but does not use it.", { sensors: ["ground", "beacon"] }) }),
  make({ id: "c4-root-cause", name: "Root Cause", tagline: "Ask why, not just how to fix.", story: "Water and a crusher. Ask what is causing the losses before you ask for a change.", limit: 45, budget: { cost: 90, mass: 44 }, gen: { floods: [2, 2], crushers: [1, 1] }, target: 8,
    given: ver("Version 1. It loses to damage.", {}) }),
  make({ id: "c4-going-nowhere", name: "Going Nowhere", tagline: "Tuning does not help.", story: "Four or five pits. Changing numbers in the program will not fix this one. Step back and change what the robot does.", limit: 40, budget: { cost: 65, mass: 26 }, gen: { pits: [4, 5] }, target: 7,
    given: ver("Version 1. You have tried changing the steering gain many times.", { sensors: ["ground", "beacon"] }) }),
  make({ id: "c4-undo", name: "Undo", tagline: "Go back to what worked.", story: "Version 3 is worse than version 2. Work out which change broke it and undo that one.", limit: 40, budget: { cost: 80, mass: 40 }, gen: { sweepers: [2, 2] }, target: 8,
    given: ver("Version 3. Version 2 used to win most runs.", { chassis: "armored", program: STEER("0.05") }) }),
  make({ id: "c4-fresh-start", name: "Fresh Start", tagline: "Restart, do not patch.", story: "A sweeper and two pits. Patching version 1 will not do it. Plan a new design.", limit: 45, budget: { cost: 85, mass: 41 }, gen: { sweepers: [1, 1], pits: [2, 2] }, target: 8,
    given: ver("Version 1. A patchwork of fixes.", {}) }),
  make({ id: "c4-beat-your-best", name: "Beat Your Best", tagline: "Everything at once.", story: "Boulders, pits, a tide and a crusher. Perfect is not the goal. Improve on your own best, and measure it.", limit: 50, budget: { cost: 90, mass: 44 }, gen: { rocks: [3, 4], pits: [2, 3], floods: [1, 1], crushers: [1, 1] }, target: 6,
    given: ver("Version 1. It wins about one run in five.", {}) }),
];

export const COURSE4_PRACTICE: Challenge[] = [
  make({ id: "c4p-slow-drift", name: "Slow Drift", tagline: "Water and a pit.", story: "Two tide channels and a pit.", limit: 45, budget: { cost: 75, mass: 30 }, gen: { floods: [2, 2], pits: [1, 1] }, target: 7, given: ver("Version 1.", {}) }),
  make({ id: "c4p-wobble", name: "Wobble", tagline: "A crusher and boulders.", story: "One crusher among boulders.", limit: 40, budget: { cost: 80, mass: 40 }, gen: { crushers: [1, 1], rocks: [3, 4] }, target: 6, given: ver("Version 1.", {}) }),
  make({ id: "c4p-stuck-robot", name: "Stuck Robot", tagline: "Three pits.", story: "Three pits on the route.", limit: 40, budget: { cost: 65, mass: 26 }, gen: { pits: [3, 3] }, target: 7, given: ver("Version 1.", { sensors: ["ground", "beacon"] }) }),
  make({ id: "c4p-chasing-ghosts", name: "Chasing Ghosts", tagline: "Sweepers and water.", story: "Two sweepers and a tide channel.", limit: 45, budget: { cost: 90, mass: 44 }, gen: { sweepers: [2, 2], floods: [1, 1] }, target: 7, given: ver("Version 1.", {}) }),
  make({ id: "c4p-plateau", name: "Plateau", tagline: "Pits, again.", story: "Three or four pits.", limit: 40, budget: { cost: 65, mass: 26 }, gen: { pits: [3, 4] }, target: 7, given: ver("Version 1.", { sensors: ["ground", "beacon"] }) }),
  make({ id: "c4p-regression", name: "Regression", tagline: "The latest change broke it.", story: "Two crushers. The newest version is worse.", limit: 40, budget: { cost: 85, mass: 43 }, gen: { crushers: [2, 2] }, target: 8, given: ver("Version 4.", { chassis: "armored", extras: ["float"], program: STEER("0.05") }) }),
  make({ id: "c4p-lucky-run", name: "Lucky Run", tagline: "One win means little.", story: "Two pits and a field of boulders. A single win proves nothing: use Stress ×10.", limit: 40, budget: { cost: 70, mass: 28 }, gen: { pits: [2, 2], rocks: [5, 6] }, target: 7, given: ver("Version 1. It won your last run, by luck.", {}) }),
  make({ id: "c4p-half-fixed", name: "Half Fixed", tagline: "Three pits and water.", story: "Pits, a tide channel and boulders.", limit: 45, budget: { cost: 75, mass: 30 }, gen: { pits: [3, 3], floods: [1, 1], rocks: [2, 3] }, target: 7, given: ver("Version 2. Half fixed.", {}) }),
  make({ id: "c4p-patchwork", name: "Patchwork", tagline: "Sweeper and pits.", story: "A sweeper and two pits.", limit: 45, budget: { cost: 90, mass: 42 }, gen: { sweepers: [1, 1], pits: [2, 2] }, target: 8, given: ver("Version 5. Lots of patches.", {}) }),
  make({ id: "c4p-clean-rebuild", name: "Clean Rebuild", tagline: "Start again.", story: "Boulders, pits, a tide and a crusher.", limit: 50, budget: { cost: 90, mass: 44 }, gen: { rocks: [3, 4], pits: [2, 3], floods: [1, 1], crushers: [1, 1] }, target: 6, given: ver("Version 1.", {}) }),
];

/** Course 5, Sensing the World. No supplied robot: you design the sensing. Pits are the hazard that rewards good sensing. */
export const COURSE5_GUIDED: Challenge[] = [
  make({ id: "c5-rangefinder", name: "Rangefinder", tagline: "Look ahead.", story: "Boulders and two pits. Your robot needs to sense, not just steer.", limit: 40, budget: { cost: 70, mass: 28 }, gen: { pits: [2, 2], rocks: [5, 6] } }),
  make({ id: "c5-follow-the-beacon", name: "Follow the Beacon", tagline: "Steer toward a signal, avoid a hole.", story: "The beacon tells you where the goal is. The ground scanner tells you where it is not safe.", limit: 40, budget: { cost: 65, mass: 26 }, gen: { pits: [2, 3] } }),
  make({ id: "c5-memory-lane", name: "Memory Lane", tagline: "Remember what you were doing.", story: "Three pits. One reading is not enough: the robot has to remember that it is backing away.", limit: 40, budget: { cost: 65, mass: 26 }, gen: { pits: [3, 3] } }),
  make({ id: "c5-static", name: "Static", tagline: "Sensors are noisy.", story: "Pits and a tide channel. Readings jitter, so a good rule does not depend on a single perfect value.", limit: 45, budget: { cost: 72, mass: 28 }, gen: { pits: [3, 4], floods: [1, 1] } }),
  make({ id: "c5-two-eyes", name: "Two Eyes", tagline: "Combine sensors.", story: "Many boulders and several pits. Use more than one sensor.", limit: 40, budget: { cost: 75, mass: 30 }, gen: { pits: [3, 4], rocks: [3, 4] } }),
  make({ id: "c5-rule-of-thumb", name: "Rule of Thumb", tagline: "Describe a behaviour, not a program.", story: "Tell your assistant a rule in plain words: 'if the ground ahead is a pit, stop and turn on the spot, then carry on.'", limit: 45, budget: { cost: 72, mass: 28 }, gen: { pits: [3, 3], floods: [1, 1], rocks: [2, 3] } }),
  make({ id: "c5-blind-crossing", name: "Blind Crossing", tagline: "You cannot see the map.", story: "Blind Mode is on: the map stays hidden while the robot runs. Everything depends on what the robot senses.", limit: 40, budget: { cost: 65, mass: 26 }, gen: { pits: [2, 3] }, blind: true }),
  make({ id: "c5-tiny-brain", name: "Tiny Brain", tagline: "A cheap computer.", story: "The budget only allows the basic computer: short programs only. Every statement costs a cycle.", limit: 40, budget: { cost: 62, mass: 25 }, gen: { pits: [2, 2] } }),
  make({ id: "c5-steady-hands", name: "Steady Hands", tagline: "Calm, not twitchy.", story: "Four or five pits and a short clock. Twitchy control wastes time.", limit: 35, budget: { cost: 65, mass: 26 }, gen: { pits: [4, 5] } }),
];

export const COURSE5_PRACTICE: Challenge[] = [
  make({ id: "c5p-fog-bank", name: "Fog Bank", tagline: "Blind, with pits.", story: "Blind Mode and three or four pits.", limit: 40, budget: { cost: 65, mass: 26 }, gen: { pits: [3, 4] }, blind: true }),
  make({ id: "c5p-mirror-maze", name: "Mirror Maze", tagline: "Boulder field and pits.", story: "A crowded field with three pits.", limit: 40, budget: { cost: 70, mass: 28 }, gen: { pits: [3, 3], rocks: [6, 7] } }),
  make({ id: "c5p-loose-wire", name: "Loose Wire", tagline: "Cheapest sensing that works.", story: "A very small budget and two or three pits.", limit: 40, budget: { cost: 60, mass: 24 }, gen: { pits: [2, 3] } }),
  make({ id: "c5p-echo", name: "Echo", tagline: "Pits, water, boulders.", story: "Three pits, a tide channel and boulders.", limit: 45, budget: { cost: 72, mass: 28 }, gen: { pits: [3, 3], floods: [1, 1], rocks: [2, 3] } }),
  make({ id: "c5p-narrow-sight", name: "Narrow Sight", tagline: "Four pits, short clock.", story: "Four pits and a clock that does not wait.", limit: 30, budget: { cost: 65, mass: 26 }, gen: { pits: [4, 4] } }),
  make({ id: "c5p-slow-reflex", name: "Slow Reflex", tagline: "Blind, with water.", story: "Blind Mode, pits and a tide channel.", limit: 45, budget: { cost: 72, mass: 28 }, gen: { pits: [3, 4], floods: [1, 1] }, blind: true }),
  make({ id: "c5p-lost-and-found", name: "Lost and Found", tagline: "Blind, boulders.", story: "Blind Mode with boulders and two pits.", limit: 40, budget: { cost: 70, mass: 28 }, gen: { pits: [2, 2], rocks: [5, 6] }, blind: true }),
  make({ id: "c5p-wrong-sensor", name: "Wrong Sensor", tagline: "Pits and a drone.", story: "Three pits and a patrol drone.", limit: 40, budget: { cost: 70, mass: 28 }, gen: { pits: [3, 3], drones: [1, 1] } }),
  make({ id: "c5p-dark-hall", name: "Dark Hall", tagline: "Shutter and pits.", story: "A sliding shutter and two or three pits.", limit: 45, budget: { cost: 70, mass: 28 }, gen: { pits: [2, 3], shutters: [1, 1] } }),
  make({ id: "c5p-pit-choir", name: "Pit Choir", tagline: "Five pits.", story: "Four or five pits, tight budget.", limit: 40, budget: { cost: 65, mass: 26 }, gen: { pits: [4, 5] } }),
];

/**
 * Course 6, Budgets and Trade-offs. The budgets are set so that "buy everything" does not fit, and the clocks so that "the safest build"
 * is too slow. Measured on this simulator: armour lowers losses to crushers and sweepers but slows the robot; a bigger battery is a pure
 * penalty (it adds mass, and no run here comes near draining a small one); a bigger motor buys speed for cost and mass; flotation and a
 * ground scanner are cheap and decisive where their hazard exists. Several different designs win each challenge.
 */
export const COURSE6_GUIDED: Challenge[] = [
  make({ id: "c6-heavy-or-light", name: "Heavy or Light", tagline: "Tough costs speed.", story: "Two crushers and a clock. A tough hull survives but is slow; a light one is quick but fragile. Find a build that does both.", limit: 18, budget: { cost: 85, mass: 38 }, gen: { crushers: [2, 2] } }),
  make({ id: "c6-last-drop", name: "Last Drop", tagline: "The biggest battery is not free.", story: "More energy sounds safe, but every kilogram slows you down. Decide how much you really need.", limit: 22, budget: { cost: 80, mass: 36 }, gen: { crushers: [2, 2] } }),
  make({ id: "c6-right-tool", name: "Right Tool", tagline: "Match the part to the job.", story: "Three tide channels and a short clock. One cheap part solves the water; a motor solves the clock.", limit: 12, budget: { cost: 62, mass: 26 }, gen: { floods: [3, 3] } }),
  make({ id: "c6-penny-pincher", name: "Penny Pincher", tagline: "The cheapest that still wins.", story: "Open ground and a very small budget. Every part must justify itself.", limit: 9, budget: { cost: 55, mass: 23 } }),
  make({ id: "c6-weak-link", name: "Weak Link", tagline: "Spend where it matters.", story: "A crusher and two pits. You cannot afford to be strong everywhere. Find the weak link and fix that.", limit: 25, budget: { cost: 85, mass: 40 }, gen: { crushers: [1, 1], pits: [2, 2] } }),
  make({ id: "c6-pros-and-cons", name: "Pros and Cons", tagline: "Ask for options and compare them.", story: "Two sweepers. Ask your assistant for two or three designs, and weigh what each gives up.", limit: 18, budget: { cost: 80, mass: 36 }, gen: { sweepers: [2, 2] } }),
  make({ id: "c6-decision-record", name: "Decision Record", tagline: "Write down why.", story: "A crusher, a tide channel and a pit. Whichever design you choose, write three lines on why, and what you gave up.", limit: 24, budget: { cost: 85, mass: 38 }, gen: { crushers: [1, 1], floods: [1, 1], pits: [1, 1] } }),
  make({ id: "c6-fast-and-cheap", name: "Fast and Cheap", tagline: "Optimise one number.", story: "Open ground, eight seconds, and a small budget. Speed is what you are buying.", limit: 8, budget: { cost: 60, mass: 24 } }),
];

export const COURSE6_PRACTICE: Challenge[] = [
  make({ id: "c6p-shoestring", name: "Shoestring", tagline: "Two tide channels, almost no money.", story: "A tiny budget.", limit: 12, budget: { cost: 50, mass: 20 }, gen: { floods: [2, 2] } }),
  make({ id: "c6p-overbuilt", name: "Overbuilt", tagline: "One crusher.", story: "A single crusher and a short clock. Do you need armour at all?", limit: 14, budget: { cost: 75, mass: 32 }, gen: { crushers: [1, 1] } }),
  make({ id: "c6p-fuel-gauge", name: "Fuel Gauge", tagline: "A sweeper and two pits.", story: "Sense the ground and stay quick.", limit: 16, budget: { cost: 70, mass: 28 }, gen: { sweepers: [1, 1], pits: [2, 2] } }),
  make({ id: "c6p-heavy-haul", name: "Heavy Haul", tagline: "Many pits.", story: "Four or five pits on a small budget.", limit: 16, budget: { cost: 62, mass: 24 }, gen: { pits: [4, 5] } }),
  make({ id: "c6p-balanced-act", name: "Balanced Act", tagline: "Everything, and not enough budget.", story: "Boulders, pits, water and a crusher. Perfect is not available.", limit: 30, budget: { cost: 95, mass: 44 }, gen: { rocks: [3, 4], pits: [2, 3], floods: [1, 1], crushers: [1, 1] } }),
  make({ id: "c6p-cheap-seats", name: "Cheap Seats", tagline: "Pits on a shoestring.", story: "Two or three pits, very little money.", limit: 14, budget: { cost: 60, mass: 24 }, gen: { pits: [2, 3] } }),
  make({ id: "c6p-overkill", name: "Overkill", tagline: "Sweepers and water.", story: "Two sweepers and a tide channel.", limit: 20, budget: { cost: 85, mass: 38 }, gen: { sweepers: [2, 2], floods: [1, 1] } }),
  make({ id: "c6p-two-budgets", name: "Two Budgets", tagline: "Water and a crusher.", story: "Cost and mass are both tight.", limit: 20, budget: { cost: 85, mass: 38 }, gen: { floods: [2, 2], crushers: [1, 1] } }),
  make({ id: "c6p-quick-win", name: "Quick Win", tagline: "Crushers, fast.", story: "Two crushers and a very short clock.", limit: 14, budget: { cost: 90, mass: 40 }, gen: { crushers: [2, 2] } }),
  make({ id: "c6p-value-run", name: "Value Run", tagline: "Crusher and pits.", story: "A crusher and two pits, a little tighter than Weak Link.", limit: 22, budget: { cost: 80, mass: 36 }, gen: { crushers: [1, 1], pits: [2, 2] } }),
];

/**
 * Course 7, Designs That Survive. Long clocks and demanding targets (8 of 10 on Stress ×10). Each challenge supplies a design that looks
 * fine on one run and fails the rest; only a design that holds up across layouts meets the target. The Field Certificate and Transfer
 * Certificate in the Trials scene are the course's formal tests.
 */
export const COURSE7_GUIDED: Challenge[] = [
  make({ id: "c7-field-test", name: "Field Test", tagline: "One win means little.", story: "Two pits. Version 1 may win your next run. Check it on ten maps before you believe it.", limit: 40, budget: { cost: 65, mass: 26 }, gen: { pits: [2, 2] }, target: 8, given: ver("Version 1. It won your last run.", {}) }),
  make({ id: "c7-five-maps", name: "Five Maps", tagline: "Test across layouts.", story: "Two sweepers. Version 1 wins plenty of single runs. Do not trust it until Stress ×10 agrees.", limit: 40, budget: { cost: 80, mass: 36 }, gen: { sweepers: [2, 2] }, target: 8, given: ver("Version 1. It won three runs in a row.", {}) }),
  make({ id: "c7-failure-list", name: "Failure List", tagline: "List how it can fail.", story: "A crusher. Run Stress ×10, read the causes, and list every way the robot can lose before you change anything.", limit: 40, budget: { cost: 70, mass: 32 }, gen: { crushers: [1, 1] }, target: 8, given: ver("Version 1.", {}) }),
  make({ id: "c7-safe-margin", name: "Safe Margin", tagline: "Leave room for error.", story: "Several pits. A design that works on a perfect run falls over when the readings are a little off.", limit: 40, budget: { cost: 65, mass: 26 }, gen: { pits: [2, 3] }, target: 8, given: ver("Version 1.", {}) }),
  make({ id: "c7-hazard-mix", name: "Hazard Mix", tagline: "Several kinds of trouble.", story: "A crusher, a tide channel and a pit. Each kind needs its own answer.", limit: 40, budget: { cost: 90, mass: 40 }, gen: { crushers: [1, 1], floods: [1, 1], pits: [1, 1] }, target: 8, given: ver("Version 1.", {}) }),
  make({ id: "c7-worst-start", name: "Worst Start", tagline: "Plan for the bad layout.", story: "Two crushers. Some layouts are far worse than others. Your design has to survive the worst.", limit: 40, budget: { cost: 80, mass: 36 }, gen: { crushers: [2, 2] }, target: 8, given: ver("Version 1.", {}) }),
  make({ id: "c7-harden-it", name: "Harden It", tagline: "Fix the cause, not the symptom.", story: "Two sweepers and water. Retuning numbers will not fix this. Find what the robot cannot survive and harden that.", limit: 40, budget: { cost: 85, mass: 38 }, gen: { sweepers: [2, 2], floods: [1, 1] }, target: 8, given: ver("Version 1.", {}) }),
  make({ id: "c7-test-plan", name: "Test Plan", tagline: "Write the plan first.", story: "Water and a crusher. Before you change the robot, write down what you will test and what result you expect.", limit: 40, budget: { cost: 85, mass: 38 }, gen: { floods: [2, 2], crushers: [1, 1] }, target: 8, given: ver("Version 1.", {}) }),
];

export const COURSE7_PRACTICE: Challenge[] = [
  make({ id: "c7p-odd-seeds", name: "Odd Seeds", tagline: "Pits.", story: "Two or three pits.", limit: 40, budget: { cost: 65, mass: 26 }, gen: { pits: [2, 3] }, target: 8, given: ver("Version 1.", {}) }),
  make({ id: "c7p-bad-luck", name: "Bad Luck", tagline: "Two sweepers.", story: "Two sweepers. Some maps are brutal.", limit: 40, budget: { cost: 80, mass: 36 }, gen: { sweepers: [2, 2] }, target: 8, given: ver("Version 1.", {}) }),
  make({ id: "c7p-moving-floor", name: "Moving Floor", tagline: "Sweeper and pits.", story: "A sweeper and two pits.", limit: 40, budget: { cost: 70, mass: 28 }, gen: { sweepers: [1, 1], pits: [2, 2] }, target: 8, given: ver("Version 1.", {}) }),
  make({ id: "c7p-double-trouble", name: "Double Trouble", tagline: "Crusher and pits.", story: "A crusher and two pits.", limit: 40, budget: { cost: 85, mass: 40 }, gen: { crushers: [1, 1], pits: [2, 2] }, target: 8, given: ver("Version 1.", {}) }),
  make({ id: "c7p-crush-zone", name: "Crush Zone", tagline: "Two crushers.", story: "Two crushers.", limit: 40, budget: { cost: 80, mass: 36 }, gen: { crushers: [2, 2] }, target: 8, given: ver("Version 1.", {}) }),
  make({ id: "c7p-sudden-tide", name: "Sudden Tide", tagline: "Three tide channels.", story: "Three tide channels and a small budget.", limit: 40, budget: { cost: 62, mass: 24 }, gen: { floods: [3, 3] }, target: 8, given: ver("Version 1.", {}) }),
  make({ id: "c7p-tight-squeeze", name: "Tight Squeeze", tagline: "A crusher, tight budget.", story: "One crusher.", limit: 40, budget: { cost: 66, mass: 30 }, gen: { crushers: [1, 1] }, target: 8, given: ver("Version 1.", {}) }),
  make({ id: "c7p-long-haul", name: "Long Haul", tagline: "Many pits.", story: "Four or five pits.", limit: 40, budget: { cost: 65, mass: 26 }, gen: { pits: [4, 5] }, target: 8, given: ver("Version 1.", {}) }),
  make({ id: "c7p-relentless", name: "Relentless", tagline: "Sweepers and water.", story: "Two sweepers and a tide channel.", limit: 40, budget: { cost: 85, mass: 38 }, gen: { sweepers: [2, 2], floods: [1, 1] }, target: 8, given: ver("Version 1.", {}) }),
  make({ id: "c7p-survivor", name: "Survivor", tagline: "Crusher, water, pit.", story: "A crusher, a tide channel and a pit.", limit: 40, budget: { cost: 90, mass: 40 }, gen: { crushers: [1, 1], floods: [1, 1], pits: [1, 1] }, target: 8, given: ver("Version 1.", {}) }),
];

/**
 * Course 8, Teams of Machines. Scout missions require a scout bay (the mission will not start without one). The main robot carries no goal
 * beacon in the reference designs: the scout knows where the goal is and reports its position, and the main robot follows it, sensing only
 * the ground for itself. Gate, checkpoint and cargo missions use the machines already in the game. Lift Lobby, Cargo Run and Scout Ahead
 * are the existing missions.
 */
const MAIN_FOLLOW = (ch: [number, number], fallbackSpeed: string) => `deploy();
let turn = 0;
let speed = ${fallbackSpeed};
if (recv(${ch[0]}) > 0) {
  let want = wrap(atan2(recv(${ch[1]}) - sense.pos_y, recv(${ch[0]}) - sense.pos_x) - sense.heading);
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
const SCOUT_LEAD = (sign: string, wait: boolean) => `send(0, sense.x);
send(1, sense.y);
let b = sense.goal_bearing;
let go = 1;
${wait ? "if (sense.home_dist > 12) { go = 0; }\n" : ""}drive(go * clamp(0.9 ${sign} b, -1, 1), go * clamp(0.9 ${sign === "+" ? "-" : "+"} b, -1, 1));`;
const SCOUT_SILENT = `if (sense.t < 4) {\n  send(0, sense.x);\n  send(1, sense.y);\n}\nlet b = sense.goal_bearing;\ndrive(clamp(0.9 + b, -1, 1), clamp(0.9 - b, -1, 1));`;
const team = (o: Partial<Blueprint>): Blueprint => ({ ...DEFAULT_BLUEPRINT, chassis: "light", cpu: "fast", sensors: ["ground", "gps", "gyro"], extras: ["scout_bay"], program: MAIN_FOLLOW([0, 1], "0.4"), scoutProgram: SCOUT_LEAD("+", true), ...o });
const crew = (note: string, o: Partial<Blueprint>) => ({ note, blueprint: team(o) });
const SCOUT = ["scout_bay"];

export const COURSE8_GUIDED: Challenge[] = [
  make({ id: "c8-eyes-up", name: "Eyes Up", tagline: "Let the scout do the looking.", story: "Pits ahead. Your robot carries no goal beacon: only the scout knows where the goal is. Teach it to say so.", limit: 60, budget: { cost: 105, mass: 34 }, gen: { pits: [2, 3] }, requires: SCOUT }),
  make({ id: "c8-signal-check", name: "Signal Check", tagline: "Agree on the channels.", story: "The scout and the robot must use the same channels for the same thing. Here they do not.", limit: 60, budget: { cost: 105, mass: 34 }, gen: { pits: [2, 3] }, target: 7, requires: SCOUT,
    given: crew("The robot listens on channels 2 and 3. The scout sends on 0 and 1.", { program: MAIN_FOLLOW([2, 3], "0.4") }) }),
  make({ id: "c8-chain-of-command", name: "Chain of Command", tagline: "Who decides what.", story: "A door that only opens from a floor button. The robot has to find the button, press it, then go through. Decide who does which job.", limit: 80, budget: { cost: 95, mass: 32 }, gen: { gate: true, rocks: [2, 3], pits: [1, 1] } }),
  make({ id: "c8-radio-silence", name: "Radio Silence", tagline: "Design for silence.", story: "The scout stops reporting after a few seconds: a flat battery, or a dead link. A robot that waits for news waits forever. Give it something of its own to fall back on.", limit: 60, budget: { cost: 115, mass: 36 }, gen: { pits: [3, 3] }, target: 7, requires: SCOUT,
    given: crew("The robot only moves when it hears the scout. The scout goes quiet after a few seconds.", { program: MAIN_FOLLOW([0, 1], "0"), scoutProgram: SCOUT_SILENT }) }),
  make({ id: "c8-stage-by-stage", name: "Stage by Stage", tagline: "Three stops in order.", story: "Three checkpoints, a pit or two and a patrol drone. The beacon always points at the next stage.", limit: 100, budget: { cost: 85, mass: 30 }, gen: { checkpoints: 3, pits: [1, 2], drones: [1, 1], rocks: [2, 3] } }),
  make({ id: "c8-whose-fault", name: "Whose Fault", tagline: "Which machine failed?", story: "The robot follows the scout faithfully, and the pair still fails. Look at what each one does separately.", limit: 60, budget: { cost: 105, mass: 34 }, gen: { pits: [2, 3] }, target: 7, requires: SCOUT,
    given: crew("The robot is doing what it was told.", { scoutProgram: SCOUT_LEAD("-", true) }) }),
  make({ id: "c8-staged-mission", name: "Staged Mission", tagline: "Plan the whole mission first.", story: "Three stages with a scout leading the way. Write the plan, who does what at each stage, before you write any code.", limit: 100, budget: { cost: 105, mass: 34 }, gen: { checkpoints: 3, pits: [1, 1] }, requires: SCOUT }),
];

export const COURSE8_PRACTICE: Challenge[] = [
  make({ id: "c8p-relay", name: "Relay", tagline: "Scout and three pits.", story: "Three pits, a scout.", limit: 60, budget: { cost: 105, mass: 34 }, gen: { pits: [3, 3] }, requires: SCOUT }),
  make({ id: "c8p-decoy", name: "Decoy", tagline: "Door, boulders, a pit.", story: "A door and a crowd of boulders.", limit: 80, budget: { cost: 95, mass: 32 }, gen: { gate: true, rocks: [3, 4], pits: [1, 1] } }),
  make({ id: "c8p-two-gates", name: "Two Gates", tagline: "Door and water.", story: "A door and a tide channel.", limit: 80, budget: { cost: 95, mass: 32 }, gen: { gate: true, floods: [1, 1] } }),
  make({ id: "c8p-slow-scout", name: "Slow Scout", tagline: "Boulders and pits.", story: "A scout, a field of boulders and two pits.", limit: 60, budget: { cost: 105, mass: 34 }, gen: { rocks: [3, 4], pits: [2, 2] }, requires: SCOUT }),
  make({ id: "c8p-overlap", name: "Overlap", tagline: "Stages, pits, water.", story: "Three checkpoints, two pits and a tide channel.", limit: 100, budget: { cost: 90, mass: 32 }, gen: { checkpoints: 3, pits: [2, 2], floods: [1, 1] } }),
  make({ id: "c8p-hand-off", name: "Hand-off", tagline: "Channels, again.", story: "A different pair of channels, the same trouble.", limit: 60, budget: { cost: 105, mass: 34 }, gen: { pits: [2, 3] }, target: 7, requires: SCOUT,
    given: crew("The robot reads x on channel 1 and y on channel 0.", { program: MAIN_FOLLOW([1, 0], "0.4") }) }),
  make({ id: "c8p-blind-partner", name: "Blind Partner", tagline: "Blind Mode, with a scout.", story: "Blind Mode is on. You cannot see the scout either.", limit: 60, budget: { cost: 105, mass: 34 }, gen: { pits: [2, 3] }, blind: true, requires: SCOUT }),
  make({ id: "c8p-dead-radio", name: "Dead Radio", tagline: "Four pits, silent scout.", story: "Four pits and a radio that goes quiet.", limit: 60, budget: { cost: 115, mass: 36 }, gen: { pits: [4, 4] }, target: 7, requires: SCOUT,
    given: crew("It stops when the radio does.", { program: MAIN_FOLLOW([0, 1], "0"), scoutProgram: SCOUT_SILENT }) }),
  make({ id: "c8p-heavy-lift", name: "Heavy Lift", tagline: "Carry the crate.", story: "A crate to carry to the goal, with a pit in the way.", limit: 90, budget: { cost: 110, mass: 38 }, gen: { cargo: true, pits: [1, 1] } }),
  make({ id: "c8p-convoy", name: "Convoy", tagline: "Stages and a scout.", story: "Three stages, a drone and boulders, led by a scout.", limit: 100, budget: { cost: 105, mass: 34 }, gen: { checkpoints: 3, drones: [1, 1], rocks: [2, 3] }, requires: SCOUT }),
];

/** Course 9, From Code to Hardware. Same design-space scenarios as Course 7 with new stories: each supplies a Version 1 that fails across maps. Nothing here touches a real board. */
export const COURSE9_GUIDED: Challenge[] = [
  make({ id: "c9-reality-gap", name: "Reality Gap", tagline: "A simulator is not a floor.", story: "Two or three pits. Version 1 wins in the simulator and is the sort of design that breaks the moment the world is a little different. Test it before you believe it.", limit: 40, budget: { cost: 65, mass: 26 }, gen: { pits: [2, 2] }, target: 8, given: ver("Version 1. It won once.", {}) }),
  make({ id: "c9-setup-and-loop", name: "Setup and Loop", tagline: "Read it like an Arduino sketch.", story: "Two sweepers. Read how Version 1 starts up and what it repeats every tick, then decide what is missing.", limit: 40, budget: { cost: 80, mass: 36 }, gen: { sweepers: [2, 2] }, target: 8, given: ver("Version 1.", {}) }),
  make({ id: "c9-pin-it-down", name: "Pin It Down", tagline: "Every part needs a name and a place.", story: "A crusher. A design is only as good as the parts it names. List every part Version 1 has, and what it is for.", limit: 40, budget: { cost: 70, mass: 32 }, gen: { crushers: [1, 1] }, target: 8, given: ver("Version 1.", {}) }),
  make({ id: "c9-scale-it", name: "Scale It", tagline: "Sim units are not real units.", story: "Three tide channels on a small budget. Think about what changes when distances, speeds and sizes are real instead of simulated.", limit: 40, budget: { cost: 65, mass: 26 }, gen: { pits: [2, 3] }, target: 8, given: ver("Version 1.", {}) }),
  make({ id: "c9-fail-safe", name: "Fail Safe", tagline: "Plan for it to go wrong.", story: "Two crushers. A machine should stop safely when something breaks. Choose what protects it and what you give up for that.", limit: 40, budget: { cost: 90, mass: 40 }, gen: { crushers: [1, 1], floods: [1, 1], pits: [1, 1] }, target: 8, given: ver("Version 1.", {}) }),
  make({ id: "c9-readiness-check", name: "Readiness Check", tagline: "Is it ready to build?", story: "Water and a crusher. Before anything is built, list what must be true. Version 1 does not meet that list yet.", limit: 40, budget: { cost: 80, mass: 36 }, gen: { crushers: [2, 2] }, target: 8, given: ver("Version 1.", {}) }),
  make({ id: "c9-shopping-list", name: "Shopping List", tagline: "Parts, costs and substitutes.", story: "A sweeper and two pits. Cost and mass are both limited. Find a design that fits the list and still wins.", limit: 40, budget: { cost: 85, mass: 38 }, gen: { sweepers: [2, 2], floods: [1, 1] }, target: 8, given: ver("Version 1.", {}) }),
  make({ id: "c9-code-review", name: "Code Review", tagline: "Read code you did not write.", story: "A crusher and two pits. Version 1 was written by someone else. Read it, find what it cannot handle, and fix only that.", limit: 40, budget: { cost: 85, mass: 38 }, gen: { floods: [2, 2], crushers: [1, 1] }, target: 8, given: ver("Version 1.", {}) }),
  make({ id: "c9-bench-test", name: "Bench Test", tagline: "Test on the bench before the floor.", story: "Two sweepers and water. Test one thing at a time, in order, and write down what each test proves.", limit: 40, budget: { cost: 65, mass: 26 }, gen: { pits: [2, 3] }, target: 8, given: ver("Version 1.", {}) }),
  make({ id: "c9-honest-report", name: "Honest Report", tagline: "Say what was and was not proved.", story: "A crusher, a tide channel and a pit. When you are done, report what was tested here, and what has not been tested at all.", limit: 40, budget: { cost: 80, mass: 36 }, gen: { sweepers: [2, 2] }, target: 8, given: ver("Version 1.", {}) }),
];

export const COURSE9_PRACTICE: Challenge[] = [
  make({ id: "c9p-cycle-crunch", name: "Cycle Crunch", tagline: "Practice.", story: "Version 1 is fine on a long clock and fails on a hard one.", limit: 40, budget: { cost: 70, mass: 28 }, gen: { sweepers: [1, 1], pits: [2, 2] }, target: 8, given: ver("Version 1.", {}) }),
  make({ id: "c9p-wrong-units", name: "Wrong Units", tagline: "Practice.", story: "Pits and a long field.", limit: 40, budget: { cost: 85, mass: 40 }, gen: { crushers: [1, 1], pits: [2, 2] }, target: 8, given: ver("Version 1.", {}) }),
  make({ id: "c9p-runaway", name: "Runaway", tagline: "Practice.", story: "Crushers; the design must hold.", limit: 40, budget: { cost: 80, mass: 36 }, gen: { crushers: [2, 2] }, target: 8, given: ver("Version 1.", {}) }),
  make({ id: "c9p-brownout", name: "Brownout", tagline: "Practice.", story: "Water, three channels.", limit: 40, budget: { cost: 62, mass: 24 }, gen: { floods: [3, 3] }, target: 8, given: ver("Version 1.", {}) }),
  make({ id: "c9p-sensor-swap", name: "Sensor Swap", tagline: "Practice.", story: "Pits, again, different luck.", limit: 40, budget: { cost: 66, mass: 30 }, gen: { crushers: [1, 1] }, target: 8, given: ver("Version 1.", {}) }),
  make({ id: "c9p-loose-pin", name: "Loose Pin", tagline: "Practice.", story: "Sweepers and pits.", limit: 40, budget: { cost: 65, mass: 26 }, gen: { pits: [4, 5] }, target: 8, given: ver("Version 1.", {}) }),
  make({ id: "c9p-watchdog-bite", name: "Watchdog Bite", tagline: "Practice.", story: "A sweeper pair.", limit: 40, budget: { cost: 85, mass: 38 }, gen: { sweepers: [2, 2], floods: [1, 1] }, target: 8, given: ver("Version 1.", {}) }),
  make({ id: "c9p-cheap-board", name: "Cheap Board", tagline: "Practice.", story: "Cost is tight.", limit: 40, budget: { cost: 90, mass: 40 }, gen: { crushers: [1, 1], floods: [1, 1], pits: [1, 1] }, target: 8, given: ver("Version 1.", {}) }),
  make({ id: "c9p-overheat", name: "Overheat", tagline: "Practice.", story: "A crusher and pits.", limit: 40, budget: { cost: 65, mass: 26 }, gen: { pits: [2, 2] }, target: 8, given: ver("Version 1.", {}) }),
  make({ id: "c9p-field-fix", name: "Field Fix", tagline: "Practice.", story: "A crusher, water and a pit.", limit: 40, budget: { cost: 80, mass: 36 }, gen: { sweepers: [2, 2] }, target: 8, given: ver("Version 1.", {}) }),
];

/** Course 10, Thinking Like an Engineer With Your LLM. Same measured scenarios, framed as specification, review and judgement. */
export const COURSE10_GUIDED: Challenge[] = [
  make({ id: "c10-problem-first", name: "Problem First", tagline: "Say what you need before how.", story: "Several pits. Before choosing any parts, write down what the robot has to do and how you will know it did.", limit: 40, budget: { cost: 65, mass: 26 }, gen: { pits: [2, 3] }, target: 8, given: ver("Version 1.", {}) }),
  make({ id: "c10-write-the-spec", name: "Write the Spec", tagline: "Measurable requirements.", story: "Three tide channels, little money. Turn the goal into numbers: how many of ten maps, how much cost, how much mass.", limit: 40, budget: { cost: 90, mass: 40 }, gen: { crushers: [1, 1], floods: [1, 1], pits: [1, 1] }, target: 8, given: ver("Version 1.", {}) }),
  make({ id: "c10-three-designs", name: "Three Designs", tagline: "Compare alternatives.", story: "A crusher. Ask for three different designs, say what each gives up, then pick one.", limit: 40, budget: { cost: 80, mass: 36 }, gen: { crushers: [2, 2] }, target: 8, given: ver("Version 1.", {}) }),
  make({ id: "c10-red-team", name: "Red Team", tagline: "Attack your own plan.", story: "Two crushers. Ask your assistant to find how Version 1 and its own proposal could fail, and decide which attacks are real.", limit: 40, budget: { cost: 85, mass: 38 }, gen: { sweepers: [2, 2], floods: [1, 1] }, target: 8, given: ver("Version 1.", {}) }),
  make({ id: "c10-verify-first", name: "Verify First", tagline: "Test plan before the build.", story: "Water and a crusher. Write what you will test and what you expect before you run anything.", limit: 40, budget: { cost: 85, mass: 38 }, gen: { floods: [2, 2], crushers: [1, 1] }, target: 8, given: ver("Version 1.", {}) }),
  make({ id: "c10-known-unknowns", name: "Known Unknowns", tagline: "What you do not know.", story: "A sweeper and two pits. List what you cannot tell from the briefing, and how you could find out.", limit: 40, budget: { cost: 65, mass: 26 }, gen: { pits: [2, 3] }, target: 8, given: ver("Version 1.", {}) }),
  make({ id: "c10-peer-review", name: "Peer Review", tagline: "Review as a colleague would.", story: "A crusher and two pits. Check Version 1 against the spec line by line.", limit: 40, budget: { cost: 80, mass: 36 }, gen: { sweepers: [2, 2] }, target: 8, given: ver("Version 1.", {}) }),
  make({ id: "c10-design-record", name: "Design Record", tagline: "A short engineering record.", story: "Two sweepers and water. Write down the choice, the reasons, the alternatives and what would make you change it.", limit: 40, budget: { cost: 70, mass: 28 }, gen: { sweepers: [1, 1], pits: [2, 2] }, target: 8, given: ver("Version 1.", {}) }),
  make({ id: "c10-your-call", name: "Your Call", tagline: "You decide, not the assistant.", story: "A crusher, a tide channel and a pit. The assistant can advise. The decision, and the responsibility, are yours.", limit: 40, budget: { cost: 85, mass: 40 }, gen: { crushers: [1, 1], pits: [2, 2] }, target: 8, given: ver("Version 1.", {}) }),
  make({ id: "c10-capstone-mission", name: "Capstone Mission", tagline: "Spec, design, test, report.", story: "Pits, again, with a bigger field. Do the whole job: spec, design, test and report.", limit: 40, budget: { cost: 80, mass: 36 }, gen: { crushers: [2, 2] }, target: 8, given: ver("Version 1.", {}) }),
];

export const COURSE10_PRACTICE: Challenge[] = [
  make({ id: "c10p-impossible-brief", name: "Impossible Brief", tagline: "Practice.", story: "Several pits.", limit: 40, budget: { cost: 80, mass: 36 }, gen: { sweepers: [2, 2] }, target: 8, given: ver("Version 1.", {}) }),
  make({ id: "c10p-conflicting-goals", name: "Conflicting Goals", tagline: "Practice.", story: "Water on a small budget.", limit: 40, budget: { cost: 70, mass: 32 }, gen: { crushers: [1, 1] }, target: 8, given: ver("Version 1.", {}) }),
  make({ id: "c10p-moving-target", name: "Moving Target", tagline: "Practice.", story: "Two sweepers.", limit: 40, budget: { cost: 65, mass: 26 }, gen: { pits: [2, 3] }, target: 8, given: ver("Version 1.", {}) }),
  make({ id: "c10p-incomplete-data", name: "Incomplete Data", tagline: "Practice.", story: "A crusher and pits.", limit: 40, budget: { cost: 90, mass: 40 }, gen: { crushers: [1, 1], floods: [1, 1], pits: [1, 1] }, target: 8, given: ver("Version 1.", {}) }),
  make({ id: "c10p-sabotage", name: "Sabotage", tagline: "Practice.", story: "Two crushers.", limit: 40, budget: { cost: 80, mass: 36 }, gen: { crushers: [2, 2] }, target: 8, given: ver("Version 1.", {}) }),
  make({ id: "c10p-budget-cut", name: "Budget Cut", tagline: "Practice.", story: "Sweepers and water.", limit: 40, budget: { cost: 85, mass: 38 }, gen: { sweepers: [2, 2], floods: [1, 1] }, target: 8, given: ver("Version 1.", {}) }),
  make({ id: "c10p-zero-info", name: "Zero Info", tagline: "Practice.", story: "A crusher, water, a pit.", limit: 40, budget: { cost: 85, mass: 38 }, gen: { floods: [2, 2], crushers: [1, 1] }, target: 8, given: ver("Version 1.", {}) }),
  make({ id: "c10p-audit", name: "Audit", tagline: "Practice.", story: "Many pits.", limit: 40, budget: { cost: 65, mass: 26 }, gen: { pits: [2, 3] }, target: 8, given: ver("Version 1.", {}) }),
  make({ id: "c10p-hand-over", name: "Hand-over", tagline: "Practice.", story: "Water and a crusher.", limit: 40, budget: { cost: 80, mass: 36 }, gen: { sweepers: [2, 2] }, target: 8, given: ver("Version 1.", {}) }),
  make({ id: "c10p-final-exam", name: "Final Exam", tagline: "Practice.", story: "Everything at once.", limit: 40, budget: { cost: 70, mass: 28 }, gen: { sweepers: [1, 1], pits: [2, 2] }, target: 8, given: ver("Version 1.", {}) }),
];

export const LADDER: Challenge[] = [...COURSE1_GUIDED, ...COURSE1_PRACTICE, ...COURSE2_GUIDED, ...COURSE2_PRACTICE, ...COURSE3_GUIDED, ...COURSE3_PRACTICE, ...COURSE4_GUIDED, ...COURSE4_PRACTICE, ...COURSE5_GUIDED, ...COURSE5_PRACTICE, ...COURSE6_GUIDED, ...COURSE6_PRACTICE, ...COURSE7_GUIDED, ...COURSE7_PRACTICE, ...COURSE8_GUIDED, ...COURSE8_PRACTICE, ...COURSE9_GUIDED, ...COURSE9_PRACTICE, ...COURSE10_GUIDED, ...COURSE10_PRACTICE];
