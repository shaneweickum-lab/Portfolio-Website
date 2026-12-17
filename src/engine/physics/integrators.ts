/**
 * Numerical integrators for bodies moving under forces. Velocity Verlet is symplectic: over long runs it keeps the energy of
 * an orbit bounded instead of letting it drift, which is why orbital simulation uses it. RK4 is more accurate per step for
 * smooth forces that depend on velocity (drag).
 */
import type { Vec3 } from "../math/vec3";

export interface Particle { pos: Vec3; vel: Vec3 }
export type Accel = (pos: Vec3, vel: Vec3, t: number) => Vec3;

/** Semi-implicit (symplectic) Euler: velocity first, then position. Cheap and stable for game physics. */
export function eulerStep(p: Particle, a: Accel, t: number, dt: number) {
  const acc = a(p.pos, p.vel, t);
  p.vel.x += acc.x * dt; p.vel.y += acc.y * dt; p.vel.z += acc.z * dt;
  p.pos.x += p.vel.x * dt; p.pos.y += p.vel.y * dt; p.pos.z += p.vel.z * dt;
}

/** Velocity Verlet for position-dependent forces (gravity). */
export function verletStep(p: Particle, a: (pos: Vec3) => Vec3, dt: number, a0 = a(p.pos)): Vec3 {
  p.pos.x += p.vel.x * dt + 0.5 * a0.x * dt * dt;
  p.pos.y += p.vel.y * dt + 0.5 * a0.y * dt * dt;
  p.pos.z += p.vel.z * dt + 0.5 * a0.z * dt * dt;
  const a1 = a(p.pos);
  p.vel.x += 0.5 * (a0.x + a1.x) * dt; p.vel.y += 0.5 * (a0.y + a1.y) * dt; p.vel.z += 0.5 * (a0.z + a1.z) * dt;
  return a1;
}

/** Classical fourth-order Runge-Kutta for forces that depend on velocity and time. */
export function rk4Step(p: Particle, a: Accel, t: number, dt: number) {
  const { pos: x, vel: v } = p;
  const at = (dx: Vec3, dv: Vec3, k: number, tt: number) => {
    const px = { x: x.x + dx.x * k, y: x.y + dx.y * k, z: x.z + dx.z * k };
    const pv = { x: v.x + dv.x * k, y: v.y + dv.y * k, z: v.z + dv.z * k };
    return { dx: pv, dv: a(px, pv, tt) };
  };
  const zero = { x: 0, y: 0, z: 0 };
  const k1 = at(zero, zero, 0, t);
  const k2 = at(k1.dx, k1.dv, dt / 2, t + dt / 2);
  const k3 = at(k2.dx, k2.dv, dt / 2, t + dt / 2);
  const k4 = at(k3.dx, k3.dv, dt, t + dt);
  for (const c of ["x", "y", "z"] as const) {
    x[c] += (dt / 6) * (k1.dx[c] + 2 * k2.dx[c] + 2 * k3.dx[c] + k4.dx[c]);
    v[c] += (dt / 6) * (k1.dv[c] + 2 * k2.dv[c] + 2 * k3.dv[c] + k4.dv[c]);
  }
}
