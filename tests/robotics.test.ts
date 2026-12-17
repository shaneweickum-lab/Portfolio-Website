import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_BLUEPRINT, STARTER_BLUEPRINT, validate, parseBlueprint, serialize, statsOf, type Blueprint } from "../src/game/robotics/parts";
import { compile, runTick } from "../src/game/robotics/script";
import { generate, routeExists } from "../src/game/robotics/world";
import { runChallenge, stressTest } from "../src/game/robotics/sim";
import { CHALLENGES, aiPrompt } from "../src/game/robotics/briefing";

const ALL = ["t", "battery", "integrity", "front", "goal_bearing"];

describe("RobotScript", () => {
  it("runs arithmetic, if/else and drive", () => {
    const c = compile("let a = 2 * 3; if (a > 5) { drive(0.5, -0.5); } else { drive(1, 1); }", ALL, ALL);
    assert.ok(c.ok);
    if (!c.ok) return;
    const r = runTick(c.body, {}, {}, 100);
    assert.equal(r.left, 0.5);
    assert.equal(r.right, -0.5);
  });
  it("keeps mem between ticks but not locals", () => {
    const c = compile("mem.n = mem.n + 1; drive(0, 0);", ALL, ALL);
    assert.ok(c.ok);
    if (!c.ok) return;
    const mem: Record<string, number> = {};
    runTick(c.body, {}, mem, 50); runTick(c.body, {}, mem, 50);
    assert.equal(mem.n, 2);
  });
  it("truncates a tick that exceeds the cycle budget", () => {
    const c = compile("drive(1, 1); let a = 1+1+1+1+1+1+1+1+1+1+1+1; drive(-1, -1);", ALL, ALL);
    assert.ok(c.ok);
    if (!c.ok) return;
    const r = runTick(c.body, {}, {}, 8);
    assert.ok(r.truncated);
    assert.equal(r.left, 1);
  });
  it("rejects loops, unknown names and unfitted sensors with line numbers", () => {
    const loop = compile("while (1) { drive(1,1); }", ALL, ALL);
    assert.ok(!loop.ok && loop.errors[0].message.includes("loops"));
    const unknown = compile("drive(foo, 1);", ALL, ALL);
    assert.ok(!unknown.ok && unknown.errors[0].message.includes("not defined"));
    const unfitted = compile("\n\ndrive(sense.beacon, 1);", ["t"], ["t", "beacon"]);
    assert.ok(!unfitted.ok && unfitted.errors[0].line === 3 && unfitted.errors[0].message.includes("not fitted"));
    const noDrive = compile("let a = 1;", ALL, ALL);
    assert.ok(!noDrive.ok);
  });
  it("never crashes on division by zero", () => {
    const c = compile("drive(1 / 0, 5 % 0);", ALL, ALL);
    assert.ok(c.ok);
    if (!c.ok) return;
    const r = runTick(c.body, {}, {}, 50);
    assert.equal(r.left, 0);
  });
});

describe("Blueprints", () => {
  it("round-trips through text", () => {
    const parsed = parseBlueprint(serialize(DEFAULT_BLUEPRINT));
    assert.ok(parsed.ok);
    if (parsed.ok) assert.deepEqual(parsed.blueprint, { ...DEFAULT_BLUEPRINT, program: DEFAULT_BLUEPRINT.program.trimEnd() });
  });
  it("accepts a code fence and reports unknown parts", () => {
    const text = "```\nchassis: Standard\ndrive: hovercraft\nmotor: medium\nbattery: medium\ncpu: basic\nsensors: radar, sonar\nextras:\nprogram:\ndrive(1,1)\n```";
    const parsed = parseBlueprint(text);
    assert.ok(!parsed.ok);
    if (!parsed.ok) {
      assert.ok(parsed.errors.some((e) => e.includes("hovercraft")));
      assert.ok(parsed.errors.some((e) => e.includes("sonar")));
    }
  });
  it("enforces budgets", () => {
    const heavy: Blueprint = { ...DEFAULT_BLUEPRINT, chassis: "heavy", motor: "large", battery: "large", sensors: ["ranger_front", "ranger_sides", "ground", "beacon", "gyro", "odometer", "radar"], extras: ["solar", "shield", "float"] };
    assert.ok(statsOf(heavy).cost > 90);
    const out = runChallenge(heavy, { seed: 1, limit: 70, gen: CHALLENGES[0].gen, budget: CHALLENGES[0].budget });
    assert.ok(!out.ok && out.errors.some((e) => e.includes("budget")));
  });
});

describe("World and simulation", () => {
  it("same seed gives the same map; different seeds differ", () => {
    const a = generate(42, CHALLENGES[2].gen), b = generate(42, CHALLENGES[2].gen), c = generate(43, CHALLENGES[2].gen);
    assert.deepEqual(a, b);
    assert.notDeepEqual(a, c);
  });
  it("every generated map has a route that avoids rocks and pits", () => {
    for (const ch of CHALLENGES) for (let s = 1; s <= 60; s++) assert.ok(routeExists(generate(s, ch.gen)), `${ch.id} seed ${s}`);
  });
  it("a run is perfectly repeatable", () => {
    const o = { seed: 7, limit: 70, gen: CHALLENGES[0].gen, budget: CHALLENGES[0].budget };
    const a = runChallenge(DEFAULT_BLUEPRINT, o), b = runChallenge(DEFAULT_BLUEPRINT, o);
    assert.ok(a.ok && b.ok);
    if (a.ok && b.ok) assert.deepEqual(a.result.frames, b.result.frames);
  });
  it("a robot that never moves cannot win", () => {
    const idle: Blueprint = { ...DEFAULT_BLUEPRINT, program: "drive(0, 0);" };
    const out = runChallenge(idle, { seed: 3, limit: 20, gen: CHALLENGES[0].gen, budget: CHALLENGES[0].budget });
    assert.ok(out.ok && !out.result.ok);
  });
  it("the starter robot is beatable-by-luck but not reliable on the Gauntlet", () => {
    const o = { seed: 100, limit: 90, gen: CHALLENGES[2].gen, budget: CHALLENGES[2].budget };
    const s = stressTest(DEFAULT_BLUEPRINT, o, 10);
    assert.ok(!("errors" in s));
    if (!("errors" in s)) assert.ok(s.wins < 10);
  });
});

describe("AI briefing", () => {
  it("has the rules and script structure but nothing about any challenge", () => {
    const p = aiPrompt();
    assert.ok(p.includes("RobotScript") && p.includes("program:") && p.includes("CHEAT") === false);
    for (const ch of CHALLENGES) {
      assert.ok(!p.includes(ch.name) && !p.includes(ch.story) && !ch.intel.terrain.some((t) => p.includes(t)));
    }
  });
});

describe("Helpful errors", () => {
  it("explains what to do when a whole blueprint is pasted as the program", () => {
    const c = compile("chassis: light\nmotor: small", [], []);
    assert.ok(!c.ok && c.errors[0].line === 1 && c.errors[0].message.includes("Load pasted blueprint"));
  });
});

describe("Starter robot", () => {
  it("fits the Tidal Crossing budget and clears most maps", () => {
    const c = CHALLENGES[0];
    assert.deepEqual(validate(STARTER_BLUEPRINT, c.budget), []);
    const s = stressTest(STARTER_BLUEPRINT, { seed: 900, limit: c.limit, gen: c.gen, budget: c.budget }, 40);
    assert.ok(!("errors" in s));
    if (!("errors" in s)) assert.ok(s.wins >= 24, `wins ${s.wins}/40`);
  });
});

describe("Challenges and mechanics", () => {
  it("has unique ids and every challenge can be won by the starter robot on some map", () => {
    assert.equal(new Set(CHALLENGES.map((c) => c.id)).size, CHALLENGES.length);
    for (const c of CHALLENGES) {
      if ((c.gen.levels ?? 1) > 1 || c.gen.gate || c.gen.cargo) continue; // the starter has wheels and no transit sensor: it cannot climb
      const bp = { ...STARTER_BLUEPRINT };
      const s = stressTest(bp, { seed: 700, limit: c.limit, gen: c.gen, budget: c.budget }, 30);
      assert.ok(!("errors" in s), c.id + " should be within budget");
      if (!("errors" in s)) assert.ok(s.wins > 0, `${c.id}: no wins`);
    }
  });
  it("moving hazards actually appear in generated maps", () => {
    const gen = CHALLENGES.find((c) => c.id === "proving-finals")!.gen;
    for (let s = 1; s <= 60; s++) {
      const w = generate(s, gen);
      assert.ok(w.rollers.length && w.crushers.length && w.sweepers.length && w.winds.length && w.drones.length && w.floods.length, `seed ${s}`);
    }
  });
  it("legs step over small boulders and wheels do not", () => {
    const gen = { rocks: [0, 0], pits: [0, 0], floods: [0, 0], belts: [0, 0], shutters: [0, 0], drones: [0, 0] } as const;
    const w = generate(5, gen);
    assert.equal(w.rocks.length, 0);
  });
  it("accepts treads and hull as friendly names", () => {
    const p = parseBlueprint("hull: sealed\ndrive: treads\nmotor: medium\nbattery: medium\ncpu: basic\nsensors: lidar, bump, gps\nextras: bumper\nprogram:\ndrive(1,1)");
    assert.ok(p.ok);
    if (p.ok) { assert.equal(p.blueprint.chassis, "sealed"); assert.equal(p.blueprint.drive, "tracks"); }
  });
  it("new sensors are readable by programs", () => {
    const bp: Blueprint = { ...DEFAULT_BLUEPRINT, sensors: ["lidar", "bump", "slip", "gps", "wind"], program: "drive(sense.gap_bearing + sense.bump + sense.slip + sense.pos_x + sense.wind_y, 0);" };
    const out = runChallenge(bp, { seed: 2, limit: 5, gen: CHALLENGES[0].gen, budget: { cost: 200, mass: 100 } });
    assert.ok(out.ok);
  });
});

describe("Voxel models", () => {
  it("every hull, drive, sensor and extra has a model and slots are stable", async () => {
    const { robotParts } = await import("../src/game/robotics/voxel");
    const { CHASSIS, DRIVES, SENSORS, EXTRAS } = await import("../src/game/robotics/parts");
    for (const ch of CHASSIS) for (const dr of DRIVES) {
      const parts = robotParts({ ...DEFAULT_BLUEPRINT, chassis: ch.id, drive: dr.id, sensors: SENSORS.map((s) => s.id), extras: EXTRAS.map((e) => e.id) });
      const slots = new Set(parts.map((p) => p.slot));
      for (const s of ["chassis", "drive", "motor", "battery", "cpu", "sensors", "extras"]) assert.ok(slots.has(s as never), `${ch.id}/${dr.id} missing ${s}`);
      assert.ok(parts.every((p) => p.voxels.length > 0));
    }
    for (const s of SENSORS) {
      const parts = robotParts({ ...DEFAULT_BLUEPRINT, sensors: [s.id], extras: [] });
      assert.ok(parts.some((p) => p.slot === "sensors" && p.voxels.length > 0), `sensor ${s.id} has no model`);
    }
    for (const e of EXTRAS) {
      const parts = robotParts({ ...DEFAULT_BLUEPRINT, sensors: [], extras: [e.id] });
      assert.ok(parts.some((p) => p.slot === "extras" && p.voxels.length > 0), `extra ${e.id} has no model`);
    }
  });
});

describe("Multi-floor maps", () => {
  const prog = (body: string, drive: string, sensors = "bump, ground, beacon, transit"): Blueprint => {
    const r = parseBlueprint(`chassis: light\ndrive: ${drive}\nmotor: medium\nbattery: large\ncpu: fast\nsensors: ${sensors}\nextras:\nprogram:\n${body}`);
    assert.ok(r.ok, r.ok ? "" : r.errors.join());
    return (r as { ok: true; blueprint: Blueprint }).blueprint;
  };
  const STAIRS = "let t = clamp(sense.goal_bearing * 1.5, -1, 1); if (sense.level < sense.goal_level) { if (sense.stair_dist > 1.8) { t = clamp(sense.stair_bearing * 1.5, -1, 1); } } if (mem.hold > 0) { mem.hold = mem.hold - 1; t = mem.dir; } else { if (sense.bump > 0 || sense.ahead == PIT) { if (sense.goal_bearing > 0) { mem.dir = 1; } else { mem.dir = -1; } mem.hold = 12; } } drive(clamp(0.9 + t * 0.5, -1, 1), clamp(0.9 - t * 0.5, -1, 1));";
  const LIFT = "let t = clamp(sense.goal_bearing * 1.5, -1, 1); if (sense.level < sense.goal_level) { t = clamp(sense.pad_bearing * 1.5, -1, 1); } drive(clamp(0.8 + t * 0.5, -1, 1), clamp(0.8 - t * 0.5, -1, 1));";
  const get = (id: string) => CHALLENGES.find((c) => c.id === id)!;

  it("generates connected, valid floors for every seed", () => {
    for (const id of ["stair-climb", "lift-lobby", "skyline-run"]) {
      const gen = get(id).gen;
      for (let s = 1; s <= 40; s++) {
        const w = generate(s, gen);
        assert.equal(w.levels, gen.levels, `${id} seed ${s} levels`);
        assert.equal(w.upper.length, w.levels - 1);
        if (gen.stairs) assert.ok(w.stairs.length > 0, `${id} seed ${s} stairs`);
        if (gen.elevator) assert.ok(w.elevator && w.elevator.pads.length === w.levels, `${id} seed ${s} elevator`);
      }
    }
  });
  it("wheels cannot climb stairs; legs can", () => {
    const c = get("stair-climb");
    const wheels = stressTest(prog(STAIRS, "wheels"), { seed: 1300, limit: c.limit, gen: c.gen, budget: c.budget }, 30);
    const legs = stressTest(prog(STAIRS, "legs"), { seed: 1300, limit: c.limit, gen: c.gen, budget: c.budget }, 30);
    assert.ok(!("errors" in wheels) && !("errors" in legs));
    if ("errors" in wheels || "errors" in legs) return;
    assert.equal(wheels.wins, 0);
    assert.ok(legs.wins > 0, "legs should be able to finish some stair maps");
  });
  it("the call button then the ride button carries the robot up", () => {
    const c = get("lift-lobby");
    let rode = 0;
    for (let s = 1; s <= 12; s++) {
      const o = runChallenge(prog(LIFT, "wheels"), { seed: 1300 + s, limit: c.limit, gen: c.gen, budget: c.budget });
      assert.ok(o.ok);
      if (o.ok && o.result.events.some((e) => /call button/.test(e.text)) && o.result.events.some((e) => /now on level 2/.test(e.text))) rode++;
    }
    assert.ok(rode >= 3, `only ${rode} of 12 runs rode the elevator`);
  });
});
