import { test } from "node:test";
import assert from "node:assert/strict";
import { ATM, AU, DAY, G0 } from "../src/engine/core/units";
import { FixedStep } from "../src/engine/core/loop";
import { len, v3 } from "../src/engine/math/vec3";
import { rk4Step } from "../src/engine/physics/integrators";
import { buoyancy, crushDepth, dragForce, lightFraction, netLift, pressureAtDepth, terminalSpeed, atmosphereDensity } from "../src/engine/physics/fluid";
import { deltaV, propellantFor, stackDeltaV, massFlow } from "../src/engine/physics/rocket";
import { circularSpeed, elementsOf, escapeSpeed, hohmann, nBodyStep, orbitStep, period, positionAt, systemEnergy, visViva, type Body } from "../src/engine/space/orbit";
import { bodyById, bodyFacts, generateSystem, SOLAR_SYSTEM, surfaceGravity } from "../src/engine/space/system";

const near = (a: number, b: number, rel: number, msg = "") => assert.ok(Math.abs(a - b) <= Math.abs(b) * rel, `${msg} ${a} vs ${b}`);
const MU_E = 3.986004418e14, R_E = 6371e3;

test("fixed-step clock: the number of steps does not depend on how time is chopped up", () => {
  const a = new FixedStep(0.05, 100), b = new FixedStep(0.05, 100);
  let na = 0, nb = 0;
  a.advance(1.0001, () => na++);
  for (let i = 0; i < 100; i++) b.advance(0.010001, () => nb++);
  assert.equal(na, 20); assert.equal(nb, 20);
});

test("hydrostatics: pressure, crush depth, buoyancy and light", () => {
  near(pressureAtDepth(10), ATM + 1025 * G0 * 10, 1e-12);
  near(pressureAtDepth(10) / ATM, 1.99, 0.01, "about 2 atmospheres at 10 m of seawater");
  const deepest = pressureAtDepth(10935); // Challenger Deep, roughly
  assert.ok(deepest > 1.0e8 && deepest < 1.2e8, "about 1,100 bar at the bottom of the Mariana Trench");
  near(crushDepth(pressureAtDepth(250)), 250, 1e-9, "crush depth inverts the pressure law");
  near(buoyancy(1), 1025 * G0, 1e-12);
  assert.ok(netLift(1000, 1) > 0 && netLift(1100, 1) < 0, "lighter than the water it displaces floats, heavier sinks");
  near(lightFraction(0, 0.1), 1, 0); near(lightFraction(10, 0.1), Math.exp(-1), 1e-12);
  near(atmosphereDensity(8500, 1.225, 8500), 1.225 / Math.E, 1e-12);
});

test("drag: a falling body integrated with RK4 reaches the analytic terminal speed", () => {
  const m = 80, cd = 1.0, area = 0.7, rho = 1.225;
  const vt = terminalSpeed(m * G0, rho, cd, area);
  const p = { pos: v3(0, 0, 0), vel: v3(0, 0, 0) };
  for (let t = 0; t < 60; t += 0.01) rk4Step(p, (_x, v) => v3(0, -G0 + (dragForce(Math.abs(v.y), rho, cd, area) / m) * Math.sign(-v.y), 0), t, 0.01);
  near(Math.abs(p.vel.y), vt, 0.002, "terminal speed");
});

test("rocketry: the rocket equation, its inverse and staging", () => {
  near(deltaV(300, 100, 50), 300 * G0 * Math.log(2), 1e-12);
  near(deltaV(300, 100 + propellantFor(3000, 300, 100), 100), 3000, 1e-9, "propellantFor inverts the rocket equation");
  assert.equal(deltaV(300, 10, 0), 0);
  const one = stackDeltaV([{ dryMass: 100, propellant: 900, isp: 300, thrust: 1e4 }], 0);
  near(one.total, deltaV(300, 1000, 100), 1e-12);
  const two = stackDeltaV([{ dryMass: 100, propellant: 400, isp: 300, thrust: 1e4 }, { dryMass: 50, propellant: 400, isp: 300, thrust: 1e4 }], 50);
  const single = stackDeltaV([{ dryMass: 150, propellant: 800, isp: 300, thrust: 1e4 }], 50);
  assert.ok(two.total > single.total, "dropping empty tanks (staging) gives more delta-v than one big stage");
  near(massFlow(G0 * 300, 300), 1, 1e-12);
});

test("orbits: textbook numbers for Earth", () => {
  near(circularSpeed(MU_E, R_E + 400e3), 7670, 0.002, "low orbit speed at 400 km");
  near(escapeSpeed(MU_E, R_E), 11186, 0.002, "escape speed from the surface");
  near(period(MU_E, R_E + 400e3) / 60, 92.4, 0.005, "about 92 minutes per orbit at 400 km");
  const h = hohmann(MU_E, R_E + 300e3, 42164e3);
  assert.ok(h.total > 3800 && h.total < 4000, `LEO to GEO is about 3.9 km/s, got ${h.total}`);
  near(h.time / 3600, 5.27, 0.01, "about 5.3 hours to coast up to GEO");
  near(period(1.32712440018e20, AU) / DAY, 365.25, 0.001, "one year at 1 AU");
});

test("orbits: elements and Kepler's equation agree with the state vector", () => {
  const a = 10000e3, e = 0.3, rp = a * (1 - e);
  const el = elementsOf(MU_E, v3(rp, 0, 0), v3(0, visViva(MU_E, rp, a), 0));
  near(el.a, a, 1e-9); near(el.e, e, 1e-9); near(el.apoapsis, a * (1 + e), 1e-9);
  const p0 = positionAt(MU_E, a, e, 0), ph = positionAt(MU_E, a, e, period(MU_E, a) / 2);
  near(p0.x, rp, 1e-9); near(ph.x, -a * (1 + e), 1e-9);
  const esc = elementsOf(MU_E, v3(R_E, 0, 0), v3(0, escapeSpeed(MU_E, R_E) * 1.01, 0));
  assert.ok(esc.e > 1 && esc.apoapsis === Infinity, "faster than escape speed is not a closed orbit");
});

test("integration: Verlet keeps a circular orbit and its energy over ten orbits", () => {
  const r = R_E + 400e3, T = period(MU_E, r);
  const p = { pos: v3(r, 0, 0), vel: v3(0, circularSpeed(MU_E, r), 0) };
  const energy = () => (len(p.vel) ** 2) / 2 - MU_E / len(p.pos);
  const e0 = energy(), steps = 2000;
  let acc;
  for (let i = 0; i < steps; i++) acc = orbitStep(p, MU_E, T / steps);
  near(p.pos.x, r, 1e-3, "back where it started after one period");
  for (let i = 0; i < steps * 9; i++) acc = orbitStep(p, MU_E, T / steps, acc);
  near(energy(), e0, 1e-6, "energy after ten orbits");
});

test("n-body: Sun and Earth conserve energy over a year", () => {
  const sun = SOLAR_SYSTEM.bodies[0], earth = bodyById(SOLAR_SYSTEM, "earth")!;
  const bodies: Body[] = [
    { mu: sun.mu, pos: v3(0, 0, 0), vel: v3(0, 0, 0) },
    { mu: earth.mu, pos: v3(AU, 0, 0), vel: v3(0, circularSpeed(sun.mu + earth.mu, AU), 0) },
  ];
  const e0 = systemEnergy(bodies);
  for (let i = 0; i < 3650; i++) nBodyStep(bodies, DAY / 10);
  near(systemEnergy(bodies), e0, 1e-7);
});

test("the Solar System preset gives the familiar surface gravities", () => {
  near(surfaceGravity(bodyById(SOLAR_SYSTEM, "earth")!), 9.82, 0.005);
  near(surfaceGravity(bodyById(SOLAR_SYSTEM, "mars")!), 3.73, 0.01);
  near(surfaceGravity(bodyById(SOLAR_SYSTEM, "moon")!), 1.62, 0.01);
  near(bodyFacts(SOLAR_SYSTEM, bodyById(SOLAR_SYSTEM, "moon")!).orbitalPeriod / DAY, 27.4, 0.01);
  for (const x of SOLAR_SYSTEM.bodies) if (x.parent) assert.ok(bodyById(SOLAR_SYSTEM, x.parent), `${x.id} has a parent`);
});

test("generated star systems are deterministic and well spaced", () => {
  assert.deepEqual(generateSystem(42), generateSystem(42));
  assert.notDeepEqual(generateSystem(42), generateSystem(43));
  for (let seed = 1; seed <= 50; seed++) {
    const s = generateSystem(seed);
    const planets = s.bodies.filter((x) => x.parent === "star");
    assert.ok(planets.length >= 3 && planets.length <= 8);
    for (let i = 1; i < planets.length; i++) assert.ok(planets[i].a >= planets[i - 1].a * 1.4 - 1, "orbits are spread out");
    for (const m of s.bodies.filter((x) => x.parent && x.parent !== "star")) {
      const p = bodyById(s, m.parent!)!;
      assert.ok(m.mu < p.mu && m.a > p.radius * 2, `${m.id} is smaller than its planet and orbits outside it`);
    }
  }
});

test("fixed-step clock drops time instead of spiralling when a frame is very long", () => {
  const c = new FixedStep(0.05, 8);
  let n = 0;
  c.advance(10, () => n++);
  assert.equal(n, 8);
  c.advance(0, () => n++);
  assert.ok(n <= 9);
});
