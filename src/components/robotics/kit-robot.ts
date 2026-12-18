"use client";

/**
 * The robot built from the real hardware models: a light chassis plate set, four traction wheels on four TT gear
 * motors, an Uno R3 on the deck, a 4 x AA holder between the plates and HC-SR04 sensors on the bulkhead.
 * Mounting points come from the nodes in the model files (MOUNT_WHEEL, SENSOR_ACOUSTIC_ORIGIN and so on).
 */
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { KIT_SCALE, MODELS, MODEL_BASE, UNITS_PER_METRE, type ModelId } from "@/game/proving-ground/models";
import type { Blueprint } from "@/game/robotics/parts";
import type { Slot } from "@/game/robotics/voxel";
import type { Quality } from "@/game/proving-ground/quality";
import { RENDER_SETTINGS } from "@/game/proving-ground/quality";

const cache = new Map<ModelId, Promise<THREE.Object3D>>();
const loaded = new Map<ModelId, THREE.Object3D>();

export function loadModel(id: ModelId): Promise<THREE.Object3D> {
  let p = cache.get(id);
  if (!p) {
    p = new GLTFLoader().loadAsync(MODEL_BASE + MODELS[id].file).then((g) => {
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

/** Whether the real-hardware robot is used for this blueprint: any wheeled build. Treads, legs and hover pads still use the voxel robot. */
export function kitApplies(bp: Blueprint): boolean { return bp.drive === "wheels"; }
/** The kit has one chassis model, so the other hulls are shown as the same plates in their own colour (the stats differ, the geometry does not). */
const HULL_TINT: Record<string, number> = { light: 0xffffff, standard: 0xc4d4e6, heavy: 0x8c9db2, sealed: 0xa6e6e1, armored: 0x8d9199 };
export function kitIds(quality: Quality): ModelId[] {
  const heavy = RENDER_SETTINGS[quality].pbr; // the heavy boards only where the device is trusted to draw them
  return (["chassis", "wheel", "motor", "ultrasonic", "imu"] as ModelId[]).concat(heavy ? ["uno", "battery"] : []);
}
export function kitReady(bp: Blueprint, quality: Quality): boolean { return kitApplies(bp) && kitIds(quality).every((i) => loaded.has(i)); }
export function loadKit(quality: Quality): Promise<unknown> { return Promise.all(kitIds(quality).map(loadModel)); }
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
const named = (root: THREE.Object3D, name: string): THREE.Vector3 => { const o = root.getObjectByName(name); return o ? o.getWorldPosition(new THREE.Vector3()) : new THREE.Vector3(); };

export interface KitAnim { obj: THREE.Object3D; side: "l" | "r"; spin: number }

/** Builds the kit robot. Same shape of result as buildRobot, with wheel spinners in `wheels`. */
export function buildKit(bp: Blueprint, quality: Quality) {
  const K = UNITS_PER_METRE * KIT_SCALE;
  const group = new THREE.Group();
  const meshes: THREE.Mesh[] = [];
  const wheels: KitAnim[] = [];
  const bySlot = new Map<Slot, THREE.Mesh>();
  const add = (holder: THREE.Group, parent: THREE.Object3D, slot: Slot) => {
    parent.add(holder);
    holder.traverse((n) => { if ((n as THREE.Mesh).isMesh) { meshes.push(n as THREE.Mesh); if (!bySlot.has(slot)) bySlot.set(slot, n as THREE.Mesh); } });
  };
  const get = (id: ModelId) => loaded.get(id)!;
  const R = 0.0325, AXLE_X = 0.08, RAIL_Y = 0.08, LIFT = 0.0175; // metres: wheel radius, axle fore/aft, rail offset, chassis lift
  // Work in metres inside `rig`, then scale the whole thing once.
  const rig = new THREE.Group(); rig.scale.setScalar(K); group.add(rig);

  // Chassis plates (Z-up file, already rotated to Y-up by the loader). Lifted so the 65 mm tyres touch the floor.
  const chassis = flatten(get("chassis"), "chassis"); chassis.position.y = LIFT;
  const tint = new THREE.Color(HULL_TINT[bp.chassis] ?? 0xffffff);
  chassis.traverse((n) => { const m = (n as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined; if (m?.color && !(m.userData.tinted)) { m.color.multiply(tint); m.userData.tinted = true; } }); add(chassis, rig, "chassis");

  // Four wheels on four motors. In the motor's own frame: +z toward the chassis, MOUNT_WHEEL on the outboard shaft.
  const motorWheel = named(get("motor"), "MOUNT_WHEEL");
  for (const [fi, sx] of [[1, 1], [2, -1]] as const) for (const s of [-1, 1]) {
    const xa = sx * AXLE_X;
    // Frame vectors (x_m, y_m, z_m) in the robot's frame, right-handed, with the shaft pointing outward (-z_m = side s).
    const xm = new THREE.Vector3(sx, 0, 0), zm = new THREE.Vector3(0, 0, -s), ym = new THREE.Vector3().crossVectors(zm, xm);
    const basis = new THREE.Matrix4().makeBasis(xm, ym, zm);
    const q = new THREE.Quaternion().setFromRotationMatrix(basis);
    const holder = flatten(get("motor"), "motor");
    holder.quaternion.copy(q);
    holder.position.set(xa - sx * motorWheel.x, R, s * (RAIL_Y));
    add(holder, rig, "motor");
    // The wheel: a spinner at the wheel centre (world frame), with the motor-frame orientation inside it.
    const spinner = new THREE.Group();
    const centre = named(get("wheel"), "WHEEL_CENTER"); // wheel-local z offset of the tyre's centre plane
    const mount = new THREE.Vector3(xa, R, s * (RAIL_Y - motorWheel.z));
    const inner = flatten(get("wheel"), "drive"); inner.quaternion.copy(q);
    const centreW = centre.clone().applyQuaternion(q);
    spinner.position.copy(mount).add(centreW); inner.position.copy(centreW).multiplyScalar(-1);
    spinner.add(inner); add(inner, spinner, "drive"); rig.add(spinner);
    wheels.push({ obj: spinner, side: s < 0 ? "l" : "r", spin: 0.3 / (R * K) });
    void fi;
  }
  // The wheel shaft is along world z, so spinners turn about z like the voxel wheels (see setFrame).

  // HC-SR04 on the front bulkhead (and two more angled on the side rails when the side rangers are fitted).
  const origin = named(get("ultrasonic"), "SENSOR_ACOUSTIC_ORIGIN");
  const mountSensor = (x: number, z: number, yaw: number) => {
    const h = flatten(get("ultrasonic"), "sensors"); h.rotation.y = yaw; h.position.set(x, LIFT + 0.02, z); add(h, rig, "sensors");
  };
  void origin;
  if (bp.sensors.includes("ranger_front")) mountSensor(0.116, 0, 0);
  if (bp.sensors.includes("ranger_sides")) { mountSensor(0.06, -0.082, -0.7); mountSensor(0.06, 0.082, 0.7); }

  // Deck electronics. The deck top is at 27.5 mm above the plate.
  const deckY = LIFT + 0.0275;
  if (loaded.has("uno")) {
    const uno = flatten(get("uno"), "cpu");
    const box = new THREE.Box3().setFromObject(get("uno"));
    const c = box.getCenter(new THREE.Vector3());
    uno.position.set(-c.x - 0.005, deckY - box.min.y, -c.z); add(uno, rig, "cpu");
  }
  if (loaded.has("battery")) {
    // Between the base plate (3 mm) and the deck (25 mm): the holder sits on the base plate inside the four standoffs.
    const bat = flatten(get("battery"), "battery");
    const box = new THREE.Box3().setFromObject(get("battery"));
    const c = box.getCenter(new THREE.Vector3());
    bat.position.set(-c.x, LIFT + 0.003 - box.min.y, -c.z); add(bat, rig, "battery");
  }
  // Without the heavy models (low-quality devices) a plain box at the real dimensions keeps the slot visible and clickable.
  const proxy = (slot: Slot, w: number, h: number, d: number, color: number, y: number, extra?: (h: THREE.Group) => void) => {
    const holder = new THREE.Group();
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0.1 }));
    m.position.y = h / 2; m.userData.slot = slot; holder.add(m); extra?.(holder);
    holder.position.y = y; add(holder, rig, slot);
  };
  // The IMU, when the gyroscope is fitted: flat on the deck beside the Uno, header up.
  if (bp.sensors.includes("gyro") && loaded.has("imu")) {
    const imu = flatten(get("imu"), "sensors");
    const box = new THREE.Box3().setFromObject(get("imu"));
    imu.position.set(-0.052, deckY - box.min.y, 0.04); add(imu, rig, "sensors");
  }
  if (!loaded.has("uno")) proxy("cpu", 0.0686, 0.0016, 0.0534, 0x1b6a8a, deckY, (h) => {
    const usb = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.011, 0.012), new THREE.MeshStandardMaterial({ color: 0xb9bec4, metalness: 0.6, roughness: 0.4 }));
    usb.position.set(-0.0343 + 0.002, 0.0071, -0.012); usb.userData.slot = "cpu"; h.add(usb);
  });
  if (!loaded.has("battery")) proxy("battery", 0.09, 0.017, 0.062, 0x23262b, LIFT + 0.003);
  if (quality && RENDER_SETTINGS[quality].shadows) meshes.forEach((m) => { m.castShadow = true; m.receiveShadow = true; });
  return { group, bySlot, meshes, wheels };
}
