/**
 * Fluids: water and air. Hydrostatic pressure, buoyancy, drag and an exponential atmosphere. These are the textbook models a
 * game can teach with; real oceans and atmospheres vary with temperature, salinity and weather.
 */
import { ATM, G0, RHO_SEAWATER } from "../core/units";

/** Absolute pressure at a depth below the surface of a fluid of constant density: p = p_surface + rho g h. */
export const pressureAtDepth = (depth: number, rho = RHO_SEAWATER, g = G0, surface = ATM) => surface + rho * g * Math.max(0, depth);

/** The depth at which a hull rated for `ratedPa` (absolute) is crushed, in a fluid of constant density. */
export const crushDepth = (ratedPa: number, rho = RHO_SEAWATER, g = G0, surface = ATM) => Math.max(0, (ratedPa - surface) / (rho * g));

/** Buoyant force on a fully submerged volume (Archimedes): F = rho g V, upwards. */
export const buoyancy = (volume: number, rho = RHO_SEAWATER, g = G0) => rho * g * volume;

/** Net vertical force on a submerged body: positive is up. */
export const netLift = (mass: number, volume: number, rho = RHO_SEAWATER, g = G0) => buoyancy(volume, rho, g) - mass * g;

/** Quadratic drag: F = 1/2 rho v^2 Cd A, opposing motion. */
export const dragForce = (speed: number, rho: number, cd: number, area: number) => 0.5 * rho * speed * speed * cd * area;

/** Terminal speed falling (or sinking) under a net downward force `weight` against quadratic drag. */
export const terminalSpeed = (weight: number, rho: number, cd: number, area: number) => Math.sqrt((2 * Math.max(0, weight)) / (rho * cd * area));

/** Isothermal exponential atmosphere: rho(h) = rho0 exp(-h / H). Good enough for launch-to-orbit teaching. */
export const atmosphereDensity = (altitude: number, rho0: number, scaleHeight: number) => (altitude < 0 ? rho0 : rho0 * Math.exp(-altitude / scaleHeight));

/** Beer-Lambert light attenuation: the fraction of surface light left at a depth, for an attenuation coefficient k (1/m). */
export const lightFraction = (depth: number, k: number) => Math.exp(-k * Math.max(0, depth));
