/** The Proving Ground as an edition pack: a thin adapter over the existing ground-robot game. */
import { EDITIONS } from "@/engine/editions";
import type { EditionPack, PackChallenge } from "@/engine/pack";
import { CHALLENGES, type Challenge } from "@/game/robotics/briefing";
import { LADDER } from "@/game/proving-ground/curriculum/ladder";
import { intelFor } from "@/game/robotics/intel";
import { BATTERIES, CHASSIS, CPUS, DRIVES, EXTRAS, MOTORS, SENSORS, type Blueprint } from "@/game/robotics/parts";
import { runChallenge, type RunResult } from "@/game/robotics/sim";
import { SCRIPT_REFERENCE } from "@/game/robotics/script";
import { generate, type GenConfig, type World } from "@/game/robotics/world";

export interface GroundSpec { gen: GenConfig; requires?: string[]; allow?: Challenge["allow"] }
type GroundResult = RunResult;

const toPack = (c: Challenge): PackChallenge<GroundSpec> => ({
  id: c.id, name: c.name, tagline: c.tagline, story: c.story, limit: c.limit, budget: c.budget,
  spec: { gen: c.gen, ...(c.requires ? { requires: c.requires } : {}), ...(c.allow ? { allow: c.allow } : {}) },
  ...(c.target ? { target: c.target } : {}),
});

export const PROVING_GROUND_PACK: EditionPack<Blueprint, GroundSpec, World, GroundResult> = {
  edition: EDITIONS.find((e) => e.id === "proving-ground")!,
  slots: { chassis: CHASSIS, drive: DRIVES, motor: MOTORS, battery: BATTERIES, cpu: CPUS, sensors: SENSORS, extras: EXTRAS },
  challenges: [...CHALLENGES, ...LADDER].map(toPack),
  generate: (seed, spec) => generate(seed, spec.gen),
  briefing: (spec) => intelFor(spec.gen),
  run: (bp, { seed, challenge: c }) => {
    const out = runChallenge(bp, { seed, limit: c.limit, gen: c.spec.gen, budget: { cost: c.budget.cost, mass: c.budget.mass ?? Infinity }, ...(c.spec.requires ? { require: c.spec.requires } : {}), ...(c.spec.allow ? { allow: c.spec.allow } : {}) });
    return out;
  },
  scriptReference: SCRIPT_REFERENCE,
};
