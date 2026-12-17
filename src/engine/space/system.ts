/**
 * Star systems: the real Solar System (simplified) and procedurally generated systems for Beyond the Horizon challenges.
 * Orbits are Keplerian around each body's parent, treated as coplanar. Values are approximate reference values from public
 * NASA and IAU data, rounded; check a primary source before quoting them in teaching material.
 */
import { AU, G0 } from "../core/units";
import { makeRng } from "../core/rng";
import { circularSpeed, escapeSpeed, period } from "./orbit";

export type Surface = "star" | "rock" | "ice" | "gas" | "ocean";
export interface Atmosphere { surfacePressure: number; rho0: number; scaleHeight: number }
export interface CelestialBody {
  id: string;
  name: string;
  parent: string | null;
  kind: Surface;
  mu: number; // G M, m^3/s^2
  radius: number; // m
  a: number; // semi-major axis around the parent, m (0 for the star)
  e: number; // eccentricity
  atmosphere: Atmosphere | null;
  /** A liquid ocean, at the surface or under ice: the bridge between Beyond the Horizon and Into the Abyss. */
  ocean: "surface" | "subsurface" | null;
}
export interface StarSystem { name: string; seed: number | null; bodies: CelestialBody[] }

const b = (o: Omit<CelestialBody, "atmosphere" | "ocean"> & Partial<Pick<CelestialBody, "atmosphere" | "ocean">>): CelestialBody => ({ atmosphere: null, ocean: null, ...o });
const km = 1000;

export const SOLAR_SYSTEM: StarSystem = {
  name: "Solar System", seed: null,
  bodies: [
    b({ id: "sun", name: "Sun", parent: null, kind: "star", mu: 1.32712440018e20, radius: 696000 * km, a: 0, e: 0 }),
    b({ id: "mercury", name: "Mercury", parent: "sun", kind: "rock", mu: 2.2032e13, radius: 2439.7 * km, a: 0.387 * AU, e: 0.206 }),
    b({ id: "venus", name: "Venus", parent: "sun", kind: "rock", mu: 3.24859e14, radius: 6051.8 * km, a: 0.723 * AU, e: 0.007, atmosphere: { surfacePressure: 9.2e6, rho0: 65, scaleHeight: 15.9 * km } }),
    b({ id: "earth", name: "Earth", parent: "sun", kind: "rock", mu: 3.986004418e14, radius: 6371 * km, a: 1 * AU, e: 0.017, atmosphere: { surfacePressure: 101325, rho0: 1.225, scaleHeight: 8.5 * km }, ocean: "surface" }),
    b({ id: "moon", name: "Moon", parent: "earth", kind: "rock", mu: 4.9048695e12, radius: 1737.4 * km, a: 384400 * km, e: 0.055 }),
    b({ id: "mars", name: "Mars", parent: "sun", kind: "rock", mu: 4.282837e13, radius: 3389.5 * km, a: 1.524 * AU, e: 0.093, atmosphere: { surfacePressure: 610, rho0: 0.02, scaleHeight: 11.1 * km } }),
    b({ id: "jupiter", name: "Jupiter", parent: "sun", kind: "gas", mu: 1.26686534e17, radius: 69911 * km, a: 5.203 * AU, e: 0.048 }),
    b({ id: "europa", name: "Europa", parent: "jupiter", kind: "ice", mu: 3.2027e12, radius: 1560.8 * km, a: 671100 * km, e: 0.009, ocean: "subsurface" }),
    b({ id: "saturn", name: "Saturn", parent: "sun", kind: "gas", mu: 3.7931187e16, radius: 58232 * km, a: 9.537 * AU, e: 0.054 }),
    b({ id: "titan", name: "Titan", parent: "saturn", kind: "ice", mu: 8.978e12, radius: 2574.7 * km, a: 1221870 * km, e: 0.029, atmosphere: { surfacePressure: 146700, rho0: 5.4, scaleHeight: 21 * km } }),
    b({ id: "uranus", name: "Uranus", parent: "sun", kind: "gas", mu: 5.793939e15, radius: 25362 * km, a: 19.19 * AU, e: 0.047 }),
    b({ id: "neptune", name: "Neptune", parent: "sun", kind: "gas", mu: 6.836529e15, radius: 24622 * km, a: 30.07 * AU, e: 0.009 }),
  ],
};

export const surfaceGravity = (body: CelestialBody) => body.mu / (body.radius * body.radius);
export const bodyById = (sys: StarSystem, id: string) => sys.bodies.find((x) => x.id === id);

/** Facts a briefing or a lesson can show about a body. */
export function bodyFacts(sys: StarSystem, body: CelestialBody) {
  const parent = body.parent ? bodyById(sys, body.parent) : null;
  return {
    surfaceGravity: surfaceGravity(body),
    surfaceGravityG: surfaceGravity(body) / G0,
    escapeSpeed: escapeSpeed(body.mu, body.radius),
    lowOrbitSpeed: circularSpeed(body.mu, body.radius * 1.05),
    orbitalPeriod: parent ? period(parent.mu, body.a) : 0,
  };
}

/** Rough mass ratios for generated planets, relative to Earth. */
const EARTH_MU = 3.986004418e14, EARTH_R = 6371 * km, SUN_MU = 1.32712440018e20;
const NAMES = ["Aster", "Brin", "Calder", "Dune", "Ember", "Fen", "Gale", "Haven", "Isle", "Juniper", "Kestrel", "Lumen"];

/**
 * A procedurally generated star system. The same seed always gives the same system. Planets are spaced so that each orbit is
 * at least 1.4 times the one inside it; rocky worlds form inside the frost line and giants and ice worlds outside it.
 */
export function generateSystem(seed: number, opts: { planets?: [number, number] } = {}): StarSystem {
  const rng = makeRng(seed);
  const starMass = rng.range(0.6, 1.4); // solar masses
  const lum = Math.pow(starMass, 3.5); // main-sequence approximation
  const frost = 2.7 * Math.sqrt(lum) * AU;
  const [lo, hi] = opts.planets ?? [3, 8];
  const n = rng.int(lo, hi);
  const star = b({ id: "star", name: `Star ${seed}`, parent: null, kind: "star", mu: SUN_MU * starMass, radius: 696000 * km * Math.pow(starMass, 0.8), a: 0, e: 0 });
  const bodies: CelestialBody[] = [star];
  let a = rng.range(0.25, 0.5) * AU * Math.sqrt(lum);
  for (let i = 0; i < n; i++) {
    const giant = a > frost && rng.chance(0.6);
    const kind: Surface = giant ? "gas" : a > frost ? "ice" : "rock";
    const massE = giant ? rng.range(15, 400) : rng.range(0.05, 3);
    const radius = EARTH_R * (giant ? Math.min(11, Math.pow(massE, 0.5) * 1.1) : Math.pow(massE, 0.27));
    const id = `p${i + 1}`;
    const hasAir = !giant && massE > 0.3 && rng.chance(0.6);
    const ocean = kind === "rock" && hasAir && rng.chance(0.35) ? "surface" : kind === "ice" && rng.chance(0.4) ? "subsurface" : null;
    bodies.push(b({
      id, name: `${NAMES[i % NAMES.length]} ${String.fromCharCode(98 + i)}`, parent: "star", kind, mu: EARTH_MU * massE, radius, a, e: rng.range(0, 0.12),
      atmosphere: hasAir ? { surfacePressure: rng.range(0.2, 3) * 101325, rho0: rng.range(0.3, 3), scaleHeight: rng.range(6, 20) * km } : null,
      ocean,
    }));
    const moons = giant ? rng.int(1, 4) : rng.chance(0.3) ? 1 : 0;
    let ma = radius * rng.range(4, 8);
    for (let m = 0; m < moons; m++) {
      const mMass = rng.range(0.002, 0.03);
      bodies.push(b({ id: `${id}m${m + 1}`, name: `${NAMES[i % NAMES.length]} ${String.fromCharCode(98 + i)}-${m + 1}`, parent: id, kind: rng.chance(0.5) ? "ice" : "rock", mu: EARTH_MU * mMass, radius: EARTH_R * Math.pow(mMass, 0.27), a: ma, e: rng.range(0, 0.05), ocean: rng.chance(0.25) ? "subsurface" : null }));
      ma *= rng.range(1.5, 2.2);
    }
    a *= rng.range(1.4, 2.1);
  }
  return { name: `System ${seed}`, seed, bodies };
}
