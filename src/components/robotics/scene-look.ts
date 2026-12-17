/**
 * The shared "look" for the Proving Ground's 3D views: tone mapping, a sky gradient, a generated studio environment for
 * reflections, sun and rim lights with optional shadow maps, and an upgrade from flat Lambert materials to physically
 * based ones. Each part is switched by the graphics tier (see game/proving-ground/quality.ts). Nothing here touches the
 * simulation.
 */
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RENDER_SETTINGS, type Quality } from "@/game/proving-ground/quality";

export interface LookOptions {
  /** Colour at the horizon; fog uses it so distant geometry melts into the sky. */
  horizon: number;
  zenith: number;
  /** The area the sun's shadow must cover, in world units, centred at (cx, cz). */
  shadowArea: { cx: number; cz: number; w: number; d: number; height: number };
  sunDir?: [number, number, number];
}

export interface Look { sun: THREE.DirectionalLight; dispose: () => void }

function gradientTexture(zenith: number, horizon: number): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas"); c.width = 2; c.height = 256;
  const g = c.getContext("2d"); if (!g) return null;
  const grad = g.createLinearGradient(0, 0, 0, 256);
  const z = new THREE.Color(zenith), h = new THREE.Color(horizon);
  grad.addColorStop(0, `#${z.getHexString()}`); grad.addColorStop(0.7, `#${h.getHexString()}`); grad.addColorStop(1, `#${h.clone().multiplyScalar(0.8).getHexString()}`);
  g.fillStyle = grad; g.fillRect(0, 0, 2, 256);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Tone mapping, sky, environment and lights. Call once after the renderer and scene exist. */
export function applyLook(renderer: THREE.WebGLRenderer, scene: THREE.Scene, quality: Quality, o: LookOptions): Look {
  const q = RENDER_SETTINGS[quality];
  renderer.toneMapping = q.pbr ? THREE.NeutralToneMapping : THREE.NoToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const bg = gradientTexture(o.zenith, o.horizon);
  scene.background = bg ?? new THREE.Color(o.horizon);
  let envTex: THREE.Texture | null = null, pmrem: THREE.PMREMGenerator | null = null;
  if (q.pbr) {
    pmrem = new THREE.PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    envTex = pmrem.fromScene(room, 0.04).texture;
    room.traverse((n) => { const m = n as THREE.Mesh; m.geometry?.dispose(); (m.material as THREE.Material | undefined)?.dispose?.(); });
    scene.environment = envTex;
    scene.environmentIntensity = 0.45;
  }
  scene.add(new THREE.HemisphereLight(0xcfe6ff, 0x1a2622, q.pbr ? 0.55 : 1.05));
  const sun = new THREE.DirectionalLight(0xffe9cf, q.pbr ? 1.8 : 1.1);
  // A late-afternoon sun (about 35 degrees up) so shadows stretch out from objects instead of hiding beneath them.
  const [dx, dy, dz] = o.sunDir ?? [0.85, 0.72, 0.5];
  const a = o.shadowArea, reach = Math.max(a.w, a.d);
  sun.position.set(a.cx + dx * reach, a.height + dy * reach, a.cz + dz * reach);
  sun.target.position.set(a.cx, 0, a.cz);
  scene.add(sun, sun.target);
  if (q.shadows) {
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    sun.castShadow = true;
    sun.shadow.mapSize.set(q.shadows, q.shadows);
    const cam = sun.shadow.camera, half = reach * 0.7;
    cam.left = -half; cam.right = half; cam.top = half; cam.bottom = -half;
    cam.near = 0.5; cam.far = reach * 3 + a.height * 2;
    cam.updateProjectionMatrix();
    sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
  }
  // A cool rim light from behind gives edges definition against the dark sky.
  const rim = new THREE.DirectionalLight(0x8fd4ff, q.pbr ? 0.7 : 0.35);
  rim.position.set(a.cx - dx * reach, a.height + reach * 0.5, a.cz - dz * reach * 2);
  rim.target.position.set(a.cx, 0, a.cz);
  scene.add(rim, rim.target);
  return {
    sun,
    dispose: () => { bg?.dispose(); envTex?.dispose(); pmrem?.dispose(); },
  };
}

/**
 * Swap Lambert materials for standard (PBR) ones on the medium and high tiers, keeping colour, vertex colours,
 * transparency and emissive, and turn on shadow casting and receiving. Shared materials stay shared.
 */
export function upgradeMaterials(root: THREE.Object3D, quality: Quality, opts: { cast?: boolean; receive?: boolean } = {}) {
  const q = RENDER_SETTINGS[quality];
  const swapped = new Map<THREE.Material, THREE.Material>();
  root.traverse((n) => {
    const mesh = n as THREE.Mesh;
    if (!mesh.isMesh) return;
    const old = mesh.material as THREE.Material;
    if (Array.isArray(old)) return;
    const lit = (old as THREE.MeshLambertMaterial).isMeshLambertMaterial;
    if (lit && q.shadows) {
      mesh.castShadow = (opts.cast ?? true) && !old.transparent && !mesh.userData.noCast;
      mesh.receiveShadow = opts.receive ?? true;
    }
    if (!lit || !q.pbr) return;
    let next = swapped.get(old);
    if (!next) {
      const l = old as THREE.MeshLambertMaterial;
      const lum = l.color.r * 0.3 + l.color.g * 0.59 + l.color.b * 0.11;
      next = new THREE.MeshStandardMaterial({
        color: l.color.clone(), vertexColors: l.vertexColors, transparent: l.transparent, opacity: l.opacity,
        emissive: l.emissive.clone(), side: l.side, depthWrite: l.depthWrite, map: l.map,
        // Brighter painted parts read as satin, darker ones as rough; a touch of metal everywhere for reflections.
        roughness: 0.62 - 0.2 * Math.min(1, lum), metalness: 0.18,
      });
      swapped.set(old, next);
      old.dispose();
    }
    mesh.material = next;
  });
}

/** A soft dark disc, for a contact shadow where real shadows are off. */
export function contactShadow(w: number, d: number, strength = 0.55): THREE.Mesh {
  const c = document.createElement("canvas"); c.width = c.height = 64;
  const g = c.getContext("2d");
  if (g) { const gr = g.createRadialGradient(32, 32, 4, 32, 32, 32); gr.addColorStop(0, `rgba(0,0,0,${strength})`); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2;
  return m;
}
