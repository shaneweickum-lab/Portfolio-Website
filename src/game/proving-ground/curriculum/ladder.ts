/**
 * Curriculum challenges (Course 1 so far). They use the same simulator and the same rules as every other mission; only the
 * map settings, budgets and stories are gentler. The maps are still generated fresh for every run and the briefing lists
 * kinds only, never positions. Reference solutions live in tests/fixtures (NOT here) so they never ship to the browser;
 * a test proves every challenge here is winnable within its budget.
 */
import type { Challenge } from "../../robotics/briefing";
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
  if (g.align) terrain.push("The beacon is straight ahead of you, due east.");
  return { hazards, terrain, objects: [] };
}

interface Def {
  id: string; name: string; tagline: string; story: string; limit: number; budget: { cost: number; mass: number };
  gen?: Partial<GenConfig>;
}
const make = (d: Def): Challenge => {
  const gen: GenConfig = { ...base, ...d.gen };
  return { id: d.id, name: d.name, tagline: d.tagline, story: d.story, limit: d.limit, budget: d.budget, gen, intel: intelFor(gen) };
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

export const LADDER: Challenge[] = [...COURSE1_GUIDED, ...COURSE1_PRACTICE];
