/** Into the Abyss: the first ten dives. Every dive generates a new seabed from its recipe; briefings list kinds, never positions. */
import type { Intel, PackChallenge } from "@/engine/pack";
import { HULLS } from "./parts";
import type { AbyssSpec, Range } from "./world";

export type AbyssChallenge = PackChallenge<AbyssSpec>;

const span = (r: Range, unit = "") => (Math.round(r[0]) === Math.round(r[1]) ? `${Math.round(r[0])}${unit}` : `${Math.round(r[0])} to ${Math.round(r[1])}${unit}`);

export function abyssBriefing(s: AbyssSpec): Intel {
  const hazards: string[] = [], terrain: string[] = [], objects: string[] = [];
  terrain.push(`A course ${span(s.width, " m")} long. The seabed lies ${span(s.depth, " m")} down, rising to a shallow shelf near the ship.`);
  if (s.trench) {
    const deepest = s.trench[1];
    terrain.push(`A trench in the second half of the course, ${span(s.trench, " m")} deep, position unknown.`);
    const safe = HULLS.filter((h) => (h.ratingAtm - 1) * 10.08 > deepest).map((h) => h.label.toLowerCase());
    hazards.push(`Pressure at the bottom: about ${Math.round(1 + deepest / 10.08)} atm. Hulls rated deep enough: ${safe.join(", ") || "none"}.`);
  } else hazards.push(`Pressure at the seabed: up to about ${Math.round(1 + s.depth[1] / 10.08)} atm.`);
  if (s.outcrops && s.outcrops[1] > 0) hazards.push(`${span(s.outcrops)} rock outcrops rising from the seabed, positions unknown.`);
  if (s.currents && s.currents[1] > 0) objects.push(`${span(s.currents)} current layers at unknown depths, up to ${(s.currentSpeed?.[1] ?? 0.3).toFixed(1)} m/s, pulsing and ${s.currentAgainst ? "flowing back toward the ship" : "pushing along the course one way or the other"}.`);
  objects.push(s.target === "seabed" ? "The target rests on the seabed and carries an acoustic pinger." : `The target hangs in open water ${span(s.target.midwater, " m")} down, with an acoustic pinger.`);
  if (s.returnToSurface) objects.push("Reach the target, then return to the surface.");
  if (s.tetherLength) terrain.push(`A tether is required. Its cable is ${s.tetherLength} m long, measured from the ship.`);
  return { hazards, terrain, objects };
}

const c = (o: AbyssChallenge) => o;
export const ABYSS_CHALLENGES: AbyssChallenge[] = [
  c({ id: "abyss-first-dive", name: "First Dive", tagline: "Sink, steer, find the pinger.", story: "Shallow water and a soft seabed. The target is a sensor package resting on the bottom, pinging. Flood the ballast to sink, then steer to it.", limit: 360, budget: { cost: 80 }, spec: { width: [120, 180], depth: [30, 50], target: "seabed" } }),
  c({ id: "abyss-mid-water", name: "Mid-Water", tagline: "Stop before the bottom.", story: "The target is a drifting instrument hanging in open water. Sinking all the way is easy; stopping at the right depth is the skill.", limit: 420, budget: { cost: 80 }, spec: { width: [120, 180], depth: [70, 100], target: { midwater: [20, 40] } } }),
  c({ id: "abyss-crush-depth", name: "Crush Depth", tagline: "Pressure wins arguments.", story: "A seabed several hundred metres down. Every 10 metres of seawater adds about one atmosphere. Pick a hull that will survive it.", limit: 900, budget: { cost: 120 }, spec: { width: [150, 200], depth: [300, 450], target: "seabed" } }),
  c({ id: "abyss-rock-garden", name: "Rock Garden", tagline: "Feel your way.", story: "Outcrops of rock rise from the seabed between you and the target. A submersible that only follows the pinger will press its nose into the first one.", limit: 600, budget: { cost: 100 }, spec: { width: [160, 220], depth: [50, 80], outcrops: [4, 6], target: "seabed" } }),
  c({ id: "abyss-undertow", name: "Undertow", tagline: "The sea is moving.", story: "Layers of current run back toward the ship, pulsing stronger and weaker. Small thrusters cannot beat them head-on.", limit: 600, budget: { cost: 110 }, spec: { width: [160, 220], depth: [60, 90], currents: [3, 4], currentSpeed: [0.8, 1.0], currentAgainst: true, target: "seabed" } }),
  c({ id: "abyss-there-and-back", name: "There and Back", tagline: "Going down is half of it.", story: "Reach the target and come home. A flooded ballast tank has to be pumped out, or thrusters have to do the lifting.", limit: 800, budget: { cost: 100 }, spec: { width: [120, 180], depth: [60, 100], target: "seabed", returnToSurface: true } }),
  c({ id: "abyss-the-trench", name: "The Trench", tagline: "Deep and narrow.", story: "Past a shallow plain the seabed falls away into a trench. The target is at the bottom.", limit: 2400, budget: { cost: 160 }, spec: { width: [220, 300], depth: [120, 200], trench: [1200, 1700], target: "seabed" } }),
  c({ id: "abyss-long-haul", name: "Long Haul", tagline: "Watts and metres.", story: "A long course and a short clock. Small thrusters are too slow to make it; bigger ones are faster and drain the battery quicker.", limit: 1300, budget: { cost: 110 }, spec: { width: [900, 1100], depth: [80, 140], target: "seabed", outcrops: [1, 2] } }),
  c({ id: "abyss-on-a-leash", name: "On a Leash", tagline: "Power from above.", story: "This dive needs the tether: power comes down the cable from the ship, so the battery never empties, but you cannot go further than the cable reaches.", limit: 1200, budget: { cost: 140 }, spec: { width: [120, 160], depth: [150, 190], target: "seabed", tetherLength: 260, requires: ["tether"] } }),
  c({ id: "abyss-hadal-zone", name: "Hadal Zone", tagline: "The bottom of the world.", story: "A trench as deep as the deepest on Earth. Only one hull survives the pressure, and getting down takes hours of simulated time.", limit: 9000, budget: { cost: 230 }, spec: { width: [250, 300], depth: [400, 600], trench: [9500, 10800], target: "seabed" } }),
];
