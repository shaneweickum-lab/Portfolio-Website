/** Into the Abyss as an edition pack. */
import { EDITIONS } from "@/engine/editions";
import type { EditionPack } from "@/engine/pack";
import { abyssBriefing, ABYSS_CHALLENGES } from "./challenges";
import { ABYSS_SLOTS, type SubDesign } from "./parts";
import { runDive, type AbyssResult } from "./sim";
import { generateAbyss, type AbyssSpec, type AbyssWorld } from "./world";

export const ABYSS_REFERENCE = `Into the Abyss: submersible programming (RoboScript)
- The program runs from the top 10 times a second. Same language as the Proving Ground: let, if/else, mem.name, arrays, functions, clamp, abs, min, max, sqrt, sin, cos, atan2.
- thrust(forward, up): each from -1 to 1. Forward is along the course (negative goes back). Up is positive. Each axis draws the thrusters' rated power at full command.
- ballast(level): 0 empties the tank (pumped out, costs energy, more the deeper you are), 1 floods it (free). Values between hold part-full.
- drop(): releases the drop weight, if fitted. Once only.
- Always available: sense.t (seconds), sense.battery (percent), sense.integrity, sense.ballast (0 to 1).
- Depth gauge: sense.depth (m), sense.pressure (atm), sense.vspeed (m/s, up positive).
- Altimeter sonar: sense.altitude (m to the seabed below, up to 80).
- Forward sonar: sense.front (m to rock or seabed ahead, up to 60).
- Pinger receiver: sense.target_dx (m ahead), sense.target_dy (m below; negative means above), sense.target_dist.
- Current meter: sense.current (m/s along the course where you are).
- Physics: weight against buoyancy (seawater 1025 kg/m^3), quadratic drag through moving water, pressure 1 atm per ~10 m. Exceed the hull's rating and it implodes. Hitting rock or seabed faster than 1.5 m/s damages the hull.`;

export const ABYSS_PACK: EditionPack<SubDesign, AbyssSpec, AbyssWorld, AbyssResult> = {
  edition: EDITIONS.find((e) => e.id === "into-the-abyss")!,
  slots: ABYSS_SLOTS,
  challenges: ABYSS_CHALLENGES,
  generate: generateAbyss,
  briefing: abyssBriefing,
  run: (d, { seed, challenge: c }) => runDive(d, { seed, limit: c.limit, spec: c.spec, budget: c.budget }),
  scriptReference: ABYSS_REFERENCE,
};
