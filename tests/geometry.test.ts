import test from "node:test";
import assert from "node:assert/strict";
import { DETAIL, buildShape, cachedShape, clearShapeCache, shapeCacheSize, signedVolume, type ShapeSpec } from "../src/game/geometry/mesh";
import { MATERIALS } from "../src/game/geometry/materials";
import { mergePart, sculptRobot, shapeBounds } from "../src/game/geometry/sculpt";
import { robotParts } from "../src/game/robotics/voxel";
import { statsOf, type Blueprint } from "../src/game/robotics/parts";
import { DEFAULT_BLUEPRINT as STARTER } from "../src/game/robotics/parts";

const SPECS: ShapeSpec[] = [
  { type: "box", size: [2, 3, 4] }, { type: "box", size: [2, 3, 4], radius: 0.5 },
  { type: "cylinder", radius: 1, height: 2 }, { type: "cylinder", radius: 1, height: 2, radiusTop: 0.3 }, { type: "cylinder", radius: 1, height: 2, inner: 0.5 },
  { type: "sphere", radius: 1 }, { type: "sphere", radius: 1, hemisphere: true }, { type: "capsule", radius: 0.5, length: 3 },
  { type: "torus", radius: 2, tube: 0.4 }, { type: "wedge", size: [2, 2, 2] }, { type: "cylinder", radius: 1, height: 2, axis: "x" }, { type: "capsule", radius: 0.5, length: 3, axis: "z" },
];

test("every primitive is a valid, outward-facing mesh at every detail level", () => {
  for (const level of [1, 2, 3] as const) for (const s of SPECS) {
    const m = buildShape(s, DETAIL[level]);
    const nv = m.positions.length / 3;
    assert.ok(nv > 3 && m.indices.length % 3 === 0);
    assert.ok(m.indices.every((i) => i >= 0 && i < nv), "indices in range");
    assert.ok(m.positions.every(Number.isFinite) && m.normals.every(Number.isFinite));
    for (let i = 0; i < m.normals.length; i += 3) assert.ok(Math.abs(Math.hypot(m.normals[i], m.normals[i + 1], m.normals[i + 2]) - 1) < 1e-6, `unit normal ${JSON.stringify(s)}`);
    assert.ok(signedVolume(m) > 0, `outward winding ${JSON.stringify(s)}`);
  }
});

test("shape volumes match the parameters", () => {
  const v = (s: ShapeSpec, l: 1 | 2 | 3 = 3) => signedVolume(buildShape(s, DETAIL[l]));
  assert.ok(Math.abs(v({ type: "box", size: [2, 3, 4] }) - 24) < 1e-9);
  assert.ok(Math.abs(v({ type: "cylinder", radius: 1, height: 2 }) - 2 * Math.PI) < 0.35);
  assert.ok(Math.abs(v({ type: "sphere", radius: 1 }) - (4 / 3) * Math.PI) < 0.3);
  assert.ok(v({ type: "box", size: [2, 3, 4], radius: 0.5 }) < 24, "rounding removes volume");
  assert.ok(v({ type: "box", size: [2, 3, 4], radius: 0.5 }, 1) < v({ type: "box", size: [2, 3, 4], radius: 0.5 }, 3), "a chamfer cuts more than a fine round");
});

test("changing a parameter changes the mesh without new assets, and detail changes only vertex counts", () => {
  const a = buildShape({ type: "box", size: [2, 2, 2], radius: 0.2 }, DETAIL[2]).positions.length;
  const b = buildShape({ type: "box", size: [4, 1, 2], radius: 0.2 }, DETAIL[2]).positions.length;
  assert.equal(a, b);
  const lo = buildShape({ type: "sphere", radius: 1 }, DETAIL[1]).positions.length, hi = buildShape({ type: "sphere", radius: 1 }, DETAIL[3]).positions.length;
  assert.ok(hi > lo * 2);
});

test("shapes are cached and shared", () => {
  clearShapeCache();
  const s: ShapeSpec = { type: "torus", radius: 2, tube: 0.4 };
  assert.equal(cachedShape(s, 2), cachedShape({ ...s }, 2));
  assert.notEqual(cachedShape(s, 2), cachedShape(s, 3));
  assert.equal(shapeCacheSize(), 2);
});

const BPS: Blueprint[] = [];
for (const chassis of ["light", "standard", "heavy", "sealed", "armored"]) for (const drive of ["wheels", "tracks", "legs", "hover"])
  BPS.push({ ...STARTER, chassis, drive, sensors: ["ranger_front", "ranger_sides", "ground", "beacon", "gyro", "odometer", "radar", "lidar", "bump", "slip", "gps", "transit", "machine", "wind"], extras: ["solar", "shield", "float", "bumper", "repair", "grabber", "scout_bay", "ballast"] } as Blueprint);

test("sculpted robots have the same pickable parts as the voxel robots", () => {
  for (const bp of [STARTER, ...BPS]) {
    const vox = robotParts(bp).map((p) => p.slot).sort(), sc = sculptRobot(bp).map((p) => p.slot).sort();
    assert.deepEqual(sc, vox);
  }
});

test("sculpted and voxel robots occupy the same space within a documented tolerance", () => {
  const TOL = 2.5; // voxel units (0.25 m): the visual hull may differ from the voxel hull by this much per side
  for (const bp of BPS) {
    const vmin = [1e9, 1e9, 1e9], vmax = [-1e9, -1e9, -1e9], smin = [1e9, 1e9, 1e9], smax = [-1e9, -1e9, -1e9];
    for (const p of robotParts(bp)) for (const v of p.voxels) for (let a = 0; a < 3; a++) { const c = [v.x, v.y, v.z][a]; vmin[a] = Math.min(vmin[a], c); vmax[a] = Math.max(vmax[a], c + 1); }
    for (const p of sculptRobot(bp)) for (const s of p.shapes) { const b = shapeBounds(s); for (let a = 0; a < 3; a++) { smin[a] = Math.min(smin[a], b.min[a]); smax[a] = Math.max(smax[a], b.max[a]); } }
    for (let a = 0; a < 3; a++) { assert.ok(Math.abs(smin[a] - vmin[a]) <= TOL, `${bp.chassis}/${bp.drive} min axis ${a}: ${smin[a]} vs ${vmin[a]}`); assert.ok(Math.abs(smax[a] - vmax[a]) <= TOL, `${bp.chassis}/${bp.drive} max axis ${a}: ${smax[a]} vs ${vmax[a]}`); }
  }
});

test("a merged part is one consistent buffer set", () => {
  for (const part of sculptRobot(BPS[0], 2)) {
    const m = mergePart(part, 2);
    assert.equal(m.positions.length, m.normals.length); assert.equal(m.positions.length, m.colors.length);
    const nv = m.positions.length / 3;
    assert.ok(m.indices.every((i) => i < nv));
  }
});

test("detail level and paint never change stats, and materials carry no physics", () => {
  const before = JSON.stringify(statsOf(STARTER));
  for (const l of [1, 2, 3] as const) { sculptRobot(STARTER, l); }
  mergePart(sculptRobot(STARTER)[0], 2, { primary: 0xff0000, accent: 0x00ff00 });
  assert.equal(JSON.stringify(statsOf(STARTER)), before);
  for (const m of Object.values(MATERIALS)) assert.deepEqual(Object.keys(m).sort(), ["glow", "id", "sheen", "tone"]);
});

test("livery recolours only paint-tagged shapes", () => {
  const hull = sculptRobot(STARTER, 2).find((p) => p.slot === "chassis")!;
  const plain = mergePart(hull, 2), red = mergePart(hull, 2, { primary: 0xff0000 });
  assert.notDeepEqual(Array.from(plain.colors), Array.from(red.colors));
  const motor = sculptRobot(STARTER, 2).find((p) => p.slot === "motor")!;
  assert.deepEqual(Array.from(mergePart(motor, 2).colors), Array.from(mergePart(motor, 2, { primary: 0xff0000 }).colors));
});

test("lower detail has fewer vertices on a full robot", () => {
  const count = (l: 1 | 2 | 3) => sculptRobot(BPS[5], l).reduce((n, p) => n + mergePart(p, l).positions.length / 3, 0);
  assert.ok(count(1) < count(2) && count(2) < count(3));
});

import { wheelAngles } from "../src/game/geometry/animate";
import { splitAnimated } from "../src/game/geometry/sculpt";

test("wheel animation follows recorded drive output and stops when the robot is dead", () => {
  const fr = (l: number, r: number, battery = 50, integrity = 50) => ({ l, r, battery, integrity });
  const a = wheelAngles([fr(1, 1), fr(1, -1), fr(0, 0), fr(1, 1, 0), fr(1, 1)]);
  assert.ok(a.l[1] > 0 && a.r[1] > 0);
  assert.ok(a.l[2] > a.l[1] && a.r[2] < a.r[1], "spinning in place turns the sides opposite ways");
  assert.equal(a.l[3], a.l[2]);
  assert.equal(a.l[4], a.l[3], "no spin once the battery is flat");
  assert.deepEqual(Array.from(wheelAngles([fr(1, 1), fr(1, 1)]).l), Array.from(wheelAngles([fr(1, 1), fr(1, 1)]).l));
});

test("a wheeled robot has four animated wheels, a grabber has two jaws, tracks have none", () => {
  const g = (bp: Blueprint) => sculptRobot(bp, 2).flatMap((p) => splitAnimated(p).groups.map((x) => x.anim.kind));
  assert.equal(g({ ...STARTER, drive: "wheels", extras: [] }).filter((k) => k === "wheel").length, 4);
  assert.equal(g({ ...STARTER, drive: "wheels", extras: ["grabber"] }).filter((k) => k === "grip").length, 2);
  assert.equal(g({ ...STARTER, drive: "tracks", extras: [] }).length, 0);
});

import { ROCK_MIN_FILL, rockMesh } from "../src/game/geometry/terrain";
test("rocks stay inside their collision circle and are deterministic", () => {
  for (const level of [1, 2, 3] as const) for (const r of [0.8, 1.5, 3]) for (let seed = 0; seed < 20; seed++) {
    const m = rockMesh(r, seed, level);
    let maxH = 0;
    for (let i = 0; i < m.positions.length; i += 3) {
      const h = Math.hypot(m.positions[i], m.positions[i + 2]), d = Math.hypot(m.positions[i], m.positions[i + 1], m.positions[i + 2]);
      maxH = Math.max(maxH, h);
      assert.ok(d <= r + 1e-6, "never outside the collision radius");
      assert.ok(m.positions[i + 1] >= -0.55 * r - 1e-6, "sits on the floor");
    }
    assert.ok(maxH >= ROCK_MIN_FILL * r * 0.85, "fills most of the collision circle at its widest");
  }
  assert.deepEqual(Array.from(rockMesh(1.5, 4, 2).positions), Array.from(rockMesh(1.5, 4, 2).positions));
  assert.notDeepEqual(Array.from(rockMesh(1.5, 4, 2).positions), Array.from(rockMesh(1.5, 5, 2).positions));
  assert.ok(rockMesh(1, 1, 3).vertexCount > rockMesh(1, 1, 1).vertexCount);
});
test("rock faces point outward", () => {
  const m = rockMesh(2, 3, 2);
  for (let i = 0; i < m.indices.length; i += 3) { const o = i * 3; const cx = (m.positions[o] + m.positions[o + 3] + m.positions[o + 6]) / 3, cy = (m.positions[o + 1] + m.positions[o + 4] + m.positions[o + 7]) / 3, cz = (m.positions[o + 2] + m.positions[o + 5] + m.positions[o + 8]) / 3; assert.ok(m.normals[o] * cx + m.normals[o + 1] * cy + m.normals[o + 2] * cz >= -1e-9); }
});

import { overlayData } from "../src/game/geometry/overlays";
import { readFileSync } from "node:fs";
test("overlays derive from the blueprint only and give sensible diagnostics", () => {
  const src = readFileSync("src/game/geometry/overlays.ts", "utf8");
  assert.ok(!/from "\.\.\/robotics\/(world|sim)"/.test(src) && !/proving-ground\/session/.test(src), "no world or run access, so Blind Mode cannot leak");
  const o = overlayData({ ...STARTER, sensors: ["ranger_front", "ranger_sides", "lidar"] });
  assert.equal(o.sensors.length, 4);
  assert.ok(o.footprint.x1 > o.footprint.x0 && o.footprint.z1 > o.footprint.z0);
  assert.ok(o.com[0] > o.footprint.x0 && o.com[0] < o.footprint.x1 && o.com[2] > o.footprint.z0 && o.com[2] < o.footprint.z1, "COM lies over the footprint");
  const heavyBack = overlayData({ ...STARTER, extras: ["ballast"] });
  assert.ok(heavyBack.mass > overlayData({ ...STARTER, extras: [] }).mass);
  assert.ok(overlayData({ ...STARTER, extras: ["ballast"] }).com[0] !== overlayData({ ...STARTER, extras: [] }).com[0], "adding ballast shifts the estimated COM");
});

import * as props from "../src/game/geometry/props";
import { CRATE_R, BUTTON_R } from "../src/game/robotics/world";
test("props build valid meshes and stay within the footprints the simulation uses", () => {
  const all: [string, ReturnType<typeof props.crateShapes>, number][] = [["crate", props.crateShapes(CRATE_R * 2), CRATE_R * 1.02], ["door", props.doorShapes(0.5, 2.6, 4), 2.1], ["wall", props.wallShapes(1, 2.6, 6), 3.1], ["post", props.postShapes(1.8), 1], ["scout", props.scoutShapes(), 0.6], ["cab", props.cabShapes(1.5), 1.6], ["button", [...props.buttonShapes(BUTTON_R).base, ...props.buttonShapes(BUTTON_R).cap], BUTTON_R * 1.01]];
  for (const [name, shapes, reach] of all) {
    assert.ok(shapes.length > 0, name);
    const m = mergePart({ slot: "extras", id: name, shapes }, 2);
    assert.ok(m.indices.every((i) => i < m.positions.length / 3), name);
    if (name === "crate" || name === "button") { // footprint must not exceed the collision half-extent
      let maxX = 0; for (const s of shapes) { const b = shapeBounds(s); maxX = Math.max(maxX, Math.abs(b.min[0]), Math.abs(b.max[0]), Math.abs(b.min[2]), Math.abs(b.max[2])); }
      assert.ok(maxX <= reach + 1e-6, `${name} half-extent ${maxX} > ${reach}`);
    }
  }
});

test("geometry budgets: triangles per fully-loaded robot and draw calls", () => {
  const BUDGET = { 1: 8000, 2: 18000, 3: 40000 } as const; // triangles; measured 6.7k / 15.7k / 33.5k at the time of writing
  const full = BPS.find((b) => b.chassis === "armored" && b.drive === "wheels")!;
  for (const l of [1, 2, 3] as const) {
    let tris = 0, calls = 0;
    for (const p of sculptRobot(full, l)) { const { fixed, groups } = splitAnimated(p); for (const q of [fixed, ...groups.map((g) => g.part)]) { if (!q.shapes.length) continue; tris += mergePart(q, l).indices.length / 3; calls++; } }
    assert.ok(tris <= BUDGET[l], `level ${l}: ${tris} triangles over budget ${BUDGET[l]}`);
    assert.ok(calls <= 16, `level ${l}: ${calls} draw calls`);
  }
});

test("stairs rise to full height across their footprint, conveyors and flipped wedges are valid", () => {
  assert.ok(signedVolume(buildShape({ type: "wedge", size: [2, 2, 2], flip: true }, DETAIL[2])) > 0);
  const st = props.stairShapes(6, 4, 8, 10);
  let top = 0, minX = 1e9, maxX = -1e9, maxZ = 0;
  for (const s of st) { const b = shapeBounds(s); if (s.shape.type === "box") { top = Math.max(top, b.max[1]); } minX = Math.min(minX, b.min[0]); maxX = Math.max(maxX, b.max[0]); maxZ = Math.max(maxZ, Math.abs(b.min[2]), Math.abs(b.max[2])); }
  assert.ok(Math.abs(top - 8) < 0.1, `top tread at ${top}`);
  assert.ok(minX >= -3.05 && maxX <= 3.05 && maxZ <= 2.05, "within the sim's stair footprint");
  const lastTread = st.filter((s) => s.shape.type === "box").at(-1)!; assert.ok(lastTread.at[0] > 0, "highest tread is toward +x");
  const cv = props.conveyorShapes(3, 8); const m = mergePart({ slot: "extras", id: "c", shapes: cv }, 2); assert.ok(m.indices.length > 0);
  for (const s of cv) { const b = shapeBounds(s); assert.ok(b.max[0] <= 1.55 && b.min[0] >= -1.55 && b.max[2] <= 4.05 && b.min[2] >= -4.05); }
});

import { EXPLODE, PLATFORM_R, workshopShapes } from "../src/game/geometry/workshop";
test("workshop environment is valid, cheap, and keeps the platform clear for the robot", () => {
  const sh = workshopShapes();
  const m = mergePart({ slot: "extras", id: "w", shapes: sh }, 2);
  assert.ok(m.indices.every((i) => i < m.positions.length / 3));
  assert.ok(m.indices.length / 3 < 12000, `workshop triangles ${m.indices.length / 3}`);
  for (const s of sh) { // nothing solid stands inside the platform above the floor except flat markings
    const b = shapeBounds(s); const tall = b.max[1] > 0.05, inside = Math.hypot(Math.min(Math.abs(b.min[0]), Math.abs(b.max[0])), Math.min(Math.abs(b.min[2]), Math.abs(b.max[2]))) < PLATFORM_R - 0.1 && b.min[0] * b.max[0] <= 0 && b.min[2] * b.max[2] <= 0;
    assert.ok(!(tall && inside), "an object towers over the robot's platform");
  }
  assert.deepEqual(Object.keys(EXPLODE).sort(), ["battery", "chassis", "cpu", "drive", "extras", "motor", "sensors"]);
});
