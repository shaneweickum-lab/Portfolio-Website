"use client";

/**
 * The live 3D scene behind the title screen and main menu: a test pad at dusk under floodlights, a robot driving laps
 * around a goal beacon, rocks, dust in the light, and hangars fading into fog. Purely decorative: it runs no simulation
 * and reads nothing from the player's session except the graphics tier.
 */
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RENDER_SETTINGS, type Quality } from "@/game/proving-ground/quality";
import { STARTER_BLUEPRINT } from "@/game/robotics/parts";
import { rockMesh } from "@/game/geometry/terrain";
import { buildRobotAuto } from "@/components/robotics/voxel-scene";
import { kitReady, loadKit } from "@/components/robotics/kit-robot";
import { applyLook, upgradeMaterials } from "@/components/robotics/scene-look";

export type BackdropShot = "intro" | "menu";

const hash = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const PAD_R = 15, LAP_R = 6.5, SPEED = 2.2;

function softDot(): THREE.CanvasTexture {
  const c = document.createElement("canvas"); c.width = c.height = 32;
  const g = c.getContext("2d");
  if (g) { const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); }
  return new THREE.CanvasTexture(c);
}

export function TitleBackdrop({ shot, quality = "medium" }: { shot: BackdropShot; quality?: Quality }) {
  const host = useRef<HTMLDivElement>(null);
  const shotRef = useRef(shot);
  useEffect(() => { shotRef.current = shot; }, [shot]);
  // The real-hardware robot loads in the background; the scene rebuilds with it when it arrives (the voxel robot shows until then).
  const [kitTick, setKitTick] = useState(0);
  useEffect(() => {
    if (kitReady(STARTER_BLUEPRINT, quality, true)) return;
    let alive = true;
    loadKit(STARTER_BLUEPRINT, quality, true).then(() => { if (alive) setKitTick((t) => t + 1); }, () => { /* keep the voxel robot */ });
    return () => { alive = false; };
  }, [quality]);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const q = RENDER_SETTINGS[quality];
    let renderer: THREE.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: q.antialias, alpha: true }); } catch { return; }
    renderer.setPixelRatio(Math.min(q.pixelRatioCap, window.devicePixelRatio || 1));
    Object.assign(renderer.domElement.style, { display: "block", width: "100%", height: "100%" });
    el.appendChild(renderer.domElement);
    const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

    const scene = new THREE.Scene();
    const look = applyLook(renderer, scene, quality, { zenith: 0x02060a, horizon: 0x0f2422, shadowArea: { cx: 0, cz: 0, w: PAD_R * 2, d: PAD_R * 2, height: 2 }, sunDir: [-0.8, 0.55, 0.6] });
    scene.fog = new THREE.FogExp2(0x0f2422, 0.022);
    // Dusk: dimmer than the arena so the floodlights and beacon carry the scene.
    look.sun.intensity *= 0.6;
    if (scene.environment) scene.environmentIntensity = 0.22;
    scene.traverse((n) => { if ((n as THREE.HemisphereLight).isHemisphereLight) (n as THREE.HemisphereLight).intensity *= 0.55; });
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 300);
    const textures: THREE.Texture[] = [];

    // The pad: chequered tiles inside a circle, a dark apron beyond, and a glowing kerb ring.
    {
      const tiles: [number, number][] = [];
      for (let i = -PAD_R; i < PAD_R; i++) for (let j = -PAD_R; j < PAD_R; j++) if (Math.hypot(i + 0.5, j + 0.5) < PAD_R - 0.3) tiles.push([i, j]);
      const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.98, 0.2, 0.98), new THREE.MeshLambertMaterial({ color: 0xffffff }), tiles.length);
      const m = new THREE.Matrix4(), c = new THREE.Color();
      tiles.forEach(([i, j], k) => { m.setPosition(i + 0.5, -0.1, j + 0.5); mesh.setMatrixAt(k, m); mesh.setColorAt(k, c.setHex((i + j) % 2 === 0 ? 0x1d3a38 : 0x183230)); });
      mesh.userData.noCast = true; scene.add(mesh);
      const apron = new THREE.Mesh(new THREE.CircleGeometry(160, 48), new THREE.MeshLambertMaterial({ color: 0x0a1513 }));
      apron.rotation.x = -Math.PI / 2; apron.position.y = -0.21; apron.userData.noCast = true; scene.add(apron);
      const kerb = new THREE.Mesh(new THREE.TorusGeometry(PAD_R, 0.28, 10, 96), new THREE.MeshLambertMaterial({ color: 0x26302f }));
      kerb.rotation.x = Math.PI / 2; kerb.position.y = 0.02; scene.add(kerb);
      const glow = new THREE.Mesh(new THREE.TorusGeometry(PAD_R, 0.05, 6, 128), new THREE.MeshBasicMaterial({ color: 0x5eb8b2 }));
      glow.rotation.x = Math.PI / 2; glow.position.y = 0.3; scene.add(glow);
      const lane = new THREE.Mesh(new THREE.RingGeometry(LAP_R - 0.04, LAP_R + 0.04, 96), new THREE.MeshBasicMaterial({ color: 0x5eb8b2, transparent: true, opacity: 0.25 }));
      lane.rotation.x = -Math.PI / 2; lane.position.y = 0.01; scene.add(lane);
    }
    // Rocks around the lap.
    const rockMat = new THREE.MeshLambertMaterial({ vertexColors: true, color: 0xa89a88 });
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + hash(i) * 0.5, d = 9 + hash(i + 3) * 4.5, r = 0.5 + hash(i + 7) * 0.9;
      const rm = rockMesh(r, 100 + i, q.detail);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(rm.positions, 3)); geo.setAttribute("normal", new THREE.BufferAttribute(rm.normals, 3));
      geo.setAttribute("color", new THREE.BufferAttribute(rm.colors, 3)); geo.setIndex(new THREE.BufferAttribute(rm.indices, 1));
      const mesh = new THREE.Mesh(geo, rockMat); mesh.position.set(Math.cos(a) * d, r * 0.55, Math.sin(a) * d); scene.add(mesh);
    }
    // Goal beacon in the middle, lit by its own glow.
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.4, 7, 40, 1, true), new THREE.MeshBasicMaterial({ color: 0xe0b84c, transparent: true, opacity: 0.12, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
    beam.position.y = 3.5; scene.add(beam);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.1, 8, 48), new THREE.MeshBasicMaterial({ color: 0xe0b84c }));
    ring.rotation.x = Math.PI / 2; ring.position.y = 0.06; scene.add(ring);
    const beaconLight = new THREE.PointLight(0xffc860, 6, 14, 1.6); beaconLight.position.set(0, 1.2, 0); scene.add(beaconLight);
    // Floodlight masts with visible beams.
    const mastMat = new THREE.MeshLambertMaterial({ color: 0x3a4646 }), lampMat = new THREE.MeshBasicMaterial({ color: 0xfff1c8 });
    const coneMat = new THREE.MeshBasicMaterial({ color: 0xfff1c8, transparent: true, opacity: 0.018, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    for (let i = 0; i < 4; i++) {
      const a = Math.PI / 4 + (i * Math.PI) / 2, d = PAD_R + 3, H = 13, x = Math.cos(a) * d, z = Math.sin(a) * d;
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.25, H, 8), mastMat); mast.position.set(x, H / 2, z); scene.add(mast);
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.45, 0.7), lampMat); lamp.position.set(x, H, z); lamp.lookAt(0, 0, 0); scene.add(lamp);
      const len = Math.hypot(d, H) * 0.95;
      const cone = new THREE.Mesh(new THREE.ConeGeometry(3.2, len, 24, 1, true), coneMat);
      cone.position.set(x / 2, H / 2, z / 2); cone.lookAt(x, H, z); cone.rotateX(Math.PI / 2); scene.add(cone); // narrow end at the lamp
    }
    // Hangars and gantries in the distance.
    const hangarMat = new THREE.MeshLambertMaterial({ color: 0x14201f });
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + hash(i + 40), d = 45 + hash(i + 41) * 30;
      const w = 6 + hash(i + 42) * 10, h = 4 + hash(i + 43) * 12;
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 6 + hash(i + 44) * 8), hangarMat); b.position.set(Math.cos(a) * d, h / 2 - 0.2, Math.sin(a) * d); b.rotation.y = -a; b.userData.noCast = true; scene.add(b);
      if (hash(i + 45) > 0.5) { const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff5a4f })); beacon.position.set(Math.cos(a) * d, h + 0.1, Math.sin(a) * d); beacon.userData.blink = hash(i) * 6; scene.add(beacon); }
    }
    // The robot.
    const { group: robot, anims, wheels } = buildRobotAuto(STARTER_BLUEPRINT, quality, true);
    const robotRoot = new THREE.Group(); robotRoot.add(robot); robotRoot.scale.setScalar(1.25); scene.add(robotRoot);
    upgradeMaterials(scene, quality);
    // Dust hanging in the floodlights.
    const N = q.detail === 1 ? 160 : 380;
    const dustPos = new Float32Array(N * 3);
    const seeds = Array.from({ length: N }, (_, i) => [hash(i * 3.1) * 2 - 1, hash(i * 7.7), hash(i * 5.3) * 2 - 1, hash(i * 9.9)]);
    const dustGeo = new THREE.BufferGeometry(); dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
    const dotTex = softDot(); textures.push(dotTex);
    const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ size: 0.16, map: dotTex, color: 0xd8e8e4, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }));
    dust.frustumCulled = false; scene.add(dust);
    // Tyre marks behind the robot.
    const TRAIL = 90;
    const trailPos = new Float32Array(TRAIL * 3);
    const trailGeo = new THREE.BufferGeometry(); trailGeo.setAttribute("position", new THREE.BufferAttribute(trailPos, 3));
    const trail = new THREE.Line(trailGeo, new THREE.LineBasicMaterial({ color: 0x5eb8b2, transparent: true, opacity: 0.6 }));
    trail.frustumCulled = false; scene.add(trail);

    // Camera shots: the intro hugs the robot; the menu pulls back and leaves room on the left for the menu.
    const camPos = new THREE.Vector3(), camAim = new THREE.Vector3(), wantPos = new THREE.Vector3(), wantAim = new THREE.Vector3();
    let first = true;
    const placeCamera = (t: number, dt: number, phi: number, rx: number, rz: number, aspect: number) => {
      if (shotRef.current === "intro") {
        // From the far side of the pad, a little off the line through the beacon so its beam stays clear: the robot
        // drives under the title with the rocks, masts and hangars behind it, and nothing comes between it and the lens.
        const a = phi + Math.PI - 1.0; // keeps the camera-to-robot line about 2.7 m from the beam's axis
        // Portrait screens are narrow, so pull back further to keep the robot below the title.
        const tall = aspect < 1;
        wantPos.set(Math.cos(a) * (tall ? 9 : 5), tall ? 3.6 : 2.8, Math.sin(a) * (tall ? 9 : 5));
        wantAim.set(rx, tall ? 3.4 : 2.3, rz);
      } else {
        const a = -0.6 + t * 0.03, wide = aspect > 1.1;
        wantPos.set(Math.cos(a) * 31, 13, Math.sin(a) * 31);
        // Aim left of centre on wide screens so the pad sits to the right of the menu.
        const side = new THREE.Vector3(-Math.sin(a), 0, Math.cos(a)).multiplyScalar(wide ? 9 : 0);
        wantAim.set(side.x, 0.5, side.z);
      }
      if (first) { camPos.copy(wantPos); camAim.copy(wantAim); first = false; }
      // Frame-rate independent easing: the glide from the intro shot to the menu takes about two seconds anywhere.
      const rate = shotRef.current === "intro" ? 6 : 1.6;
      const k = 1 - Math.exp(-rate * dt);
      camPos.lerp(wantPos, k); camAim.lerp(wantAim, Math.min(1, k * 1.5));
      camera.position.copy(camPos); camera.lookAt(camAim);
    };

    const resize = () => { const w = el.clientWidth || 300, h = el.clientHeight || 200; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); };
    resize();
    const ro = new ResizeObserver(resize); ro.observe(el);

    let raf = 0, last = 0, stop = false, prevT = 0;
    const minGap = q.detail === 1 ? 33 : 0;
    const t0 = performance.now();
    const frame = (now: number) => {
      if (stop) return;
      if (!still) raf = requestAnimationFrame(frame);
      if (document.hidden || now - last < minGap) return;
      last = now;
      const t = still ? 4 : (now - t0) / 1000;
      const phi = (t * SPEED) / LAP_R;
      const rx = Math.cos(phi) * LAP_R, rz = Math.sin(phi) * LAP_R;
      robotRoot.position.set(rx, 0, rz); robotRoot.rotation.y = -(phi + Math.PI / 2);
      for (const a of anims) if (a.anim.kind === "wheel") a.obj.rotation.z = -(t * SPEED) / 0.32;
      for (const w of wheels) w.obj.rotation.z = -((t * SPEED) / 0.3) * w.spin;
      for (let k = 0; k < TRAIL; k++) { const p = phi - k * 0.012; trailPos[k * 3] = Math.cos(p) * LAP_R; trailPos[k * 3 + 1] = 0.02; trailPos[k * 3 + 2] = Math.sin(p) * LAP_R; }
      trailGeo.attributes.position.needsUpdate = true;
      for (let i = 0; i < N; i++) {
        const [sx, sy, sz, sp] = seeds[i];
        dustPos[i * 3] = sx * PAD_R + Math.sin(t * 0.2 + i) * 0.6;
        dustPos[i * 3 + 1] = ((sy * 9 + t * (0.08 + sp * 0.15)) % 9);
        dustPos[i * 3 + 2] = sz * PAD_R + Math.cos(t * 0.17 + i) * 0.6;
      }
      dustGeo.attributes.position.needsUpdate = true;
      (beam.material as THREE.MeshBasicMaterial).opacity = 0.09 + 0.06 * (0.5 + 0.5 * Math.sin(t * 2.2));
      beaconLight.intensity = 5 + 1.5 * Math.sin(t * 2.2);
      scene.traverse((n) => { if (n.userData.blink !== undefined) n.visible = Math.sin(t * 2 + n.userData.blink) > 0.3; });
      const dt = Math.min(0.25, Math.max(0, t - prevT)); prevT = t;
      placeCamera(t, still ? 1 : dt, phi, rx, rz, camera.aspect);
      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      stop = true; cancelAnimationFrame(raf); ro.disconnect();
      scene.traverse((n) => {
        const m = n as THREE.Mesh;
        m.geometry?.dispose();
        const mat = m.material as THREE.Material | THREE.Material[] | undefined;
        (Array.isArray(mat) ? mat : mat ? [mat] : []).forEach((x) => x.dispose());
      });
      textures.forEach((x) => x.dispose()); look.dispose(); renderer.dispose(); renderer.domElement.remove();
    };
  }, [quality, kitTick]);

  return <div ref={host} aria-hidden className="absolute inset-0" />;
}
