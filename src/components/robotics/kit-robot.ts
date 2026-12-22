"use client";

/**
 * The robot built from the real hardware models. Each chassis carries its own mounting points (the named nodes in the
 * model files), so wheels, motors, boards and sensors are placed from the files rather than by eye wherever the files
 * say where things go. Light chassis: placed by hand from its plate dimensions (the file has no anchors).
 * Positions are in metres in the chassis frame (+x forward, +y up, +z right); the whole robot is scaled once.
 */
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { HULL_SCALE, MODELS, MODEL_BASE, UNITS_PER_METRE, type ModelId } from "@/game/proving-ground/models";
import type { Blueprint } from "@/game/robotics/parts";
import type { Slot } from "@/game/robotics/voxel";
import type { Quality } from "@/game/proving-ground/quality";
import { RENDER_SETTINGS } from "@/game/proving-ground/quality";

const cache = new Map<ModelId, Promise<THREE.Object3D>>();
const loaded = new Map<ModelId, THREE.Object3D>();

export function loadModel(id: ModelId): Promise<THREE.Object3D> {
  let p = cache.get(id);
  if (!p) {
    p = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(MODEL_BASE + MODELS[id].file).then((g) => {
      // Z-up CAD export: rotate so up is +y and the front (+x) stays the front.
      if (MODELS[id].up === "z") g.scene.rotation.x = -Math.PI / 2;
      g.scene.updateMatrixWorld(true);
      loaded.set(id, g.scene);
      return g.scene;
    });
    p.catch(() => cache.delete(id));
    cache.set(id, p);
  }
  return p;
}

type ChassisId = "chassis" | "mediumChassis" | "heavyChassis";
/** Light hull: the Light plates. Standard and Sealed: the Medium frame. Heavy and Armored: the Heavy frame. */
export const chassisFor = (hull: string): ChassisId => (hull === "light" ? "chassis" : hull === "heavy" || hull === "armored" ? "heavyChassis" : "mediumChassis");

/** Whether the real-hardware robot is used for this blueprint: any wheeled build. Treads, legs and hover pads still use the voxel robot. */
export function kitApplies(bp: Blueprint): boolean { return bp.drive === "wheels"; }
/** The model for each battery size: the AA holder for Small, the latched packs for Medium and Large. */
export const batteryFor = (battery: string): ModelId => (battery === "large" ? "batteryLarge" : battery === "medium" ? "batteryMedium" : "battery");
/** Hulls that share a chassis model are told apart by a tint. */
const HULL_TINT: Record<string, number> = { light: 0xffffff, standard: 0xffffff, heavy: 0xffffff, sealed: 0xa6e6e1, armored: 0x8d9199 };

const wanted = (bp: Blueprint) => {
  const ids: ModelId[] = [chassisFor(bp.chassis), "wheel", "motor", "ultrasonic"];
  if (bp.sensors.includes("gyro")) ids.push("imu");
  if (bp.sensors.includes("lidar")) ids.push("lidar");
  if (bp.sensors.includes("odometer")) ids.push("encoder");
  if (bp.extras.includes("grabber")) ids.push("arm");
  if (bp.chassis === "standard" || bp.chassis === "sealed") ids.push("harness");
  return ids;
};
/** The heavy boards only where the device is trusted to draw them (everything above the lowest quality). */
export const heavyOk = (quality: Quality) => RENDER_SETTINGS[quality].pbr;
export function kitIds(bp: Blueprint, quality: Quality, light = false): ModelId[] {
  const ids = wanted(bp);
  if (heavyOk(quality) && !light) ids.push("uno", batteryFor(bp.battery));
  return ids;
}
export function kitReady(bp: Blueprint, quality: Quality, light = false): boolean { return kitApplies(bp) && kitIds(bp, quality, light).every((i) => loaded.has(i)); }
export function loadKit(bp: Blueprint, quality: Quality, light = false): Promise<unknown> { return Promise.all(kitIds(bp, quality, light).map(loadModel)); }
export const roomReady = () => loaded.has("workshop");
export const loadRoom = () => loadModel("workshop");
/** The workshop room, scaled so its assembly platform matches the workbench platform, with the platform centre at the origin. */
export function buildRoom(): THREE.Object3D {
  const src = loaded.get("workshop")!.clone(true);
  const platform = src.getObjectByName("PLATFORM_CENTER");
  const k = 2.4; // metres to scene units: the 0.75 m platform radius becomes about 1.8 units
  const wrap = new THREE.Group(); wrap.add(src); wrap.scale.setScalar(k);
  if (platform) { const c = platform.getWorldPosition(new THREE.Vector3()); src.position.sub(c); }
  return wrap;
}

const flatten = (src: THREE.Object3D, slot: Slot): THREE.Group => {
  // Each model becomes one holder of plain meshes with their transforms baked in, so the workshop can click, fade
  // and explode it like any other part. Geometry is shared with the cache; materials are cloned per holder.
  const holder = new THREE.Group();
  src.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(src.matrixWorld).invert();
  const mats = new Map<THREE.Material, THREE.Material>();
  src.traverse((n) => {
    const m = n as THREE.Mesh;
    if (!m.isMesh) return;
    let mat = mats.get(m.material as THREE.Material);
    if (!mat) { mat = (m.material as THREE.Material).clone(); mats.set(m.material as THREE.Material, mat); }
    const c = new THREE.Mesh(m.geometry, mat);
    c.matrixAutoUpdate = false;
    c.matrix.multiplyMatrices(inv, m.matrixWorld);
    c.userData.slot = slot;
    holder.add(c);
  });
  return holder;
};
const at = (root: THREE.Object3D, name: string): { p: THREE.Vector3; q: THREE.Quaternion } | null => {
  const o = root.getObjectByName(name);
  return o ? { p: o.getWorldPosition(new THREE.Vector3()), q: o.getWorldQuaternion(new THREE.Quaternion()) } : null;
};
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export interface KitAnim { obj: THREE.Object3D; side: "l" | "r"; spin: number }

interface Layout {
  K: number;
  motors: { P: THREE.Vector3; Q: THREE.Quaternion; s: 1 | -1 }[]; // motor origin and orientation; s = side (+1 right)
  axleY: number; lift: number;
  ranger: THREE.Vector3; sides: [THREE.Vector3, THREE.Vector3];
  uno: THREE.Vector3; battery: THREE.Vector3; imu: THREE.Vector3; encoder: THREE.Vector3; lidar: THREE.Vector3; arm: THREE.Vector3;
}

const R = 0.0325; // wheel radius
const PACK_H = 0.049; // height of the Medium and Large packs
/** The packs are too tall to go under a deck, so they stand in the battery position with the Uno and lidar on the lid. */
function layoutFor(bp: Blueprint, chassis: ChassisId): Layout {
  const L = baseLayout(bp, chassis);
  if (batteryFor(bp.battery) === "battery") return L;
  if (chassis === "chassis") { L.battery = V(-0.06, L.uno.y, 0); L.imu.set(0.03, L.imu.y, 0.05); }
  else if (chassis === "mediumChassis") L.imu.x = 0.02;
  else if (bp.battery === "large") L.battery.z = 0; // spans both bays
  L.uno.set(L.battery.x, L.battery.y + PACK_H + 0.0015, L.battery.z);
  if (chassis === "chassis") L.lidar.set(L.battery.x, L.uno.y + 0.03, 0);
  return L;
}
function baseLayout(bp: Blueprint, chassis: ChassisId): Layout {
  const K = UNITS_PER_METRE * (HULL_SCALE[bp.chassis] ?? 0.5);
  const motor = loaded.get("motor")!;
  const mw = at(motor, "MOUNT_WHEEL")!.p;
  if (chassis === "chassis") {
    // Light plates (no anchors in the file): axles 80 mm fore and aft, mid-rail height, motors on the rail faces.
    const LIFT = R - 0.015, motors: Layout["motors"] = [];
    for (const sx of [1, -1]) for (const s of [-1, 1] as const) {
      const xm = V(sx, 0, 0), zm = V(0, 0, -s), ym = new THREE.Vector3().crossVectors(zm, xm);
      const Q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(xm, ym, zm));
      motors.push({ P: V(sx * 0.08 - sx * mw.x, R, s * 0.08), Q, s });
    }
    const deck = 0.0275 + LIFT;
    return { K, motors, axleY: R, lift: LIFT, ranger: V(0.116, LIFT + 0.02, 0), sides: [V(0.06, LIFT + 0.02, -0.082), V(0.06, LIFT + 0.02, 0.082)],
      uno: V(-0.005, deck, 0), battery: V(0, LIFT + 0.003, 0), imu: V(-0.052, deck, 0.04), encoder: V(0.058, deck, -0.04), lidar: V(0.0, deck + 0.03, 0), arm: V(0.07, deck, 0) };
  }
  const c = loaded.get(chassis)!;
  if (chassis === "mediumChassis") {
    const motors: Layout["motors"] = [];
    for (const n of ["MOTOR_LEFT_FRONT", "MOTOR_LEFT_REAR", "MOTOR_RIGHT_FRONT", "MOTOR_RIGHT_REAR"]) { const a = at(c, n)!; motors.push({ P: a.p, Q: a.q, s: n.includes("RIGHT") ? 1 : -1 }); }
    const lift = R - 0.036;
    const top = 0.055 + lift;
    return { K, motors, axleY: 0.036, lift, ranger: at(c, "MOUNT_FRONT_CENTER")!.p.add(V(0, lift, 0)), sides: [at(c, "SENSOR_FRONT_L")!.p.add(V(0, lift, 0)), at(c, "SENSOR_FRONT_R")!.p.add(V(0, lift, 0))],
      uno: V(-0.095, top, 0), battery: at(c, "BATTERY_TRAY_ORIGIN")!.p.add(V(0, lift, 0)), imu: V(-0.02, top, 0.075), encoder: V(0.06, top, -0.075), lidar: V(0.085, top + 0.02, 0), arm: V(0, top, 0) };
  }
  // Heavy frame: wheels on the drive-module points (the file is built for tracks; there is no wheel mount).
  const motors: Layout["motors"] = [];
  for (const sx of [1, -1]) for (const s of [-1, 1] as const) {
    const xm = V(sx, 0, 0), zm = V(0, 0, -s), ym = new THREE.Vector3().crossVectors(zm, xm);
    const Q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(xm, ym, zm));
    motors.push({ P: V(sx * 0.113 - sx * mw.x, 0.042, s * (0.158 + mw.z)), Q, s });
  }
  const lift = R - 0.042, top = 0.086 + lift;
  return { K, motors, axleY: 0.042, lift, ranger: at(c, "MOUNT_FRONT_CENTER")!.p.add(V(0, lift, 0)), sides: [at(c, "MOUNT_FRONT_L")!.p.add(V(0, lift, 0)), at(c, "MOUNT_FRONT_R")!.p.add(V(0, lift, 0))],
    uno: V(-0.1, top, 0), battery: at(c, "BATTERY_LEFT_BAY")!.p.add(V(0, lift, 0)), imu: V(-0.18, top, 0.09), encoder: V(0.02, top, -0.09), lidar: V(0.0, top + 0.02, 0), arm: at(c, "ATTACH_MANIPULATOR_ROOT")!.p.add(V(0, lift, 0)) };
}

/** Builds the kit robot. Same shape of result as buildRobot, with wheel spinners in `wheels`. */
export function buildKit(bp: Blueprint, quality: Quality, light = false) {
  const chassisId = chassisFor(bp.chassis);
  const L = layoutFor(bp, chassisId);
  const group = new THREE.Group();
  const meshes: THREE.Mesh[] = [];
  const wheels: KitAnim[] = [];
  const bySlot = new Map<Slot, THREE.Mesh>();
  const rig = new THREE.Group(); rig.scale.setScalar(L.K); group.add(rig);
  const add = (holder: THREE.Object3D, parent: THREE.Object3D, slot: Slot) => {
    parent.add(holder);
    holder.traverse((n) => { if ((n as THREE.Mesh).isMesh) { meshes.push(n as THREE.Mesh); if (!bySlot.has(slot)) bySlot.set(slot, n as THREE.Mesh); } });
  };
  const get = (id: ModelId) => loaded.get(id)!;
  const place = (id: ModelId, slot: Slot, p: THREE.Vector3, yaw = 0) => { const h = flatten(get(id), slot); h.rotation.y = yaw; h.position.copy(p); add(h, rig, slot); return h; };

  // Chassis, lowered or raised so the tyres touch the floor, tinted per hull where hulls share a model.
  const chassis = flatten(get(chassisId), "chassis"); chassis.position.y = L.lift;
  const tint = new THREE.Color(HULL_TINT[bp.chassis] ?? 0xffffff);
  chassis.traverse((n) => { const m = (n as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined; if (m?.color && !m.userData.tinted) { m.color.multiply(tint); m.userData.tinted = true; } });
  add(chassis, rig, "chassis");
  if (loaded.has("harness") && (bp.chassis === "standard" || bp.chassis === "sealed")) { const h = flatten(get("harness"), "chassis"); h.position.y = L.lift; add(h, rig, "chassis"); }

  // Four wheels on four motors.
  const mw = at(get("motor"), "MOUNT_WHEEL")!.p;
  for (const m of L.motors) {
    const holder = flatten(get("motor"), "motor");
    holder.quaternion.copy(m.Q); holder.position.set(m.P.x, chassisId === "chassis" ? L.axleY : m.P.y + L.lift, m.P.z);
    add(holder, rig, "motor");
    const mount = mw.clone().applyQuaternion(m.Q).add(holder.position);
    const spinner = new THREE.Group(); spinner.position.copy(mount);
    const inner = flatten(get("wheel"), "drive"); inner.quaternion.copy(m.Q);
    spinner.add(inner); add(inner, spinner, "drive"); rig.add(spinner);
    wheels.push({ obj: spinner, side: m.s < 0 ? "l" : "r", spin: 0.3 / (R * L.K) });
  }

  // Sensors.
  if (bp.sensors.includes("ranger_front")) place("ultrasonic", "sensors", L.ranger, 0);
  if (bp.sensors.includes("ranger_sides")) { place("ultrasonic", "sensors", L.sides[0], -0.7); place("ultrasonic", "sensors", L.sides[1], 0.7); }
  const onTop = (id: ModelId, p: THREE.Vector3, slot: Slot) => { const box = new THREE.Box3().setFromObject(get(id)); const c = box.getCenter(new THREE.Vector3()); return place(id, slot, V(p.x - c.x, p.y - box.min.y, p.z - c.z)); };
  if (bp.sensors.includes("gyro") && loaded.has("imu")) onTop("imu", L.imu, "sensors");
  if (bp.sensors.includes("odometer") && loaded.has("encoder")) onTop("encoder", L.encoder, "sensors");
  if (bp.sensors.includes("lidar") && loaded.has("lidar")) onTop("lidar", L.lidar, "sensors");
  if (bp.extras.includes("grabber") && loaded.has("arm")) place("arm", "extras", L.arm);

  // Boards. Without the heavy models a box at the real size keeps the slot visible and clickable.
  const deckY = L.uno.y;
  if (loaded.has("uno")) onTop("uno", L.uno, "cpu");
  else { const m = new THREE.Mesh(new THREE.BoxGeometry(0.0686, 0.0016, 0.0534), new THREE.MeshStandardMaterial({ color: 0x1b6a8a, roughness: 0.6, metalness: 0.1 })); m.userData.slot = "cpu"; m.position.set(L.uno.x, deckY + 0.0008, L.uno.z); const h = new THREE.Group(); h.add(m); add(h, rig, "cpu"); }
  const pack = batteryFor(bp.battery);
  if (loaded.has(pack)) onTop(pack, L.battery, "battery");
  else { const size: [number, number, number] = pack === "battery" ? [0.09, 0.017, 0.062] : [0.1, PACK_H, pack === "batteryLarge" ? 0.152 : 0.092]; const m = new THREE.Mesh(new THREE.BoxGeometry(...size), new THREE.MeshStandardMaterial({ color: 0x23262b, roughness: 0.6, metalness: 0.1 })); m.userData.slot = "battery"; m.position.set(L.battery.x, L.battery.y + size[1] / 2, L.battery.z); const h = new THREE.Group(); h.add(m); add(h, rig, "battery"); }
  void light;
  if (quality && RENDER_SETTINGS[quality].shadows) meshes.forEach((m) => { m.castShadow = true; m.receiveShadow = true; });
  return { group, bySlot, meshes, wheels };
}
