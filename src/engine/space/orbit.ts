/**
 * Orbital mechanics. Two-body formulas (vis-viva, elements, Hohmann transfers, Kepler's equation) and an n-body gravity
 * step for when several bodies pull at once. Positions in metres, velocities in m/s, mu = G M in m^3/s^2.
 */
import { add, cross, dot, len, scale, sub, type Vec3 } from "../math/vec3";
import { verletStep, type Particle } from "../physics/integrators";

export const circularSpeed = (mu: number, r: number) => Math.sqrt(mu / r);
export const escapeSpeed = (mu: number, r: number) => Math.sqrt((2 * mu) / r);
export const period = (mu: number, a: number) => 2 * Math.PI * Math.sqrt((a * a * a) / mu);
/** Vis-viva: v^2 = mu (2/r - 1/a). */
export const visViva = (mu: number, r: number, a: number) => Math.sqrt(mu * (2 / r - 1 / a));

export interface Elements { a: number; e: number; periapsis: number; apoapsis: number; energy: number; period: number }

/** Orbit shape from a state vector relative to the central body. For escape trajectories a < 0 and apoapsis/period are Infinity. */
export function elementsOf(mu: number, r: Vec3, v: Vec3): Elements {
  const rn = len(r), vn = len(v);
  const energy = (vn * vn) / 2 - mu / rn;
  const h = cross(r, v);
  const evec = sub(scale(cross(v, h), 1 / mu), scale(r, 1 / rn));
  const e = len(evec);
  const a = -mu / (2 * energy);
  const bound = e < 1;
  return { a, e, periapsis: a * (1 - e), apoapsis: bound ? a * (1 + e) : Infinity, energy, period: bound ? period(mu, a) : Infinity };
}

export interface Hohmann { dv1: number; dv2: number; total: number; time: number }
/** Hohmann transfer between circular coplanar orbits of radius r1 and r2. */
export function hohmann(mu: number, r1: number, r2: number): Hohmann {
  const at = (r1 + r2) / 2;
  const dv1 = Math.abs(visViva(mu, r1, at) - circularSpeed(mu, r1));
  const dv2 = Math.abs(circularSpeed(mu, r2) - visViva(mu, r2, at));
  return { dv1, dv2, total: dv1 + dv2, time: period(mu, at) / 2 };
}

/** Solves Kepler's equation M = E - e sin E for an elliptical orbit (Newton's method). */
export function eccentricAnomaly(M: number, e: number): number {
  let E = e < 0.8 ? M : Math.PI;
  for (let i = 0; i < 50; i++) {
    const d = (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
    E -= d;
    if (Math.abs(d) < 1e-13) break;
  }
  return E;
}

/** Position in the orbital plane (periapsis along +x) after time t from periapsis. */
export function positionAt(mu: number, a: number, e: number, t: number): Vec3 {
  const n = Math.sqrt(mu / (a * a * a));
  const E = eccentricAnomaly(((n * t) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI), e);
  return { x: a * (Math.cos(E) - e), y: a * Math.sqrt(1 - e * e) * Math.sin(E), z: 0 };
}

export interface Body extends Particle { mu: number }

/** Gravitational acceleration at a point from a set of bodies (optionally skipping one, the body itself). */
export function gravityAt(p: Vec3, bodies: readonly Body[], skip?: Body): Vec3 {
  let acc = { x: 0, y: 0, z: 0 };
  for (const b of bodies) {
    if (b === skip) continue;
    const d = sub(b.pos, p);
    const r2 = dot(d, d);
    if (r2 === 0) continue;
    acc = add(acc, scale(d, b.mu / (r2 * Math.sqrt(r2))));
  }
  return acc;
}

/** One n-body step with velocity Verlet. Every body pulls every other. */
export function nBodyStep(bodies: Body[], dt: number) {
  const a0 = bodies.map((b) => gravityAt(b.pos, bodies, b));
  for (let i = 0; i < bodies.length; i++) {
    const b = bodies[i];
    b.pos.x += b.vel.x * dt + 0.5 * a0[i].x * dt * dt;
    b.pos.y += b.vel.y * dt + 0.5 * a0[i].y * dt * dt;
    b.pos.z += b.vel.z * dt + 0.5 * a0[i].z * dt * dt;
  }
  const a1 = bodies.map((b) => gravityAt(b.pos, bodies, b));
  for (let i = 0; i < bodies.length; i++) {
    const b = bodies[i];
    b.vel.x += 0.5 * (a0[i].x + a1[i].x) * dt; b.vel.y += 0.5 * (a0[i].y + a1[i].y) * dt; b.vel.z += 0.5 * (a0[i].z + a1[i].z) * dt;
  }
}

/** A craft orbiting one fixed central body (the common case for a probe): one Verlet step. */
export const orbitStep = (p: Particle, mu: number, dt: number) => verletStep(p, (r) => scale(r, -mu / Math.pow(len(r), 3)), dt);

/** Total mechanical energy of an n-body system (kinetic + potential), using masses m = mu / G scaled out. */
export function systemEnergy(bodies: readonly Body[]): number {
  let e = 0;
  for (let i = 0; i < bodies.length; i++) {
    e += 0.5 * bodies[i].mu * dot(bodies[i].vel, bodies[i].vel);
    for (let j = i + 1; j < bodies.length; j++) e -= (bodies[i].mu * bodies[j].mu) / len(sub(bodies[i].pos, bodies[j].pos));
  }
  return e; // in units of G * joules; fine for checking conservation
}
