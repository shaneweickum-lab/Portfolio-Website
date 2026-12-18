"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { loadModel } from "@/components/robotics/kit-robot";
import type { ModelId } from "@/game/proving-ground/models";

/** One real part at the centre of the view, framed to fit. Drag to rotate, scroll or pinch to zoom. */
export function PartViewer({ id }: { id: ModelId }) {
  const host = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<{ status: "loading" | "ready" | "error"; mm?: string }>({ status: "loading" });
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let stop = false, raf = 0;
    let renderer: THREE.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); } catch { queueMicrotask(() => setState({ status: "error" })); return; }
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.domElement.style.cssText = "display:block;width:100%;height:100%";
    el.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    const pm = new THREE.PMREMGenerator(renderer);
    scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    const key = new THREE.DirectionalLight(0xffffff, 1.4); key.position.set(2, 3, 2); scene.add(key);
    const camera = new THREE.PerspectiveCamera(35, 1, 0.01, 50);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true; controls.autoRotate = true; controls.autoRotateSpeed = 1.2; controls.enablePan = false;
    const fit = () => { const w = el.clientWidth || 300, h = el.clientHeight || 200; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); };
    const ro = new ResizeObserver(fit); ro.observe(el); fit();
    let model: THREE.Object3D | null = null;
    loadModel(id).then((src) => {
      if (stop) return;
      model = src.clone(true);
      const box = new THREE.Box3().setFromObject(model);
      const size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
      model.position.sub(c);
      scene.add(model);
      const r = Math.max(size.x, size.y, size.z) / 2 || 0.05;
      camera.position.set(r * 2.6, r * 1.8, r * 2.6); controls.target.set(0, 0, 0); camera.near = r / 50; camera.far = r * 40; camera.updateProjectionMatrix();
      setState({ status: "ready", mm: `${Math.round(size.x * 1000)} × ${Math.round(size.y * 1000)} × ${Math.round(size.z * 1000)} mm, true size, as measured on the model` });
    }, () => { if (!stop) setState({ status: "error" }); });
    const loop = () => { if (stop) return; controls.update(); renderer.render(scene, camera); raf = requestAnimationFrame(loop); };
    loop();
    return () => {
      stop = true; cancelAnimationFrame(raf); ro.disconnect(); controls.dispose();
      // Geometry and materials are shared with the model cache, so they are not disposed here.
      (scene.environment as THREE.Texture | null)?.dispose(); pm.dispose(); renderer.dispose(); renderer.domElement.remove();
    };
  }, [id]);
  return (
    <div className="relative h-full w-full touch-none">
      <div ref={host} className="h-full w-full" role="img" aria-label="3D view of the selected part. Drag to rotate." />
      <p className="pointer-events-none absolute inset-x-0 bottom-1 px-2 text-center text-[0.65rem] text-muted">
        {state.status === "loading" ? "Loading the model…" : state.status === "error" ? "This part's 3D model could not be shown on this device." : state.mm}
      </p>
    </div>
  );
}
