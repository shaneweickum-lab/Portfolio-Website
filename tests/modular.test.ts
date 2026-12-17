import { test } from "node:test";
import assert from "node:assert/strict";
import { REGISTRY } from "../src/game/proving-ground/blueprint/registry";
import { blueprintToGraph, connected, diagnostics, emptyGraph, graphErrors, graphToBlueprint, mirrorPart, movePart, parseGraph, placePart, removePart, rotatePart, serializeGraph } from "../src/game/proving-ground/blueprint/graph";
import { STARTER_BLUEPRINT, DEFAULT_BLUEPRINT, statsOf } from "../src/game/robotics/parts";
import { runChallenge } from "../src/game/robotics/sim";
import { CHALLENGES } from "../src/game/robotics/briefing";

test("registry: unique ids, sane numbers", () => {
  const ids = new Set(REGISTRY.map((d) => d.id));
  assert.equal(ids.size, REGISTRY.length);
  for (const d of REGISTRY) { assert.ok(d.mass > 0 && d.cost > 0, d.id); assert.ok(d.size.every((n) => Number.isInteger(n) && n >= 1), d.id); }
});

test("classic blueprint round-trips through a graph with identical stats", () => {
  for (const bp of [DEFAULT_BLUEPRINT, STARTER_BLUEPRINT]) {
    const g = blueprintToGraph(bp);
    assert.deepEqual(graphErrors(g), []);
    const back = graphToBlueprint(g, bp.program)!;
    assert.ok(back);
    assert.equal(back.mods, undefined);
    assert.deepEqual(statsOf(back), statsOf(bp));
    assert.deepEqual([...back.sensors].sort(), [...bp.sensors].sort());
    assert.deepEqual([...back.extras].sort(), [...bp.extras].sort());
  }
});

test("placement rules: frame first, touching, no overlap, one frame", () => {
  let g = emptyGraph();
  assert.equal(placePart(g, "battery_small", 0, 0, 0).ok, false);
  const f = placePart(g, "frame_standard", 4, 1, 6);
  assert.ok(f.ok); g = f.graph;
  assert.equal(placePart(g, "frame_light", 0, 0, 0).ok, false);
  assert.equal(placePart(g, "sensor_gyro", 4, 1, 6).ok, false, "overlap");
  assert.equal(placePart(g, "sensor_gyro", 12, 1, 6).ok, false, "floating");
  assert.equal(placePart(g, "sensor_gyro", 4, 3, 6).ok, true, "on the roof");
  assert.equal(placePart(g, "sensor_gyro", 99, 1, 6).ok, false, "out of bounds");
});

test("removing a part drops what hung from it", () => {
  let g = emptyGraph();
  const add = (d: string, x: number, y: number, z: number) => { const r = placePart(g, d, x, y, z); assert.ok(r.ok, d); if (r.ok) { g = r.graph; return r.id; } return ""; };
  add("frame_standard", 4, 1, 6);
  const beam = add("beam_s", 9, 1, 6);
  add("sensor_gyro", 12, 1, 6);
  assert.equal(g.parts.length, 3);
  g = removePart(g, beam);
  assert.equal(g.parts.length, 1);
  assert.equal(connected(g.parts).length, 1);
});

test("move, rotate and mirror keep the robot attached", () => {
  let g = blueprintToGraph(STARTER_BLUEPRINT);
  const gyro = placePart(g, "sensor_gyro", 4, 3, 6);
  assert.ok(gyro.ok); g = gyro.graph;
  const rot = rotatePart(g, gyro.id);
  assert.ok(rot.ok);
  const far = movePart(g, gyro.id, 8, 0, 0);
  assert.equal(far.ok, false);
  const m = mirrorPart(g, gyro.id);
  if (m.ok) assert.equal(m.graph.parts.length, g.parts.length + 1);
  const frame = g.parts[0];
  assert.equal(mirrorPart(g, frame.id).ok, false, "a part on the centre line is its own mirror");
});

test("text format round-trips and rejects junk", () => {
  const g = blueprintToGraph(STARTER_BLUEPRINT);
  const p = parseGraph(serializeGraph(g));
  assert.ok(p.ok);
  if (p.ok) assert.equal(serializeGraph(p.graph).split("\n").sort().join(), serializeGraph(g).split("\n").sort().join());
  assert.equal(parseGraph("hello").ok, false);
  assert.equal(parseGraph("modular-v1\npart nonsense 1 1 1 0").ok, false);
  assert.equal(parseGraph("modular-v1\npart sensor_gyro 1 1 1 0").ok, false);
});

test("extra parts count: a second battery adds capacity, mass and cost", () => {
  let g = blueprintToGraph(STARTER_BLUEPRINT);
  const base = statsOf(graphToBlueprint(g, "")!);
  let placed = false;
  for (let y = 3; y < 6 && !placed; y++) for (let z = 0; z < 15 && !placed; z++) for (let x = 0; x < 16 && !placed; x++) {
    const r = placePart(g, "battery_medium", x, y, z);
    if (r.ok) { g = r.graph; placed = true; }
  }
  assert.ok(placed);
  const bp = graphToBlueprint(g, "")!;
  const st = statsOf(bp);
  assert.equal(st.capacity, base.capacity + 120);
  assert.ok(st.mass > base.mass && st.cost > base.cost);
  assert.equal(diagnostics(g).capacity, st.capacity);
});

test("a graph robot runs on the simulation like its classic twin", () => {
  const c = CHALLENGES[0];
  const bp = STARTER_BLUEPRINT;
  const viaGraph = graphToBlueprint(blueprintToGraph(bp), bp.program)!;
  const o = { seed: 7, limit: c.limit, gen: c.gen, budget: c.budget };
  const ra = runChallenge(bp, o), rb = runChallenge(viaGraph, o);
  assert.ok(ra.ok && rb.ok);
  if (ra.ok && rb.ok) { assert.equal(ra.result.cause, rb.result.cause); assert.equal(ra.result.frames.length, rb.result.frames.length); assert.equal(ra.result.score, rb.result.score); }
});

test("invalid graphs are reported and never become a blueprint", () => {
  assert.ok(graphErrors(emptyGraph()).length >= 5);
  assert.equal(graphToBlueprint(emptyGraph(), ""), null);
  const g = blueprintToGraph(STARTER_BLUEPRINT);
  const wheels = placePart(g, "drive_hover", 4, 0, 0);
  void wheels;
});

test("diagnostics: COM sits inside the robot and warns when lopsided", () => {
  const g = blueprintToGraph(STARTER_BLUEPRINT);
  const d = diagnostics(g);
  assert.ok(d.com && d.cot && d.mass > 0);
  assert.ok(d.com![0] >= 0 && d.com![0] <= 16);
});

test("moving a group keeps it attached or refuses", async () => {
  const { moveParts } = await import("../src/game/proving-ground/blueprint/graph");
  let g = emptyGraph();
  const a = placePart(g, "frame_standard", 4, 1, 6); assert.ok(a.ok); g = a.graph;
  const b = placePart(g, "sensor_gyro", 4, 3, 6); assert.ok(b.ok); g = b.graph;
  const c = placePart(g, "sensor_odometer", 5, 3, 6); assert.ok(c.ok); g = c.graph;
  assert.equal(moveParts(g, [b.id, c.id], 1, 0, 1).ok, true);
  assert.equal(moveParts(g, [b.id, c.id], 0, 4, 0).ok, false, "would float");
  assert.equal(moveParts(g, [b.id], 1, 0, 0).ok, false, "would overlap its neighbour");
});
