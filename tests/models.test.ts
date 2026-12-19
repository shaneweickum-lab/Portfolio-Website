import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync, statSync } from "node:fs";
import { join } from "node:path";
import { KIT_SCALE, MODELS, MODEL_ORDER, UNITS_PER_METRE } from "../src/game/proving-ground/models";
import { ROBOT_R } from "../src/game/robotics/world";

const dir = join(process.cwd(), "public/models/proving-ground");
function glb(file: string) {
  const d = readFileSync(join(dir, file));
  assert.equal(d.readUInt32LE(0), 0x46546c67, "glTF magic");
  const n = d.readUInt32LE(12);
  return JSON.parse(d.subarray(20, 20 + n).toString("utf8")) as { nodes: { name?: string }[]; accessors: { min?: number[]; max?: number[] }[]; meshes: { primitives: { attributes: { POSITION: number } }[] }[] };
}

test("every registered model ships in public/ and parses", () => {
  for (const id of [...MODEL_ORDER, "workshop" as const]) {
    const f = join(dir, MODELS[id].file);
    assert.ok(existsSync(f), `${MODELS[id].file} missing`);
    assert.ok(statSync(f).size < 8 * 1024 * 1024, `${MODELS[id].file} is over 8 MB`);
    assert.ok(glb(MODELS[id].file).meshes.length > 0);
  }
});

test("the mounting points the kit builder relies on exist in the files", () => {
  const names = (id: keyof typeof MODELS) => glb(MODELS[id].file).nodes.map((n) => n.name);
  assert.ok(names("motor").includes("MOUNT_WHEEL"));
  assert.ok(names("wheel").includes("WHEEL_CENTER"));
  assert.ok(names("wheel").includes("MOUNT_MOTOR_SHAFT"));
  assert.ok(names("ultrasonic").includes("SENSOR_ACOUSTIC_ORIGIN"));
  assert.ok(names("imu").includes("IMU_SENSOR_FRAME"));
  assert.ok(names("workshop").includes("PLATFORM_CENTER"), "the room is positioned by its platform centre");
});

test("every chassis keeps the mounting points the kit builder reads", () => {
  const names = (f: string) => new Set(glb(f).nodes.map((n) => n.name));
  const medium = names(MODELS.mediumChassis.file);
  for (const n of ["MOTOR_LEFT_FRONT", "MOTOR_LEFT_REAR", "MOTOR_RIGHT_FRONT", "MOTOR_RIGHT_REAR", "MOUNT_FRONT_CENTER", "SENSOR_FRONT_L", "SENSOR_FRONT_R", "BATTERY_TRAY_ORIGIN", "ATTACH_MANIPULATOR_ROOT"]) assert.ok(medium.has(n), `Medium chassis lacks ${n}`);
  const heavy = names(MODELS.heavyChassis.file);
  for (const n of ["MOUNT_FRONT_CENTER", "MOUNT_FRONT_L", "MOUNT_FRONT_R", "BATTERY_LEFT_BAY", "ATTACH_MANIPULATOR_ROOT", "DRIVE_MODULE_LEFT_FRONT", "DRIVE_MODULE_RIGHT_REAR"]) assert.ok(heavy.has(n), `Heavy chassis lacks ${n}`);
});

test("the models are built to real dimensions (metres)", () => {
  const g = glb(MODELS.wheel.file);
  const ext = [0, 0, 0];
  for (const m of g.meshes) for (const p of m.primitives) {
    const a = g.accessors[p.attributes.POSITION];
    for (let i = 0; i < 3; i++) ext[i] = Math.max(ext[i], (a.max?.[i] ?? 0) - (a.min?.[i] ?? 0));
  }
  assert.ok(Math.abs(Math.max(...ext) - 0.065) < 0.002, "wheel is 65 mm across");
});

test("the kit, drawn at its display scale, fits the simulator's collision circle", () => {
  const halfLengthUnits = 0.13 * UNITS_PER_METRE * KIT_SCALE; // chassis half length 130 mm
  assert.ok(halfLengthUnits <= ROBOT_R + 0.1, `kit half length ${halfLengthUnits} vs ROBOT_R ${ROBOT_R}`);
});
