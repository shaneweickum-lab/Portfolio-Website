/**
 * The editions the engine is built to hold. Each edition is a pack of parts, hazards, world generators and physics models on
 * top of the shared engine. Status is honest: only the Proving Ground is playable today.
 */
export type Medium = "ground" | "water" | "space";
export interface Edition {
  id: string;
  name: string;
  medium: Medium[];
  status: "playable" | "physics-core" | "planned";
  focus: string;
  physics: string[];
}

export const EDITIONS: Edition[] = [
  {
    id: "proving-ground", name: "The Proving Ground", medium: ["ground"], status: "playable",
    focus: "Ground robots: sensors, programs, budgets and procedurally generated hazard courses.",
    physics: ["2D rigid-body motion with friction and collisions", "Battery and power draw", "Hazards: pits, water, belts, crushers, wind"],
  },
  {
    id: "into-the-abyss", name: "Into the Abyss", medium: ["water"], status: "physics-core",
    focus: "Underwater robots: submersibles, pressure hulls, buoyancy control, sonar and tethered exploration.",
    physics: ["Hydrostatic pressure and crush depth", "Buoyancy and ballast", "Quadratic drag and currents", "Light attenuation with depth"],
  },
  {
    id: "beyond-the-horizon", name: "Beyond the Horizon", medium: ["space", "ground"], status: "physics-core",
    focus: "Rockets, satellites and rovers across the Solar System and generated star systems.",
    physics: ["Rocket equation and staging", "Two-body and n-body orbital mechanics", "Hohmann transfers", "Exponential atmospheres", "Surface gravity per body"],
  },
];
