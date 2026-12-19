"use client";

/**
 * Light 3D views built from nano-voxel assets: the workbench (a robot you can orbit and click parts on) and the
 * arena replay. three.js is loaded only by pages that use these components.
 */
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RENDER_SETTINGS, type Quality } from "@/game/proving-ground/quality";
import { PROPS, VOXEL, type Slot, type Vox } from "@/game/robotics/voxel";
import type { Blueprint } from "@/game/robotics/parts";
import * as props from "@/game/geometry/props";
import { EXPLODE, workshopShapes } from "@/game/geometry/workshop";
import type { Placed } from "@/game/geometry/sculpt";
import { overlayData, type OverlayFlags } from "@/game/geometry/overlays";
import { rockMesh } from "@/game/geometry/terrain";
import { applyLook, contactShadow, upgradeMaterials } from "./scene-look";
import { buildKit, buildRoom, kitApplies, kitReady, loadKit, loadRoom, roomReady, type KitAnim } from "./kit-robot";
import { wheelAngles } from "@/game/geometry/animate";
import { mergePart, sculptRobot, splitAnimated, type Anim } from "@/game/geometry/sculpt";
import { DT, type RunResult } from "@/game/robotics/sim";
import {
  ARENA, BUTTON_R, CRATE_R, PAD_R, gateRects, floorOf, beltDir, crusherRect, dronePos, floodWet, rollerPos, shutterRects, sweeperAngle, windPush,
} from "@/game/robotics/world";

function voxelMesh(voxels: Vox[], size: number, centre = false): THREE.InstancedMesh {
  const geo = new THREE.BoxGeometry(size, size, size);
  const mat = new THREE.MeshLambertMaterial({ color: 0xffffff });
  const mesh = new THREE.InstancedMesh(geo, mat, Math.max(1, voxels.length));
  const m = new THREE.Matrix4(), c = new THREE.Color();
  voxels.forEach((v, i) => {
    m.setPosition((v.x + 0.5) * size, (v.y + 0.5) * size, (v.z + 0.5) * size);
    mesh.setMatrixAt(i, m);
    mesh.setColorAt(i, c.setHex(v.c));
  });
  mesh.count = voxels.length;
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  if (centre) mesh.position.set(-0.5 * size, 0, -0.5 * size);
  return mesh;
}

function disposeTree(o: THREE.Object3D) {
  o.traverse((n) => {
    const m = n as THREE.Mesh;
    if (m.geometry) m.geometry.dispose();
    const mat = m.material as THREE.Material | THREE.Material[] | undefined;
    const free = (x: THREE.Material) => { (x as THREE.MeshBasicMaterial).map?.dispose(); x.dispose(); };
    if (Array.isArray(mat)) mat.forEach(free); else if (mat) free(mat);
  });
}

function makeRenderer(host: HTMLElement, quality: Quality = "high") {
  const q = RENDER_SETTINGS[quality];
  const renderer = new THREE.WebGLRenderer({ antialias: q.antialias, alpha: false });
  renderer.setPixelRatio(Math.min(q.pixelRatioCap, window.devicePixelRatio || 1));
  renderer.domElement.style.display = "block";
  renderer.domElement.style.width = "100%";
  renderer.domElement.style.height = "100%";
  host.appendChild(renderer.domElement);
  const resize = () => {
    const w = host.clientWidth || 300, h = host.clientHeight || 200;
    renderer.setSize(w, h, false);
    return { w, h };
  };
  return { renderer, resize };
}

export interface RobotAnim { obj: THREE.Object3D; anim: Anim }
/** The robot as sculpted parts: one merged mesh per slot (plus one per wheel and gripper jaw), shared by workshop and arena. */
export function buildRobot(bp: Blueprint, quality: Quality = "medium") {
  const group = new THREE.Group();
  const bySlot = new Map<Slot, THREE.Mesh>();
  const meshes: THREE.Mesh[] = [];
  const anims: RobotAnim[] = [];
  const level = RENDER_SETTINGS[quality].detail;
  const make = (part: Parameters<typeof mergePart>[0], pivot?: [number, number, number]) => {
    const m = mergePart(part, level);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(m.positions, 3));
    geo.setAttribute("normal", new THREE.BufferAttribute(m.normals, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(m.colors, 3));
    geo.setIndex(new THREE.BufferAttribute(m.indices, 1));
    if (pivot) geo.translate(-pivot[0], -pivot[1], -pivot[2]);
    geo.scale(VOXEL, VOXEL, VOXEL);
    // Each mesh owns a material so a highlight on one slot leaves the others alone.
    const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true }));
    mesh.userData.slot = part.slot;
    meshes.push(mesh);
    return mesh;
  };
  for (const part of sculptRobot(bp, level)) {
    const { fixed, groups } = splitAnimated(part);
    if (fixed.shapes.length) { const mesh = make(fixed); group.add(mesh); bySlot.set(part.slot, mesh); }
    for (const g of groups) {
      const pivot: [number, number, number] = g.anim.kind === "wheel" || g.anim.kind === "leg" ? g.anim.pivot : [0, 0, 0];
      const mesh = make(g.part, pivot);
      const holder = new THREE.Group();
      holder.position.set(pivot[0] * VOXEL, pivot[1] * VOXEL, pivot[2] * VOXEL);
      holder.add(mesh); group.add(holder);
      anims.push({ obj: holder, anim: g.anim });
      if (!bySlot.has(part.slot)) bySlot.set(part.slot, mesh);
    }
  }
  return { group, bySlot, meshes, anims };
}

/** The robot for a blueprint: the real-hardware kit when its models are loaded, otherwise the voxel robot. `light` skips the heavy boards (home screen). */
export function buildRobotAuto(bp: Blueprint, quality: Quality = "medium", light = false) {
  if (kitReady(bp, quality, light)) {
    const k = buildKit(bp, quality, light);
    return { group: k.group, bySlot: k.bySlot, meshes: k.meshes, anims: [] as RobotAnim[], wheels: k.wheels };
  }
  return { ...buildRobot(bp, quality), wheels: [] as KitAnim[] };
}
/** Starts loading the real-hardware models when a blueprint wants them; bumps a counter so the view rebuilds when they arrive. */
function useKitTick(bp: Blueprint, quality: Quality = "medium", room = false) {
  const [tick, setTick] = useState(0);
  const want = kitApplies(bp);
  useEffect(() => {
    const jobs: Promise<unknown>[] = [];
    if (want && !kitReady(bp, quality)) jobs.push(loadKit(bp, quality));
    if (room && quality !== "low" && !roomReady()) jobs.push(loadRoom());
    if (!jobs.length) return;
    let alive = true;
    Promise.all(jobs).then(() => { if (alive) setTick((t) => t + 1); }, () => { /* keep what is drawn now */ });
    return () => { alive = false; };
  }, [want, quality, bp, room]);
  return tick;
}

/** One merged vertex-coloured mesh from sculpted shapes (world units). Tint it with material.color for state changes. */
function shapesMesh(shapes: Placed[], quality: Quality = "medium"): THREE.Mesh {
  const level = RENDER_SETTINGS[quality].detail;
  const m = mergePart({ slot: "extras", id: "prop", shapes }, level);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(m.positions, 3)); geo.setAttribute("normal", new THREE.BufferAttribute(m.normals, 3)); geo.setAttribute("color", new THREE.BufferAttribute(m.colors, 3)); geo.setIndex(new THREE.BufferAttribute(m.indices, 1));
  return new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true }));
}

/** Engineering overlays for a robot: centre-of-mass marker, footprint and sensor fields. Built once, toggled by visibility. */
export function makeOverlays(bp: Blueprint, rangeCap = Infinity) {
  const data = overlayData(bp);
  const group = new THREE.Group();
  const com = new THREE.Group(), foot = new THREE.Group(), sens = new THREE.Group();
  const at = (v: [number, number, number]) => new THREE.Vector3(v[0] * VOXEL, v[1] * VOXEL, v[2] * VOXEL);
  const marker = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 12), new THREE.MeshBasicMaterial({ color: 0xff5ca8, depthTest: false }));
  marker.position.copy(at(data.com)); marker.renderOrder = 10;
  const stem = new THREE.Line(new THREE.BufferGeometry().setFromPoints([at([data.com[0], 0, data.com[2]]), at(data.com)]), new THREE.LineBasicMaterial({ color: 0xff5ca8, depthTest: false }));
  com.add(marker, stem);
  const f = data.footprint, y = 0.02;
  foot.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints([at([f.x0, 0, f.z0]), at([f.x1, 0, f.z0]), at([f.x1, 0, f.z1]), at([f.x0, 0, f.z1])]).translate(0, y, 0), new THREE.LineBasicMaterial({ color: 0xe0b84c })));
  for (const c of data.sensors) {
    const range = Math.min(c.range, rangeCap), half = (Math.min(c.fov, 360) / 2) * (Math.PI / 180), h0 = (c.heading * Math.PI) / 180;
    const n = Math.max(2, Math.ceil(c.fov / 12));
    const pts: number[] = [];
    for (let i = 0; i < n; i++) {
      const a0 = h0 - half + (2 * half * i) / n, a1 = h0 - half + (2 * half * (i + 1)) / n;
      pts.push(0, 0, 0, Math.cos(a0) * range, 0, Math.sin(a0) * range, Math.cos(a1) * range, 0, Math.sin(a1) * range);
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(pts), 3));
    const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0x5eb8b2, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false }));
    mesh.position.copy(at(c.origin)); mesh.position.y = 0.05; sens.add(mesh);
  }
  group.add(com, foot, sens);
  const set = (o: OverlayFlags) => { com.visible = o.com; foot.visible = o.footprint; sens.visible = o.sensors; };
  set({ com: false, footprint: false, sensors: false });
  return { group, set, data };
}

/** The workbench: orbit the robot, click a part to choose its slot. */
export interface WorkshopView { exploded: boolean; xray: boolean }
export function WorkbenchView({ bp, selected, onSelect, onFail, quality, overlays, view }: { bp: Blueprint; selected: Slot; onSelect: (s: Slot) => void; onFail?: () => void; quality?: Quality; overlays?: OverlayFlags; view?: WorkshopView }) {
  const host = useRef<HTMLDivElement>(null);
  const live = useRef<{ highlight: (s: Slot) => void; overlays: (o: OverlayFlags) => void; view: (v: WorkshopView) => void } | null>(null);
  const ovRef = useRef(overlays);
  const viewRef = useRef(view);
  const selRef = useRef(selected);
  const cbs = useRef({ onSelect, onFail });
  const kitTick = useKitTick(bp, quality, true);
  useEffect(() => { selRef.current = selected; cbs.current = { onSelect, onFail }; ovRef.current = overlays; viewRef.current = view; });

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let stop = false, raf = 0;
    let ctx: ReturnType<typeof makeRenderer>;
    try { ctx = makeRenderer(el, quality); } catch { cbs.current.onFail?.(); return; }
    const { renderer, resize } = ctx;
    const scene = new THREE.Scene();
    const look = applyLook(renderer, scene, quality ?? "high", { zenith: 0x05090b, horizon: 0x0e1819, shadowArea: { cx: 0, cz: 0, w: 4, d: 4, height: 2 }, sunDir: [0.6, 1.1, 0.5] });
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 50);
    camera.position.set(2.6, 1.7, 2.6);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0.45, 0);
    controls.enableDamping = true; controls.minDistance = 1.5; controls.maxDistance = 6; controls.maxPolarAngle = Math.PI * 0.49;
    controls.autoRotate = true; controls.autoRotateSpeed = 0.8;
    controls.addEventListener("start", () => { controls.autoRotate = false; });

    // Assembly platform, floor markings, measuring edge, gantry and storage (see geometry/workshop.ts).
    if (quality !== "low" && roomReady()) scene.add(buildRoom());
    else scene.add(shapesMesh(workshopShapes(), "high")); // the procedural room is cheap and static: always full detail
    scene.fog = new THREE.Fog(0x0e1819, 7, 16);
    // Soft contact shadow under the robot: a radial-gradient disc (no shadow maps, so it costs one quad on every device).
    const sh = document.createElement("canvas"); sh.width = sh.height = 64;
    const sg = sh.getContext("2d");
    if (sg) { const gr = sg.createRadialGradient(32, 32, 4, 32, 32, 32); gr.addColorStop(0, "rgba(0,0,0,0.55)"); gr.addColorStop(1, "rgba(0,0,0,0)"); sg.fillStyle = gr; sg.fillRect(0, 0, 64, 64); }
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.5), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sh), transparent: true, depthWrite: false }));
    shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.012; scene.add(shadow);
    scene.add(new THREE.GridHelper(3.4, 17, 0x2f6a68, 0x1f3a3b));
    const { group, meshes } = buildRobotAuto(bp, quality);
    group.position.set(0, 0, 0);
    scene.add(group);
    upgradeMaterials(scene, quality ?? "high");

    const highlight = (s: Slot) => meshes.forEach((m) => { (m.material as THREE.MeshLambertMaterial).emissive.setHex(m.userData.slot === s ? 0x1f6f68 : 0x000000); });
    highlight(selRef.current);
    const ov = makeOverlays(bp, 2.5); group.add(ov.group);
    if (ovRef.current) ov.set(ovRef.current);
    // Exploded and x-ray inspection: pure presentation, eased each frame.
    const movers = new Map<THREE.Object3D, THREE.Vector3>();
    for (const m of meshes) { const o = m.parent === group ? m : (m.parent as THREE.Object3D); if (!movers.has(o)) movers.set(o, o.position.clone()); }
    const slotOf = (o: THREE.Object3D) => ((o as THREE.Mesh).userData.slot ?? (o.children[0] as THREE.Mesh | undefined)?.userData.slot) as Slot;
    let target = viewRef.current ?? { exploded: false, xray: false }, k = 0;
    const applyXray = () => meshes.forEach((m) => { const mat = m.material as THREE.MeshLambertMaterial; const on = target.xray && m.userData.slot !== selRef.current; if (mat.transparent !== on) { mat.transparent = on; mat.needsUpdate = true; } mat.opacity = on ? 0.28 : 1; mat.depthWrite = !on; });
    applyXray();
    const step = () => {
      const want = target.exploded ? 1 : 0;
      if (Math.abs(k - want) > 0.002) { k += (want - k) * 0.18; movers.forEach((base, o) => { const e = EXPLODE[slotOf(o)] ?? [0, 0, 0]; const sc = o.parent ? o.parent.getWorldScale(new THREE.Vector3()).x || 1 : 1; o.position.set(base.x + (e[0] * k) / sc, base.y + (e[1] * k) / sc, base.z + (e[2] * k) / sc); }); }
    };
    live.current = { highlight: (sl) => { highlight(sl); applyXray(); }, overlays: ov.set, view: (v) => { target = v; applyXray(); } };

    const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
    let down: { x: number; y: number } | null = null;
    const onDown = (e: PointerEvent) => { down = { x: e.clientX, y: e.clientY }; };
    const onUp = (e: PointerEvent) => {
      if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 5) return;
      const r = renderer.domElement.getBoundingClientRect();
      ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ptr, camera);
      const hit = ray.intersectObjects(meshes, false)[0];
      if (hit) cbs.current.onSelect(hit.object.userData.slot as Slot);
    };
    renderer.domElement.addEventListener("pointerdown", onDown);
    renderer.domElement.addEventListener("pointerup", onUp);

    const ro = new ResizeObserver(() => { const { w, h } = resize(); camera.aspect = w / h; camera.updateProjectionMatrix(); });
    ro.observe(el);
    const { w, h } = resize(); camera.aspect = w / h; camera.updateProjectionMatrix();
    const loop = () => { if (stop) return; controls.update(); step(); renderer.render(scene, camera); raf = requestAnimationFrame(loop); };
    loop();
    return () => {
      stop = true; cancelAnimationFrame(raf); ro.disconnect(); controls.dispose();
      renderer.domElement.removeEventListener("pointerdown", onDown); renderer.domElement.removeEventListener("pointerup", onUp);
      disposeTree(scene); look.dispose(); renderer.dispose(); renderer.domElement.remove(); live.current = null;
    };
    // Rebuild when the blueprint's parts change; the selection highlight is applied separately below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bp.chassis, bp.drive, bp.motor, bp.battery, bp.cpu, bp.sensors.join(","), bp.extras.join(","), quality, kitTick]);

  useEffect(() => { live.current?.highlight(selected); }, [selected]);
  useEffect(() => { if (overlays) live.current?.overlays(overlays); }, [overlays]);
  useEffect(() => { if (view) live.current?.view(view); }, [view]);
  return <div ref={host} className="h-full w-full touch-none" role="img" aria-label="3D view of your robot. Drag to rotate, click a part to choose it." />;
}

/** The arena replay in voxel 3D. Rebuilt for each run; the frame is applied cheaply as it changes. */
export type CamMode = "follow" | "orbit" | "top" | "iso";
export function ArenaView({ res, bp, frame, follow = false, mode, quality, onFail, overlays }: { res: RunResult; bp: Blueprint; frame: number; follow?: boolean; mode?: CamMode; quality?: Quality; onFail?: (message?: string) => void; overlays?: OverlayFlags }) {
  const host = useRef<HTMLDivElement>(null);
  const api = useRef<{ setFrame: (i: number) => void; setMode: (m: CamMode) => void; setOverlays: (o: OverlayFlags) => void } | null>(null);
  const ovLatest = useRef(overlays);
  const eff: CamMode = mode ?? (follow ? "follow" : "orbit");
  const latest = useRef({ frame, eff, onFail });
  const kitTick = useKitTick(bp, quality);
  useEffect(() => { latest.current = { frame, eff, onFail }; });

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let stop = false, raf = 0, dirty = true;
    let ctx: ReturnType<typeof makeRenderer>;
    try { ctx = makeRenderer(el, quality); } catch { latest.current.onFail?.(); return; }
    const { renderer, resize } = ctx;
    // Anything that fails while building or drawing the level hands over to the 2D replay with the error text,
    // instead of taking the page down (some graphics drivers fail where others do not).
    const fail = (e: unknown) => {
      stop = true; cancelAnimationFrame(raf);
      try { renderer.dispose(); renderer.domElement.remove(); } catch { /* already gone */ }
      api.current = null;
      latest.current.onFail?.(e instanceof Error ? `${e.name}: ${e.message}` : String(e));
    };
    try {
    const world = res.world;
    const scene = new THREE.Scene();
    const q = quality ?? "medium";
    const look = applyLook(renderer, scene, q, { zenith: 0x040a10, horizon: 0x10221f, shadowArea: { cx: ARENA.w / 2, cz: ARENA.h / 2, w: ARENA.w + 4, d: ARENA.h + 4, height: (world.levels - 1) * 8 } });
    scene.fog = new THREE.Fog(0x10221f, 45 + (res.world.levels - 1) * 20, 110 + (res.world.levels - 1) * 30);
    // Surroundings: a dark apron around the arena, a raised kerb with a glowing edge, and floodlight masts.
    {
      const apron = new THREE.Mesh(new THREE.PlaneGeometry(260, 260), new THREE.MeshLambertMaterial({ color: 0x0b1614 }));
      apron.rotation.x = -Math.PI / 2; apron.position.set(ARENA.w / 2, -3.41, ARENA.h / 2); apron.userData.noCast = true; scene.add(apron);
      const grid = new THREE.GridHelper(240, 60, 0x1c3b37, 0x13272a); grid.position.set(ARENA.w / 2, -3.39, ARENA.h / 2); scene.add(grid);
      const kerbMat = new THREE.MeshLambertMaterial({ color: 0x24302f });
      const glowMat = new THREE.MeshBasicMaterial({ color: 0x5eb8b2 });
      const T = 0.5, H = 0.35;
      for (const [x, z, w, d] of [[ARENA.w / 2, -T / 2, ARENA.w + 2 * T, T], [ARENA.w / 2, ARENA.h + T / 2, ARENA.w + 2 * T, T], [-T / 2, ARENA.h / 2, T, ARENA.h], [ARENA.w + T / 2, ARENA.h / 2, T, ARENA.h]] as const) {
        const kerb = new THREE.Mesh(new THREE.BoxGeometry(w, H + 3.4, d), kerbMat); kerb.position.set(x, (H + 3.4) / 2 - 3.4, z); scene.add(kerb);
        const strip = new THREE.Mesh(new THREE.BoxGeometry(w > d ? w : w * 0.25, 0.04, w > d ? d * 0.25 : d), glowMat); strip.position.set(x, H + 0.02, z); scene.add(strip);
      }
      const mastMat = new THREE.MeshLambertMaterial({ color: 0x3a4646 });
      const lampMat = new THREE.MeshBasicMaterial({ color: 0xfff1c8 });
      const mastH = 11.4 + (world.levels - 1) * 8;
      for (const [x, z] of [[-3, -3], [ARENA.w + 3, -3], [-3, ARENA.h + 3], [ARENA.w + 3, ARENA.h + 3]] as const) {
        const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, mastH, 8), mastMat); mast.position.set(x, mastH / 2 - 3.4, z); scene.add(mast);
        const lamp = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.35, 0.6), lampMat); lamp.position.set(x, mastH - 3.4, z); lamp.lookAt(ARENA.w / 2, 0, ARENA.h / 2); scene.add(lamp);
      }
    }
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 200);
    const top = ((world.levels - 1) * 8) / 2;
    camera.position.set(ARENA.w / 2, 30 + top * 1.6, ARENA.h / 2 + 30 + top);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(ARENA.w / 2, top, ARENA.h / 2);
    controls.enableDamping = true; controls.maxPolarAngle = Math.PI * 0.48; controls.minDistance = 4; controls.maxDistance = 80;
    controls.addEventListener("change", () => { dirty = true; });

    const FH = 8; // height of one floor in the 3D view
    const floorUpdates = Array.from({ length: world.levels }, (_, k) => {
      const fw = floorOf(world, k);
      const layer = new THREE.Group(); layer.position.y = k * FH; scene.add(layer);
    // Floor: a field of thin voxel tiles with the pits left out as real holes.
    const tiles: Vox[] = [];
    for (let i = 0; i < ARENA.w; i++) for (let j = 0; j < ARENA.h; j++) {
      const cx = i + 0.5, cy = j + 0.5;
      // Leave out every tile that overlaps a pit; the collar below covers the stepped edge this leaves.
      if (fw.pits.some((p) => Math.hypot(cx - p.x, cy - p.y) < p.r + 0.71)) continue;
      tiles.push({ x: i, y: -1, z: j, c: (i + j) % 2 === 0 ? 0x1d3a38 : 0x1a3432 });
    }
    const tileMesh = voxelMesh(tiles, 1); tileMesh.userData.noCast = true; layer.add(tileMesh);
    // Drop the triangles of a flat ring (laid on the floor around pit p) that fall inside another pit's opening.
    const outsideOthers = (geo: THREE.BufferGeometry, p: { x: number; y: number; r: number }) => {
      const flat = geo.index ? geo.toNonIndexed() : geo;
      const pos = flat.attributes.position, col = flat.attributes.color as THREE.BufferAttribute | undefined;
      const keepP: number[] = [], keepC: number[] = [];
      for (let tri = 0; tri < pos.count / 3; tri++) {
        let cx = 0, cy = 0;
        for (let v = 0; v < 3; v++) { cx += pos.getX(tri * 3 + v) / 3; cy += pos.getY(tri * 3 + v) / 3; }
        const wx = p.x + cx, wz = p.y - cy; // the ring is laid flat with rotation.x = -PI/2
        if (fw.pits.some((o) => o !== p && Math.hypot(wx - o.x, wz - o.y) < o.r)) continue;
        for (let v = 0; v < 3; v++) {
          keepP.push(pos.getX(tri * 3 + v), pos.getY(tri * 3 + v), pos.getZ(tri * 3 + v));
          if (col) keepC.push(col.getX(tri * 3 + v), col.getY(tri * 3 + v), col.getZ(tri * 3 + v));
        }
      }
      const out = new THREE.BufferGeometry();
      out.setAttribute("position", new THREE.Float32BufferAttribute(keepP, 3));
      if (col) out.setAttribute("color", new THREE.Float32BufferAttribute(keepC, 3));
      out.computeVertexNormals();
      return out;
    };
    for (const p of fw.pits) {
      // A shaft that fades to black, a floor-coloured collar, a hazard-striped lip and a red rim at the true edge.
      const DEPTH = 3.2;
      const wallGeo = new THREE.CylinderGeometry(p.r, p.r * 0.97, DEPTH, 40, 6, true);
      const wc = new Float32Array(wallGeo.attributes.position.count * 3);
      for (let i = 0; i < wallGeo.attributes.position.count; i++) {
        const f = Math.pow((wallGeo.attributes.position.getY(i) + DEPTH / 2) / DEPTH, 1.8); // 1 at the top, 0 at the bottom
        wc[i * 3] = 0.2 * f; wc[i * 3 + 1] = 0.24 * f; wc[i * 3 + 2] = 0.23 * f;
      }
      wallGeo.setAttribute("color", new THREE.BufferAttribute(wc, 3));
      const wall = new THREE.Mesh(wallGeo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide }));
      wall.position.set(p.x, -DEPTH / 2, p.y);
      const bottom = new THREE.Mesh(new THREE.CircleGeometry(p.r, 32), new THREE.MeshBasicMaterial({ color: 0x000000 }));
      bottom.rotation.x = -Math.PI / 2; bottom.position.set(p.x, -DEPTH + 0.01, p.y);
      const collar = new THREE.Mesh(outsideOthers(new THREE.RingGeometry(p.r + 0.28, p.r + 1.45, 96, 4), p), new THREE.MeshLambertMaterial({ color: 0x1b3735 }));
      collar.rotation.x = -Math.PI / 2; collar.position.set(p.x, 0.004, p.y); collar.userData.noCast = true;
      // Hazard stripes: one ring, every other sector painted black.
      const lipGeo = new THREE.RingGeometry(p.r, p.r + 0.28, 48, 1).toNonIndexed();
      const lc = new Float32Array(lipGeo.attributes.position.count * 3), pos = lipGeo.attributes.position;
      for (let tri = 0; tri < pos.count / 3; tri++) {
        let ax = 0, ay = 0;
        for (let v = 0; v < 3; v++) { ax += pos.getX(tri * 3 + v); ay += pos.getY(tri * 3 + v); }
        const sector = Math.floor(((Math.atan2(ay, ax) + Math.PI) / (Math.PI * 2)) * 24) % 2;
        const [r, g, b] = sector ? [0.85, 0.66, 0.18] : [0.06, 0.06, 0.06];
        for (let v = 0; v < 3; v++) { lc[(tri * 3 + v) * 3] = r; lc[(tri * 3 + v) * 3 + 1] = g; lc[(tri * 3 + v) * 3 + 2] = b; }
      }
      lipGeo.setAttribute("color", new THREE.BufferAttribute(lc, 3));
      const lip = new THREE.Mesh(outsideOthers(lipGeo, p), new THREE.MeshLambertMaterial({ vertexColors: true }));
      lip.rotation.x = -Math.PI / 2; lip.position.set(p.x, 0.006, p.y); lip.userData.noCast = true;
      const rim = new THREE.Mesh(new THREE.TorusGeometry(p.r, 0.05, 6, 48), new THREE.MeshBasicMaterial({ color: 0xc0504d }));
      rim.rotation.x = Math.PI / 2; rim.position.set(p.x, 0.02, p.y);
      layer.add(wall, bottom, collar, lip, rim);
    }
    const goal = new THREE.Group();
    const ring = new THREE.Mesh(new THREE.TorusGeometry(res.world.goal.r, 0.12, 8, 40), new THREE.MeshBasicMaterial({ color: 0xe0b84c }));
    ring.rotation.x = Math.PI / 2; ring.position.y = 0.05;
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(res.world.goal.r, res.world.goal.r * 0.85, 5, 32, 1, true), new THREE.MeshBasicMaterial({ color: 0xe0b84c, transparent: true, opacity: 0.12, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
    beam.position.y = 2.5;
    goal.add(ring, beam); goal.position.set(res.world.goal.x, 0, res.world.goal.y);
    if (k === world.goalLevel) layer.add(goal);
    const startPad = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.06, 2.6), new THREE.MeshLambertMaterial({ color: 0x3a6b66 }));
    startPad.position.set(res.world.start.x, 0.03, res.world.start.y); layer.add(startPad);

    for (const st of world.stairs) {
      if (st.from !== k) continue;
      const sm = shapesMesh(props.stairShapes(st.w, st.h, FH, 10), quality); sm.position.set(st.x + st.w / 2, 0, st.y + st.h / 2); layer.add(sm);
    }
    const place = (voxels: Vox[], size: number, x: number, z: number, lift = 0) => {
      const m = voxelMesh(voxels, size, true); m.position.x += x; m.position.z += z; m.position.y = lift; layer.add(m); return m;
    };
    const rockMat = new THREE.MeshLambertMaterial({ vertexColors: true, color: 0xa89a88 }); // tint: weathered stone, not chalk
    fw.rocks.forEach((r, i) => {
      // Sculpted rock that stays inside its collision circle (see geometry/terrain.ts).
      const m = rockMesh(r.r, Math.round(r.x * 31 + r.y * 17) + i, RENDER_SETTINGS[quality ?? "medium"].detail);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(m.positions, 3)); geo.setAttribute("normal", new THREE.BufferAttribute(m.normals, 3)); geo.setAttribute("color", new THREE.BufferAttribute(m.colors, 3)); geo.setIndex(new THREE.BufferAttribute(m.indices, 1));
      const mesh = new THREE.Mesh(geo, rockMat); mesh.position.set(r.x, r.r * 0.55, r.y); layer.add(mesh);
    });

    const flat = (w: number, h: number, d: number, color: number, opacity = 1) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color, transparent: opacity < 1, opacity }));
    const floods = fw.floods.map((f) => { const m = flat(f.w, 0.4, ARENA.h, 0x3d9bd1, 0.5); m.position.set(f.x0 + f.w / 2, 0.15, ARENA.h / 2); layer.add(m); return { f, m }; });
    const belts = fw.belts.map((b) => {
      const base = shapesMesh(props.conveyorShapes(b.w, b.h), quality); base.position.set(b.x0 + b.w / 2, 0, b.y0 + b.h / 2); layer.add(base);
      const stripes = Array.from({ length: Math.ceil(b.h / 1.2) }, () => { const s = flat(b.w - 0.3, 0.05, 0.28, 0xd9b84a); layer.add(s); return s; });
      return { b, stripes };
    });
    const winds = fw.winds.map((w) => {
      const col = flat(w.w, 3, ARENA.h, 0xdfeaff, 0.05); col.position.set(w.x0 + w.w / 2, 1.5, ARENA.h / 2); layer.add(col);
      const streaks = Array.from({ length: 14 }, (_, i) => { const s = flat(0.06, 0.06, 1.6, 0xdfeaff, 0.7); s.userData.u = i / 14; s.userData.x = w.x0 + 0.3 + ((i * 37) % 100) / 100 * (w.w - 0.6); s.userData.h = 0.4 + ((i * 13) % 10) / 6; layer.add(s); return s; });
      return { w, streaks };
    });
    const shutters = fw.shutters.map((s) => ({ s, a: flat(s.w, 1.8, 1, 0xb9bcc0), b: flat(s.w, 1.8, 1, 0xb9bcc0) }));
    shutters.forEach(({ a, b }) => layer.add(a, b));
    const crushers = fw.crushers.map((c) => { const m = flat(c.w, 2.2, 1, 0xd0763c); layer.add(m); return { c, m }; });
    const sweepers = fw.sweepers.map((s) => {
      const post = place(PROPS.post(5), 0.25, s.px, s.py, 0);
      const beam3 = flat(s.len, 0.4, 0.4, 0xe08a4a); beam3.position.y = 0.8; layer.add(beam3);
      void post; return { s, beam3 };
    });
    const rollers = fw.rollers.map((r) => { const vs = 0.25, n = Math.max(2, Math.round(r.r / vs)); const g = new THREE.Group(); const m = voxelMesh(PROPS.roller(n), vs, true); g.add(m); layer.add(g); return { r, g }; });
    const drones = fw.drones.map(() => { const g = new THREE.Group(); g.add(voxelMesh(PROPS.drone(), 0.18, true)); layer.add(g); return g; });

    const callPad = world.elevator?.pads[k];
    if (callPad) { const d = new THREE.Mesh(new THREE.CylinderGeometry(PAD_R, PAD_R, 0.08, 24), new THREE.MeshBasicMaterial({ color: 0xffc850 })); d.position.set(callPad.x, 0.05, callPad.y); layer.add(d); }
      return (t: number) => {
      (beam.material as THREE.MeshBasicMaterial).opacity = 0.1 + 0.07 * (0.5 + 0.5 * Math.sin(t * 2.5));
      floods.forEach(({ f: fl, m }) => { const wet = floodWet(fl, t); (m.material as THREE.MeshLambertMaterial).opacity = wet ? 0.6 : 0.14; m.scale.y = wet ? 1 : 0.4; });
        belts.forEach(({ b, stripes }) => stripes.forEach((s, k) => {
          const off = (((k * 1.2 + t * beltDir(b, t) * b.speed) % b.h) + b.h) % b.h;
          s.position.set(b.x0 + b.w / 2, 0.16, b.y0 + off);
        }));
        winds.forEach(({ w, streaks }) => { const push = windPush(w, t); streaks.forEach((s) => { const u = (((s.userData.u + t * push * 0.08) % 1) + 1) % 1; s.position.set(s.userData.x, s.userData.h, u * ARENA.h); (s.material as THREE.MeshLambertMaterial).opacity = Math.min(0.8, Math.abs(push) / 4); }); });
        shutters.forEach(({ s, a, b }) => { const [r1, r2] = shutterRects(s, t); for (const [m, r] of [[a, r1], [b, r2]] as const) { const hgt = Math.max(0.001, r.y1 - r.y0); m.scale.z = hgt; m.position.set(s.x + s.w / 2, 0.9, (r.y0 + r.y1) / 2); } });
        crushers.forEach(({ c, m }) => { const r = crusherRect(c, t); const hgt = Math.max(0.001, r.y1 - r.y0); m.scale.z = hgt; m.position.set(c.x + c.w / 2, 1.1, (r.y0 + r.y1) / 2); m.visible = hgt > 0.01; });
        sweepers.forEach(({ s, beam3 }) => { const a = sweeperAngle(s, t); beam3.position.set(s.px + Math.cos(a) * s.len / 2, 0.8, s.py + Math.sin(a) * s.len / 2); beam3.rotation.y = -a; });
        rollers.forEach(({ r, g }, k) => { const p = rollerPos(r, t); g.position.set(p.x, r.r * 0.55, p.y); g.rotation.z = -t * (k + 1); });
        drones.forEach((g, k) => { const p = dronePos(fw.drones[k], t); g.position.set(p.x, 1.0 + Math.sin(t * 6 + k) * 0.08, p.y); g.rotation.y = t * 8; });
      };
    });
    // The elevator: a cab that really travels, plus its shaft posts and ride button.
    let elevUpdate: (ep: number) => void = () => {};
    if (world.elevator) {
      const el = world.elevator, hh = el.half;
      const cab = new THREE.Group(); scene.add(cab);
      cab.add(shapesMesh(props.cabShapes(hh), quality));
      const ride = new THREE.Mesh(new THREE.CylinderGeometry(PAD_R, PAD_R, 0.08, 24), new THREE.MeshBasicMaterial({ color: 0x7fd18b })); ride.position.set(1.1, 0.05, 0); cab.add(ride);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, (world.levels - 1) * FH + 3, 0.14), new THREE.MeshLambertMaterial({ color: 0x55607a })); post.position.set(el.x + sx * hh, ((world.levels - 1) * FH + 3) / 2 - 0.5, el.y + sz * hh); scene.add(post); }
      elevUpdate = (ep) => { cab.position.set(el.x, ep * FH, el.y); dirty = true; };
    }
    // Button-and-door machine and cargo crate (ground floor).
    let machineUpdate: (f: { x: number; y: number; ch?: number; cp?: number; go?: number; cx?: number; cy?: number; cc?: number; sx?: number; sy?: number; ss?: number }) => void = () => {};
    {
      const gt = world.gate;
      let door: THREE.Mesh | null = null, btn: THREE.Mesh | null = null;
      if (gt) {
        for (const r of gateRects(gt, true)) { const m = shapesMesh(props.wallShapes(r.x1 - r.x0, 2.6, r.y1 - r.y0), quality); m.position.set((r.x0 + r.x1) / 2, 1.3, (r.y0 + r.y1) / 2); scene.add(m); }
        door = shapesMesh(props.doorShapes(gt.thick, 2.6, gt.half * 2), quality); door.position.set(gt.wx + gt.thick / 2, 1.3, gt.y); scene.add(door);
        const bs = props.buttonShapes(BUTTON_R);
        const base = shapesMesh(bs.base, quality); base.position.set(gt.button.x, 0, gt.button.y); scene.add(base);
        btn = shapesMesh(bs.cap, quality); (btn.material as THREE.MeshLambertMaterial).color.setHex(0xffc850); btn.position.set(gt.button.x, 0, gt.button.y); scene.add(btn);
      }
      const scoutMesh = bp.extras.includes("scout_bay") ? new THREE.Group() : null;
      if (scoutMesh) {
        scoutMesh.add(shapesMesh(props.scoutShapes(), quality));
        scoutMesh.visible = false; scene.add(scoutMesh);
      }
      const rings = world.checkpoints.map((c, i) => {
        const g = new THREE.Group();
        const ring = new THREE.Mesh(new THREE.TorusGeometry(c.r, 0.07, 8, 40), new THREE.MeshBasicMaterial({ color: 0x6fd3e0 }));
        ring.rotation.x = Math.PI / 2; ring.position.y = 0.1; g.add(ring);
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.8 + i * 0.0, 0.12), new THREE.MeshBasicMaterial({ color: 0x6fd3e0 })); post.position.y = 0.9; g.add(post);
        const flag = shapesMesh(props.postShapes(1.8).slice(1, 2), quality); flag.position.y = 0; (flag.material as THREE.MeshLambertMaterial).color.setHex(0x6fd3e0); g.add(flag);
        g.position.set(c.x, 0, c.y); scene.add(g); return g;
      });
      // Charging stations: a low plinth with a glowing ring and a mast light that brightens while charging.
      const pads = world.chargers.map((c) => {
        const g = new THREE.Group();
        const plinth = new THREE.Mesh(new THREE.CylinderGeometry(c.r, c.r + 0.12, 0.12, 40), new THREE.MeshLambertMaterial({ color: 0x2a3b38 }));
        plinth.position.y = 0.06; plinth.userData.noCast = true; g.add(plinth);
        const ringMat = new THREE.MeshBasicMaterial({ color: 0x5fcf88 });
        const ring = new THREE.Mesh(new THREE.TorusGeometry(c.r - 0.12, 0.06, 8, 48), ringMat); ring.rotation.x = Math.PI / 2; ring.position.y = 0.14; g.add(ring);
        const bolt = new THREE.Mesh(new THREE.RingGeometry(0.25, 0.42, 6), ringMat); bolt.rotation.x = -Math.PI / 2; bolt.position.y = 0.13; g.add(bolt);
        const mast = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.4, 0.16), new THREE.MeshLambertMaterial({ color: 0x3a4a48 })); mast.position.set(c.r + 0.15, 0.7, 0); g.add(mast);
        const lampMat = new THREE.MeshBasicMaterial({ color: 0x3f8f5c });
        const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 8), lampMat); lamp.position.set(c.r + 0.15, 1.5, 0); g.add(lamp);
        g.position.set(c.x, 0, c.y); scene.add(g);
        return { c, ringMat, lampMat };
      });
      const crateMesh = world.crate ? shapesMesh(props.crateShapes(CRATE_R * 2), quality) : null;
      if (crateMesh) scene.add(crateMesh);
      machineUpdate = (f) => {
        rings.forEach((g, i) => { const done = (f.cp ?? 0) > i; g.children.forEach((m) => (((m as THREE.Mesh).material) as THREE.MeshBasicMaterial).color.setHex(done ? 0x7fd18b : (f.cp ?? 0) === i ? 0x6fd3e0 : 0x3d7f88)); g.scale.y = done ? 0.4 : 1; });
        for (const p of pads) {
          const on = !!f.ch && Math.hypot(f.x - p.c.x, f.y - p.c.y) < p.c.r;
          p.ringMat.color.setHex(on ? 0x9dffc0 : 0x5fcf88); p.lampMat.color.setHex(on ? 0xb8ffd0 : 0x3f8f5c);
        }
        if (door && btn) { const open = !!f.go; door.position.y = open ? -1.5 : 1.3; (btn.material as THREE.MeshLambertMaterial).color.setHex(open ? 0x7fd18b : 0xffc850); }
        if (scoutMesh) {
          const out = f.ss !== undefined && f.ss !== 0 && f.sx !== undefined && f.sy !== undefined;
          scoutMesh.visible = out;
          if (out) { scoutMesh.position.set(f.sx!, f.ss === 1 ? 2.2 : 0.2, f.sy!); }
        }
        if (crateMesh && f.cx !== undefined && f.cy !== undefined) crateMesh.position.set(f.cx, CRATE_R + (f.cc ? 0.5 : 0), f.cy);
      };
    }
    const { group: robot, anims: robotAnims, wheels: kitWheels } = buildRobotAuto(bp, quality);
    const wa = wheelAngles(res.frames);
    const ov = makeOverlays(bp); robot.add(ov.group); if (ovLatest.current) ov.set(ovLatest.current);
    const robotRoot = new THREE.Group(); robotRoot.add(robot); robot.position.set(0, 0, 0); scene.add(robotRoot);
    if (!RENDER_SETTINGS[q].shadows) { const cs = contactShadow(2.2, 1.8); cs.position.y = 0.015; robotRoot.add(cs); }
    upgradeMaterials(scene, q);
    // Dust kicked up behind the wheels: drawn from the last few frames of the run, so scrubbing shows the same puffs.
    const DUST = 36;
    const dustPos = new Float32Array(DUST * 3), dustCol = new Float32Array(DUST * 3);
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3)); dustGeo.setAttribute("color", new THREE.BufferAttribute(dustCol, 3));
    const puff = document.createElement("canvas"); puff.width = puff.height = 32;
    const pg = puff.getContext("2d");
    if (pg) { const gr = pg.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)"); pg.fillStyle = gr; pg.fillRect(0, 0, 32, 32); }
    const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ size: 0.3, map: new THREE.CanvasTexture(puff), vertexColors: true, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false }));
    dust.frustumCulled = false; scene.add(dust);
    const setDust = (idx: number) => {
      for (let k = 0; k < DUST; k++) {
        const age = Math.floor(k / 3) + 1, j = idx - age * 2;
        const p = res.frames[Math.max(0, j)], p0 = res.frames[Math.max(0, j - 1)];
        const speed = j > 0 ? Math.hypot(p.x - p0.x, p.y - p0.y) / DT : 0;
        const side = (k % 3) - 1, seed = Math.sin(j * 12.9898 + k * 78.233) * 43758.5453, rnd = seed - Math.floor(seed);
        const back = -0.7, sideOff = side * 0.45;
        dustPos[k * 3] = p.x + Math.cos(p.theta) * back - Math.sin(p.theta) * sideOff + (rnd - 0.5) * 0.3;
        dustPos[k * 3 + 1] = p.lvl * FH + 0.05 + age * 0.05 + rnd * 0.1;
        dustPos[k * 3 + 2] = p.y + Math.sin(p.theta) * back + Math.cos(p.theta) * sideOff + (rnd - 0.5) * 0.3;
        const a = speed > 0.3 && j > 0 ? Math.min(1, speed / 3) * (1 - age / 13) * 0.45 : 0;
        dustCol[k * 3] = 0.75 * a; dustCol[k * 3 + 1] = 0.68 * a; dustCol[k * 3 + 2] = 0.55 * a;
      }
      dustGeo.attributes.position.needsUpdate = true; dustGeo.attributes.color.needsUpdate = true;
    };
    const trail = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0x5eb8b2 }));
    const pts = new Float32Array(res.frames.length * 3);
    res.frames.forEach((f, i) => { pts[i * 3] = f.x; pts[i * 3 + 1] = f.lvl * FH + 0.08; pts[i * 3 + 2] = f.y; });
    trail.geometry.setAttribute("position", new THREE.BufferAttribute(pts, 3));
    trail.frustumCulled = false; scene.add(trail);

    let follow = latest.current.eff === "follow";
    const camTarget = new THREE.Vector3();
    const setFrame = (i: number) => {
      const idx = Math.max(0, Math.min(res.frames.length - 1, i));
      const f = res.frames[idx], t = idx * DT;
      robotRoot.position.set(f.x, f.lvl * FH, f.y); robotRoot.rotation.y = -f.theta;
      trail.geometry.setDrawRange(0, idx + 1);
      setDust(idx);
      for (const w of kitWheels) w.obj.rotation.z = -(w.side === "l" ? wa.l[idx] : wa.r[idx]) * w.spin;
      for (const a of robotAnims) {
        if (a.anim.kind === "wheel") a.obj.rotation.z = -(a.anim.side === "l" ? wa.l[idx] : wa.r[idx]);
        else if (a.anim.kind === "leg" && f.lg) {
          // Real servo angles from the sketch. Leg index: 0 FL, 1 FR, 2 RL, 3 RR. A larger hip angle turns the leg
          // clockwise seen from above (all hip servos mounted the same way up); a smaller knee angle lifts the foot.
          const i = (a.anim.front ? 0 : 2) + (a.anim.side === "l" ? 0 : 1);
          a.obj.rotation.y = -((f.lg[i] - 90) * Math.PI) / 180;
          a.obj.position.y = a.anim.pivot[1] * VOXEL + Math.max(0, Math.min(1, (80 - f.lg[4 + i]) / 40)) * 0.12;
        }
        else if (a.anim.kind === "leg") {
          // Trot: diagonal pairs swing together. The leg sweeps about its hip and lifts while it swings forward.
          const ph = (a.anim.side === "l" ? wa.l[idx] : wa.r[idx]) * 0.5 + a.anim.phase * Math.PI;
          a.obj.rotation.y = Math.sin(ph) * 0.32 * (a.anim.side === "l" ? 1 : -1);
          a.obj.position.y = a.anim.pivot[1] * VOXEL + Math.max(0, Math.cos(ph)) * 0.09;
        }
        else a.obj.position.z = (a.anim.dir * (f.cc ? 0.12 : 0)); // jaws close inward on held cargo
      }
      floorUpdates.forEach((u) => u(t));
      elevUpdate(f.ep);
      machineUpdate(f);
      if (follow) {
        camTarget.set(f.x, f.lvl * FH + 0.4, f.y);
        const want = new THREE.Vector3(f.x - Math.cos(f.theta) * 5, f.lvl * FH + 3.2, f.y - Math.sin(f.theta) * 5);
        camera.position.lerp(want, 0.25); controls.target.lerp(camTarget, 0.35);
      }
      dirty = true;
    };
    api.current = {
      setFrame,
      setOverlays: (o) => { ov.set(o); dirty = true; },
      setMode: (m) => {
        follow = m === "follow";
        const cx = ARENA.w / 2, cz = ARENA.h / 2;
        if (m === "orbit") { camera.position.set(cx, 30 + top * 1.6, cz + 30 + top); controls.target.set(cx, top, cz); }
        if (m === "top") { camera.position.set(cx, 52 + top * 2, cz + 0.01); controls.target.set(cx, top, cz); }
        if (m === "iso") { camera.position.set(cx + 30 + top, 28 + top * 1.4, cz + 30 + top); controls.target.set(cx, top, cz); }
        dirty = true;
      },
    };
    const ro = new ResizeObserver(() => { const { w, h } = resize(); camera.aspect = w / h; camera.updateProjectionMatrix(); dirty = true; });
    ro.observe(el);
    const { w, h } = resize(); camera.aspect = w / h; camera.updateProjectionMatrix();
    api.current.setMode(latest.current.eff);
    setFrame(latest.current.frame);
    // Dev measurement hook (?perf in the URL): real draw calls and triangles submitted, and CPU time spent in render().
    const perfOn = typeof location !== "undefined" && new URLSearchParams(location.search).has("perf");
    const perf = { frames: 0, cpuMs: 0, calls: 0, triangles: 0 };
    if (perfOn) (window as unknown as { __pgPerf?: typeof perf }).__pgPerf = perf;
    const loop = () => {
      if (stop) return;
      controls.update();
      if (dirty) {
        const t0 = perfOn ? performance.now() : 0;
        try { renderer.render(scene, camera); } catch (e) { fail(e); return; }
        dirty = false;
        if (perfOn) { perf.frames++; perf.cpuMs += performance.now() - t0; perf.calls = renderer.info.render.calls; perf.triangles = renderer.info.render.triangles; }
      }
      raf = requestAnimationFrame(loop);
    };
    loop();
    return () => {
      stop = true; cancelAnimationFrame(raf); ro.disconnect(); controls.dispose();
      disposeTree(scene); look.dispose(); renderer.dispose(); renderer.domElement.remove(); api.current = null;
    };
    } catch (e) { fail(e); return; }
  }, [res, bp, quality, kitTick]);

  useEffect(() => { ovLatest.current = overlays; if (overlays) api.current?.setOverlays(overlays); }, [overlays]);
  useEffect(() => {
    try { api.current?.setMode(eff); api.current?.setFrame(frame); }
    catch (e) { api.current = null; latest.current.onFail?.(e instanceof Error ? `${e.name}: ${e.message}` : String(e)); }
  }, [frame, eff]);
  return <div ref={host} className="h-full w-full touch-none" role="img" aria-label="3D replay of the run. Drag to rotate, scroll to zoom." />;
}
