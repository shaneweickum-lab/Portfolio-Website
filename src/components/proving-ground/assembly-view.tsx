"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RENDER_SETTINGS, type Quality } from "@/game/proving-ground/quality";
import { GRID, boxOf, type Diagnostics, type RobotGraph } from "@/game/proving-ground/blueprint/graph";
import { getDef } from "@/game/proving-ground/blueprint/registry";

const CELL = 0.25;

/** The assembly workshop's 3D view: every placed part as a box, the selection lit, the centre of mass and of thrust marked. */
export function AssemblyView({ graph, selected, diag, quality, onSelect, onFail }: {
  graph: RobotGraph; selected: string[]; diag: Diagnostics; quality?: Quality; onSelect: (id: string, additive: boolean) => void; onFail?: () => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const live = useRef<{ update: (g: RobotGraph, sel: string[], d: Diagnostics) => void } | null>(null);
  const cbs = useRef({ onSelect, onFail });
  const latest = useRef({ graph, selected, diag });
  useEffect(() => { cbs.current = { onSelect, onFail }; latest.current = { graph, selected, diag }; });

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const q = RENDER_SETTINGS[quality ?? "medium"];
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: q.antialias });
    } catch { cbs.current.onFail?.(); return; }
    renderer.setPixelRatio(Math.min(q.pixelRatioCap, window.devicePixelRatio || 1));
    renderer.domElement.style.cssText = "display:block;width:100%;height:100%";
    el.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0e1819);
    scene.add(new THREE.HemisphereLight(0xdcecff, 0x1b2a30, 1.1));
    const sun = new THREE.DirectionalLight(0xffffff, 1.0);
    sun.position.set(6, 10, 4);
    scene.add(sun);
    const W = GRID.x * CELL, D = GRID.z * CELL;
    const floor = new THREE.GridHelper(Math.max(W, D), Math.max(GRID.x, GRID.z), 0x2f6a68, 0x1f3a3b);
    floor.position.set(0, 0, 0);
    scene.add(floor);
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 60);
    camera.position.set(W * 0.9, W * 0.7, D * 0.9);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0.5, 0);
    controls.enableDamping = true; controls.minDistance = 1.5; controls.maxDistance = 14; controls.maxPolarAngle = Math.PI * 0.49;

    const partsGroup = new THREE.Group();
    const marks = new THREE.Group();
    scene.add(partsGroup, marks);
    const geo = new THREE.BoxGeometry(1, 1, 1);
    const edges = new THREE.EdgesGeometry(geo);
    const edgeMat = new THREE.LineBasicMaterial({ color: 0x0a1112 });
    const mats = new Map<string, THREE.MeshLambertMaterial>();
    const matFor = (color: string) => { let m = mats.get(color); if (!m) { m = new THREE.MeshLambertMaterial({ color }); mats.set(color, m); } return m; };
    const selMat = new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x2dd4bf, emissiveIntensity: 0.55 });
    const comMesh = new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 12), new THREE.MeshBasicMaterial({ color: 0xff4d6d, depthTest: false }));
    const cotMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.09), new THREE.MeshBasicMaterial({ color: 0xffd166, depthTest: false }));
    comMesh.renderOrder = cotMesh.renderOrder = 10;
    marks.add(comMesh, cotMesh);

    // World position of a grid cell corner: x forward, z sideways, centred on the pad.
    const pos = (x: number, y: number, z: number) => new THREE.Vector3((x - GRID.x / 2) * CELL, y * CELL, (z - GRID.z / 2) * CELL);
    const update = (g: RobotGraph, sel: string[], d: Diagnostics) => {
      while (partsGroup.children.length) partsGroup.remove(partsGroup.children[0]);
      const selSet = new Set(sel);
      for (const p of g.parts) {
        const def = getDef(p.def), b = boxOf(p);
        if (!def || !b) continue;
        const m = new THREE.Mesh(geo, selSet.has(p.id) ? selMat : matFor(def.color));
        const lo = pos(b.x0, b.y0, b.z0), hi = pos(b.x1, b.y1, b.z1);
        m.scale.set(hi.x - lo.x - 0.02, hi.y - lo.y - 0.02, hi.z - lo.z - 0.02);
        m.position.set((lo.x + hi.x) / 2, (lo.y + hi.y) / 2, (lo.z + hi.z) / 2);
        m.userData.id = p.id;
        m.add(new THREE.LineSegments(edges, edgeMat));
        partsGroup.add(m);
      }
      comMesh.visible = !!d.com; cotMesh.visible = !!d.cot;
      if (d.com) comMesh.position.copy(pos(d.com[0], d.com[1], d.com[2]));
      if (d.cot) cotMesh.position.copy(pos(d.cot[0], d.cot[1], d.cot[2]));
    };
    live.current = { update };
    update(latest.current.graph, latest.current.selected, latest.current.diag);

    const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
    let down: { x: number; y: number } | null = null;
    const onDown = (e: PointerEvent) => { down = { x: e.clientX, y: e.clientY }; };
    const onUp = (e: PointerEvent) => {
      if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 5) return;
      const r = renderer.domElement.getBoundingClientRect();
      ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ptr, camera);
      const hit = ray.intersectObjects(partsGroup.children, false)[0];
      if (hit) cbs.current.onSelect(hit.object.userData.id as string, e.shiftKey);
    };
    renderer.domElement.addEventListener("pointerdown", onDown);
    renderer.domElement.addEventListener("pointerup", onUp);

    const resize = () => { const w = el.clientWidth || 300, h = el.clientHeight || 200; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); };
    const ro = new ResizeObserver(resize);
    ro.observe(el); resize();
    let stop = false, raf = 0;
    const loop = () => { if (stop) return; controls.update(); renderer.render(scene, camera); raf = requestAnimationFrame(loop); };
    loop();
    return () => {
      stop = true; cancelAnimationFrame(raf); ro.disconnect(); controls.dispose(); live.current = null;
      renderer.domElement.removeEventListener("pointerdown", onDown); renderer.domElement.removeEventListener("pointerup", onUp);
      geo.dispose(); edges.dispose(); edgeMat.dispose(); selMat.dispose(); mats.forEach((m) => m.dispose());
      comMesh.geometry.dispose(); cotMesh.geometry.dispose(); floor.geometry.dispose();
      renderer.dispose(); renderer.domElement.remove();
    };
  }, [quality]);

  useEffect(() => { live.current?.update(graph, selected, diag); }, [graph, selected, diag]);
  return <div ref={host} className="h-full w-full touch-none" role="img" aria-label="3D view of your modular robot. Drag to rotate, tap a part to select it. Red dot: centre of mass. Yellow diamond: centre of drive." />;
}
