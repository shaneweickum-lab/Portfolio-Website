"use client";

/**
 * Light 3D views built from nano-voxel assets: the workbench (a robot you can orbit and click parts on) and the
 * arena replay. three.js is loaded only by pages that use these components.
 */
import { useEffect, useRef } from "react";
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
    if (Array.isArray(mat)) mat.forEach((x) => x.dispose()); else mat?.dispose();
  });
}

function lights(scene: THREE.Scene) {
  scene.add(new THREE.HemisphereLight(0xdcecff, 0x1b2a30, 1.05));
  const sun = new THREE.DirectionalLight(0xffffff, 1.1);
  sun.position.set(6, 10, 4);
  scene.add(sun);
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
      const pivot: [number, number, number] = g.anim.kind === "wheel" ? g.anim.pivot : [0, 0, 0];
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
  useEffect(() => { selRef.current = selected; cbs.current = { onSelect, onFail }; ovRef.current = overlays; viewRef.current = view; });

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let stop = false, raf = 0;
    let ctx: ReturnType<typeof makeRenderer>;
    try { ctx = makeRenderer(el, quality); } catch { cbs.current.onFail?.(); return; }
    const { renderer, resize } = ctx;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0e1819);
    lights(scene);
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 50);
    camera.position.set(2.6, 1.7, 2.6);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0.45, 0);
    controls.enableDamping = true; controls.minDistance = 1.5; controls.maxDistance = 6; controls.maxPolarAngle = Math.PI * 0.49;
    controls.autoRotate = true; controls.autoRotateSpeed = 0.8;
    controls.addEventListener("start", () => { controls.autoRotate = false; });

    // Assembly platform, floor markings, measuring edge, gantry and storage (see geometry/workshop.ts).
    scene.add(shapesMesh(workshopShapes(), "high")); // the room is cheap and static: always full detail
    scene.fog = new THREE.Fog(0x0e1819, 7, 16);
    // Soft contact shadow under the robot: a radial-gradient disc (no shadow maps, so it costs one quad on every device).
    const sh = document.createElement("canvas"); sh.width = sh.height = 64;
    const sg = sh.getContext("2d");
    if (sg) { const gr = sg.createRadialGradient(32, 32, 4, 32, 32, 32); gr.addColorStop(0, "rgba(0,0,0,0.55)"); gr.addColorStop(1, "rgba(0,0,0,0)"); sg.fillStyle = gr; sg.fillRect(0, 0, 64, 64); }
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.5), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sh), transparent: true, depthWrite: false }));
    shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.012; scene.add(shadow);
    scene.add(new THREE.GridHelper(3.4, 17, 0x2f6a68, 0x1f3a3b));
    const { group, meshes } = buildRobot(bp, quality);
    group.position.set(0, 0, 0);
    scene.add(group);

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
      if (Math.abs(k - want) > 0.002) { k += (want - k) * 0.18; movers.forEach((base, o) => { const e = EXPLODE[slotOf(o)] ?? [0, 0, 0]; o.position.set(base.x + e[0] * k, base.y + e[1] * k, base.z + e[2] * k); }); }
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
      disposeTree(scene); renderer.dispose(); renderer.domElement.remove(); live.current = null;
    };
    // Rebuild when the blueprint's parts change; the selection highlight is applied separately below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bp.chassis, bp.drive, bp.motor, bp.battery, bp.cpu, bp.sensors.join(","), bp.extras.join(","), quality]);

  useEffect(() => { live.current?.highlight(selected); }, [selected]);
  useEffect(() => { if (overlays) live.current?.overlays(overlays); }, [overlays]);
  useEffect(() => { if (view) live.current?.view(view); }, [view]);
  return <div ref={host} className="h-full w-full touch-none" role="img" aria-label="3D view of your robot. Drag to rotate, click a part to choose it." />;
}

/** The arena replay in voxel 3D. Rebuilt for each run; the frame is applied cheaply as it changes. */
export type CamMode = "follow" | "orbit" | "top" | "iso";
export function ArenaView({ res, bp, frame, follow = false, mode, quality, onFail, overlays }: { res: RunResult; bp: Blueprint; frame: number; follow?: boolean; mode?: CamMode; quality?: Quality; onFail?: () => void; overlays?: OverlayFlags }) {
  const host = useRef<HTMLDivElement>(null);
  const api = useRef<{ setFrame: (i: number) => void; setMode: (m: CamMode) => void; setOverlays: (o: OverlayFlags) => void } | null>(null);
  const ovLatest = useRef(overlays);
  const eff: CamMode = mode ?? (follow ? "follow" : "orbit");
  const latest = useRef({ frame, eff, onFail });
  useEffect(() => { latest.current = { frame, eff, onFail }; });

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let stop = false, raf = 0, dirty = true;
    let ctx: ReturnType<typeof makeRenderer>;
    try { ctx = makeRenderer(el, quality); } catch { latest.current.onFail?.(); return; }
    const { renderer, resize } = ctx;
    const world = res.world;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0d1a1b);
    scene.fog = new THREE.Fog(0x0d1a1b, 40 + (res.world.levels - 1) * 20, 90 + (res.world.levels - 1) * 30);
    lights(scene);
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
      if (fw.pits.some((p) => Math.hypot(cx - p.x, cy - p.y) < p.r)) continue;
      tiles.push({ x: i, y: -1, z: j, c: (i + j) % 2 === 0 ? 0x1d3a38 : 0x1a3432 });
    }
    layer.add(voxelMesh(tiles, 1));
    for (const p of fw.pits) {
      const hole = new THREE.Mesh(new THREE.CylinderGeometry(p.r, p.r * 0.9, 1.2, 24), new THREE.MeshBasicMaterial({ color: 0x020304 }));
      hole.position.set(p.x, -0.6, p.y);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(p.r, 0.08, 6, 32), new THREE.MeshBasicMaterial({ color: 0xc0504d }));
      rim.rotation.x = Math.PI / 2; rim.position.set(p.x, 0.02, p.y);
      layer.add(hole, rim);
    }
    const goal = new THREE.Group();
    const ring = new THREE.Mesh(new THREE.TorusGeometry(res.world.goal.r, 0.12, 8, 40), new THREE.MeshBasicMaterial({ color: 0xe0b84c }));
    ring.rotation.x = Math.PI / 2; ring.position.y = 0.05;
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(res.world.goal.r, res.world.goal.r, 3, 32, 1, true), new THREE.MeshBasicMaterial({ color: 0xe0b84c, transparent: true, opacity: 0.12, side: THREE.DoubleSide }));
    beam.position.y = 1.5;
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
    const rockMat = new THREE.MeshLambertMaterial({ vertexColors: true });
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
    let machineUpdate: (f: { cp?: number; go?: number; cx?: number; cy?: number; cc?: number; sx?: number; sy?: number; ss?: number }) => void = () => {};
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
      const crateMesh = world.crate ? shapesMesh(props.crateShapes(CRATE_R * 2), quality) : null;
      if (crateMesh) scene.add(crateMesh);
      machineUpdate = (f) => {
        rings.forEach((g, i) => { const done = (f.cp ?? 0) > i; g.children.forEach((m) => (((m as THREE.Mesh).material) as THREE.MeshBasicMaterial).color.setHex(done ? 0x7fd18b : (f.cp ?? 0) === i ? 0x6fd3e0 : 0x3d7f88)); g.scale.y = done ? 0.4 : 1; });
        if (door && btn) { const open = !!f.go; door.position.y = open ? -1.5 : 1.3; (btn.material as THREE.MeshLambertMaterial).color.setHex(open ? 0x7fd18b : 0xffc850); }
        if (scoutMesh) {
          const out = f.ss !== undefined && f.ss !== 0 && f.sx !== undefined && f.sy !== undefined;
          scoutMesh.visible = out;
          if (out) { scoutMesh.position.set(f.sx!, f.ss === 1 ? 2.2 : 0.2, f.sy!); }
        }
        if (crateMesh && f.cx !== undefined && f.cy !== undefined) crateMesh.position.set(f.cx, CRATE_R + (f.cc ? 0.5 : 0), f.cy);
      };
    }
    const { group: robot, anims: robotAnims } = buildRobot(bp, quality);
    const wa = wheelAngles(res.frames);
    const ov = makeOverlays(bp); robot.add(ov.group); if (ovLatest.current) ov.set(ovLatest.current);
    const robotRoot = new THREE.Group(); robotRoot.add(robot); robot.position.set(0, 0, 0); scene.add(robotRoot);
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
      for (const a of robotAnims) {
        if (a.anim.kind === "wheel") a.obj.rotation.z = -(a.anim.side === "l" ? wa.l[idx] : wa.r[idx]);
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
        renderer.render(scene, camera); dirty = false;
        if (perfOn) { perf.frames++; perf.cpuMs += performance.now() - t0; perf.calls = renderer.info.render.calls; perf.triangles = renderer.info.render.triangles; }
      }
      raf = requestAnimationFrame(loop);
    };
    loop();
    return () => {
      stop = true; cancelAnimationFrame(raf); ro.disconnect(); controls.dispose();
      disposeTree(scene); renderer.dispose(); renderer.domElement.remove(); api.current = null;
    };
  }, [res, bp, quality]);

  useEffect(() => { ovLatest.current = overlays; if (overlays) api.current?.setOverlays(overlays); }, [overlays]);
  useEffect(() => { api.current?.setMode(eff); api.current?.setFrame(frame); }, [frame, eff]);
  return <div ref={host} className="h-full w-full touch-none" role="img" aria-label="3D replay of the run. Drag to rotate, scroll to zoom." />;
}
