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
}
const make = (d: Def): Challenge => {
  const gen: GenConfig = { ...base, ...d.gen };
  return { id: d.id, name: d.name, tagline: d.tagline, story: d.story, limit: d.limit, budget: d.budget, gen, intel: intelFor(gen), ...(d.given ? { given: d.given } : {}) };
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

export const LADDER: Challenge[] = [...COURSE1_GUIDED, ...COURSE1_PRACTICE, ...COURSE2_GUIDED, ...COURSE2_PRACTICE, ...COURSE3_GUIDED, ...COURSE3_PRACTICE];
