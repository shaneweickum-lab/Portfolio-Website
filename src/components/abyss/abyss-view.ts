/**
 * Side-view drawing of a dive, canvas 2D, no libraries. The camera follows the submersible; a strip on the right shows the
 * whole course. Water darkens with depth using Beer-Lambert attenuation (k = 0.045 per metre, a clear-ocean value used for
 * look only; it does not affect the simulation). Every decoration (pebbles, kelp, snow, glow) comes from a hash of world
 * position, so the same dive always looks the same and nothing here feeds back into the physics.
 *
 * `clock` is wall time for ambient motion (light shafts, snow, kelp); `frame.t` is simulation time.
 */
import { lightFraction } from "@/engine/physics/fluid";
import type { AbyssFrame } from "@/game/abyss/sim";
import { currentAt, seabedAt, type AbyssWorld } from "@/game/abyss/world";

const K = 0.045;
const TAU = Math.PI * 2;
const hash = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const mod = (a: number, n: number) => ((a % n) + n) % n;
const light = (depth: number) => Math.max(0, lightFraction(Math.max(0, depth), K));
const waterRgb = (depth: number): [number, number, number] => {
  const f = Math.max(0.02, light(depth));
  return [Math.round(3 + 22 * f), Math.round(10 + 118 * f), Math.round(22 + 160 * f)];
};
const rgb = (c: [number, number, number], a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

export interface DiveViewOptions {
  tether: boolean;
  /** Wall-clock seconds for ambient animation. */
  clock: number;
  /** Every frame of the dive and the index being shown, for the trail, facing and bubbles. */
  frames: AbyssFrame[];
  index: number;
  /** Set false for a clean picture (title screens): no overview strip, no depth scale. */
  hud?: boolean;
}

export function drawDive(ctx: CanvasRenderingContext2D, w: AbyssWorld, f: AbyssFrame, width: number, height: number, o: DiveViewOptions) {
  const hud = o.hud !== false;
  const mapW = hud ? Math.max(64, Math.round(width * 0.15)) : 0;
  const vw = width - mapW;
  const span = vw < 500 ? 60 : 90, s = vw / span;
  const cx = clamp(f.x, span / 2, Math.max(span / 2, w.width - span / 2));
  const top = Math.max(-10, f.z - (height / s) * 0.45);
  const bottom = top + height / s;
  const X = (x: number) => (x - cx) * s + vw / 2, Z = (z: number) => (z - top) * s;
  const WX = (px: number) => cx + (px - vw / 2) / s;
  const t = o.clock;
  const deep = 1 - light(f.z);

  ctx.save();
  ctx.beginPath(); ctx.rect(0, 0, vw, height); ctx.clip();

  // Water: one smooth gradient sampled by depth.
  const g = ctx.createLinearGradient(0, 0, 0, height);
  for (let i = 0; i <= 10; i++) g.addColorStop(i / 10, rgb(waterRgb(top + (i / 10) * (bottom - top))));
  ctx.fillStyle = g; ctx.fillRect(0, 0, vw, height);

  // Distant ridges, drawn at reduced speed so the scene has depth when the camera moves.
  const ref = seabedAt(w, f.x);
  for (const [par, alpha, lift] of [[0.35, 0.2, 0.8], [0.6, 0.28, 0.9]] as const) {
    ctx.fillStyle = `rgba(2,8,16,${alpha})`; ctx.beginPath(); ctx.moveTo(0, height);
    for (let px = 0; px <= vw; px += 6) {
      const wx = cx * par + (px - vw / 2) / s;
      const z = ref * lift - ref * 0.12 * (1 + Math.sin(wx * 0.045 + par * 7) * 0.8 + Math.sin(wx * 0.013 + par * 3) * 0.6);
      ctx.lineTo(px, Z(z));
    }
    ctx.lineTo(vw, height); ctx.closePath(); ctx.fill();
  }

  // Light shafts from the surface, fading by 70 m.
  if (top < 70) {
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    const z0 = Math.max(0, top), ey = Z(70);
    for (let i = Math.floor(WX(0) / 9) - 3; i < WX(vw) / 9 + 2; i++) {
      if (hash(i) < 0.35) continue;
      const sway = Math.sin(t * 0.25 + i * 1.7) * 1.2;
      const x0 = i * 9 + hash(i + 7) * 6 + sway, wdt = 1.2 + hash(i + 3) * 2.5, slant = 14;
      const lg = ctx.createLinearGradient(0, Z(0), 0, ey);
      const a = 0.05 + 0.07 * hash(i + 11) * (0.6 + 0.4 * Math.sin(t * 0.6 + i));
      lg.addColorStop(0, `rgba(170,225,255,${a})`); lg.addColorStop(1, "rgba(170,225,255,0)");
      const k0 = z0 / 70;
      ctx.fillStyle = lg; ctx.beginPath();
      ctx.moveTo(X(x0 + slant * k0), Z(z0)); ctx.lineTo(X(x0 + wdt * (1 + 2 * k0) + slant * k0), Z(z0));
      ctx.lineTo(X(x0 + wdt * 3 + slant), ey); ctx.lineTo(X(x0 + slant), ey); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }

  // Sky, sun, waves and the support ship.
  if (Z(0) > 0) {
    const waveY = (px: number) => Z(0) + Math.sin(WX(px) * 0.55 + t * 1.6) * 0.18 * s + Math.sin(WX(px) * 1.3 - t * 2.3) * 0.08 * s;
    const sky = ctx.createLinearGradient(0, 0, 0, Z(0));
    sky.addColorStop(0, "#071119"); sky.addColorStop(1, "#38596a");
    ctx.fillStyle = sky; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(vw, 0);
    for (let px = vw; px >= 0; px -= 4) ctx.lineTo(px, waveY(px));
    ctx.closePath(); ctx.fill();
    const sun = ctx.createRadialGradient(vw * 0.78, Z(0) * 0.35, 0, vw * 0.78, Z(0) * 0.35, Math.max(40, Z(0)));
    sun.addColorStop(0, "rgba(255,236,190,0.35)"); sun.addColorStop(1, "rgba(255,236,190,0)");
    ctx.fillStyle = sun; ctx.fillRect(0, 0, vw, Z(0));
    ctx.strokeStyle = "rgba(210,240,255,0.55)"; ctx.lineWidth = 1.5; ctx.beginPath();
    for (let px = 0; px <= vw; px += 4) { if (px === 0) ctx.moveTo(px, waveY(px)); else ctx.lineTo(px, waveY(px)); }
    ctx.stroke();
    drawShip(ctx, X(w.ship.x), Z(0) + Math.sin(t * 1.1) * 0.1 * s, s, t);
  }

  // Currents: streaks drifting with the flow.
  for (const c of w.currents) {
    if (c.bottom < top || c.top > bottom) continue;
    const v = currentAt(w, (c.top + c.bottom) / 2, f.t);
    if (Math.abs(v) < 0.02) continue;
    ctx.strokeStyle = `rgba(190,230,255,${clamp(0.08 + Math.abs(v) * 0.15, 0, 0.3)})`; ctx.lineWidth = 1;
    for (let k = 0; k < 26; k++) {
      const z = c.top + hash(k * 3.1 + c.phase) * (c.bottom - c.top);
      const x = cx - span / 2 + mod(hash(k * 7.7 + c.top) * span + t * v * 4, span);
      const l = clamp(Math.abs(v) * 4, 1, 6) * Math.sign(v);
      ctx.beginPath(); ctx.moveTo(X(x), Z(z)); ctx.lineTo(X(x + l), Z(z)); ctx.stroke();
    }
  }

  // Seabed: sediment gradient, a lit rim, pebbles, and life that changes with depth.
  const floorY = (px: number) => Z(seabedAt(w, WX(px)));
  let minY = height;
  for (let px = 0; px <= vw; px += 8) minY = Math.min(minY, floorY(px));
  if (minY < height) {
    const sg = ctx.createLinearGradient(0, minY, 0, height);
    sg.addColorStop(0, "#4a3d2c"); sg.addColorStop(0.25, "#2d251b"); sg.addColorStop(1, "#110d09");
    ctx.fillStyle = sg; ctx.beginPath(); ctx.moveTo(0, height);
    for (let px = 0; px <= vw; px += 3) ctx.lineTo(px, floorY(px));
    ctx.lineTo(vw, height); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,0.22)"; ctx.lineWidth = 1;
    for (const d of [1.2, 2.8, 5]) {
      ctx.beginPath();
      for (let px = 0; px <= vw; px += 6) { const y = floorY(px) + d * s + Math.sin(WX(px) * 0.4 + d) * 0.3 * s; if (px === 0) ctx.moveTo(px, y); else ctx.lineTo(px, y); }
      ctx.stroke();
    }
    ctx.strokeStyle = "rgba(160,140,105,0.55)"; ctx.lineWidth = 2; ctx.beginPath();
    for (let px = 0; px <= vw; px += 3) { const y = floorY(px); if (px === 0) ctx.moveTo(px, y); else ctx.lineTo(px, y); }
    ctx.stroke();
    for (let i = Math.floor(WX(0) / 0.9); i < WX(vw) / 0.9; i++) {
      const x = i * 0.9 + hash(i) * 0.6, z = seabedAt(w, x), y = Z(z);
      if (y > height + 10 || y < -10) continue;
      const h = hash(i + 0.37);
      if (h < 0.45) { ctx.fillStyle = h < 0.2 ? "#6b5c45" : "#3d3326"; ctx.beginPath(); ctx.ellipse(X(x), y + 0.15 * s, (0.15 + h * 0.4) * s, (0.08 + h * 0.18) * s, 0, 0, TAU); ctx.fill(); }
      else if (h > 0.93 && z < 45) drawKelp(ctx, X(x), y, s, t, i);
      else if (h > 0.9 && z >= 45 && z < 400) drawSeaPen(ctx, X(x), y, s, t, i);
      else if (h > 0.86 && z >= 200) { const p = 0.5 + 0.5 * Math.sin(t * 1.3 + i); ctx.fillStyle = `rgba(110,255,220,${0.25 + 0.45 * p})`; ctx.beginPath(); ctx.arc(X(x), y - 0.1 * s, 0.12 * s + 1, 0, TAU); ctx.fill(); }
    }
  }

  // Outcrops: irregular, shaded rocks.
  for (const [k, oc] of w.outcrops.entries()) {
    const ox = X(oc.x), oy = Z(oc.z), r = oc.r * s;
    if (ox + r * 1.2 < 0 || ox - r * 1.2 > vw || oy + r * 1.2 < 0 || oy - r * 1.2 > height) continue;
    const rg = ctx.createRadialGradient(ox - r * 0.35, oy - r * 0.4, r * 0.1, ox, oy, r * 1.1);
    rg.addColorStop(0, "#6a5c48"); rg.addColorStop(0.6, "#3a3227"); rg.addColorStop(1, "#16120d");
    ctx.fillStyle = rg; ctx.beginPath();
    for (let j = 0; j < 11; j++) { const a = (j / 11) * TAU, rr = r * (0.82 + 0.3 * hash(k * 13 + j)); const px = ox + Math.cos(a) * rr, py = oy + Math.sin(a) * rr; if (j === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); }
    ctx.closePath(); ctx.fill();
  }

  // The sub's track.
  const from = Math.max(0, o.index - 600);
  if (o.index > from + 1) {
    ctx.strokeStyle = "rgba(255,226,140,0.18)"; ctx.lineWidth = 1; ctx.setLineDash([3, 5]); ctx.beginPath();
    for (let i = from; i <= o.index; i += 2) { const p = o.frames[i]; if (i === from) ctx.moveTo(X(p.x), Z(p.z)); else ctx.lineTo(X(p.x), Z(p.z)); }
    ctx.stroke(); ctx.setLineDash([]);
  }

  // Darkness: the deeper, the less sunlight reaches anything.
  const dg = ctx.createLinearGradient(0, 0, 0, height);
  for (let i = 0; i <= 8; i++) dg.addColorStop(i / 8, `rgba(0,3,8,${0.82 * (1 - light(top + (i / 8) * (bottom - top)))})`);
  ctx.fillStyle = dg; ctx.fillRect(0, 0, vw, height);

  // Target beacon: glows and pings so it is visible in the dark.
  const tx = X(w.target.x), ty = Z(w.target.z);
  const glow = ctx.createRadialGradient(tx, ty, 0, tx, ty, 5 * s);
  glow.addColorStop(0, "rgba(95,224,200,0.45)"); glow.addColorStop(1, "rgba(95,224,200,0)");
  ctx.fillStyle = glow; ctx.fillRect(tx - 5 * s, ty - 5 * s, 10 * s, 10 * s);
  for (const ph of [0, 0.5]) {
    const ring = mod(t / 2.4 + ph, 1);
    ctx.strokeStyle = `rgba(95,224,200,${0.7 * (1 - ring)})`; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(tx, ty, (0.8 + ring * 7) * s, 0, TAU); ctx.stroke();
  }
  ctx.fillStyle = "#1c3c38"; ctx.fillRect(tx - 0.7 * s, ty - 0.45 * s, 1.4 * s, 0.9 * s);
  ctx.strokeStyle = "#5fe0c8"; ctx.lineWidth = 1; ctx.strokeRect(tx - 0.7 * s, ty - 0.45 * s, 1.4 * s, 0.9 * s);
  ctx.beginPath(); ctx.moveTo(tx, ty - 0.45 * s); ctx.lineTo(tx, ty - 1.3 * s); ctx.stroke();
  ctx.fillStyle = Math.sin(t * 5) > 0 ? "#bffff0" : "#2f7d70"; ctx.beginPath(); ctx.arc(tx, ty - 1.35 * s, 0.14 * s + 1, 0, TAU); ctx.fill();

  // Tether: a sagging cable back to the ship.
  if (o.tether) {
    const ax = X(w.ship.x), ay = Z(0), bx = X(f.x), by = Z(f.z);
    const sag = Math.min(12, Math.hypot(f.x - w.ship.x, f.z) * 0.15) * s;
    ctx.strokeStyle = "rgba(240,208,112,0.75)"; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(ax, ay);
    ctx.quadraticCurveTo((ax + bx) / 2 - sag * 0.3, Math.max(ay, by) + sag * 0.4, bx, by); ctx.stroke();
  }

  // Marine snow: two layers, the nearer one larger and faster.
  const drift = currentAt(w, f.z, f.t);
  for (const [layer, n, size, par] of [[0, 70, 0.9, 0.6], [1, 45, 1.6, 1]] as const) {
    for (let i = 0; i < n; i++) {
      const seed = i * 2.3 + layer * 101;
      const u = mod(hash(seed) * vw - cx * s * par + Math.sin(t * 0.3 + seed) * 6 - drift * t * 8 * par, vw);
      const v = mod(hash(seed + 1) * height - top * s * par + t * (3 + 4 * hash(seed + 2)) * par, height);
      const a = (0.12 + 0.3 * hash(seed + 3)) * (0.35 + 0.65 * (1 - deep * 0.6));
      ctx.fillStyle = `rgba(220,235,245,${a})`; ctx.fillRect(u, v, size, size);
    }
  }

  // Submersible.
  const sx = X(f.x), sz = Z(f.z), r = clamp(0.9 * s, 7, 22);
  const prev = o.frames[Math.max(0, o.index - 4)];
  const dir = Math.abs(f.th) > 0.05 ? Math.sign(f.th) : prev && Math.abs(f.x - prev.x) > 0.02 ? Math.sign(f.x - prev.x) : 1;
  if (f.z > 18 && f.hp > 0) drawHeadlight(ctx, sx, sz, r, dir, s, deep);
  drawSub(ctx, sx, sz, r, dir, f, o.frames[Math.max(0, o.index - 1)], t);

  // Vignette.
  const vg = ctx.createRadialGradient(vw / 2, height / 2, Math.min(vw, height) * 0.35, vw / 2, height / 2, Math.hypot(vw, height) * 0.6);
  vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(0,0,0,0.45)");
  ctx.fillStyle = vg; ctx.fillRect(0, 0, vw, height);

  // Depth scale.
  if (hud) {
  ctx.font = "11px ui-sans-serif, system-ui"; ctx.textAlign = "left";
  const stepM = span > 60 ? 20 : 10;
  for (let z = Math.ceil(top / stepM) * stepM; Z(z) < height; z += stepM) if (z >= 0) {
    ctx.fillStyle = "rgba(255,255,255,0.5)"; ctx.fillRect(0, Z(z), 8, 1);
    ctx.fillStyle = "rgba(0,0,0,0.45)"; ctx.fillText(`${z} m`, 12, Z(z) + 5);
    ctx.fillStyle = "rgba(255,255,255,0.7)"; ctx.fillText(`${z} m`, 11, Z(z) + 4);
  }
  }
  ctx.restore();

  if (hud) drawOverview(ctx, w, o, vw, mapW, height, { left: cx - span / 2, right: cx + span / 2, top, bottom }, t);
}

function drawShip(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, t: number) {
  const L = 11 * s, H = 1.6 * s;
  ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 0.9) * 0.015);
  ctx.fillStyle = "#1f2a31"; ctx.beginPath();
  ctx.moveTo(-L / 2, -H); ctx.lineTo(L / 2 + 0.6 * s, -H); ctx.lineTo(L / 2 - 0.4 * s, 0.7 * s); ctx.lineTo(-L / 2 + 0.3 * s, 0.7 * s); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#b5462f"; ctx.fillRect(-L / 2 + 0.3 * s, 0.25 * s, L - 0.7 * s, 0.45 * s);
  ctx.fillStyle = "#d7e0e5"; ctx.fillRect(0.5 * s, -H - 1.6 * s, 3.2 * s, 1.6 * s); ctx.fillRect(1.2 * s, -H - 2.6 * s, 1.8 * s, 1 * s);
  ctx.fillStyle = "#7fb7d0"; for (let i = 0; i < 3; i++) ctx.fillRect((0.8 + i * 0.95) * s, -H - 1.25 * s, 0.6 * s, 0.4 * s);
  // A-frame crane over the stern.
  ctx.strokeStyle = "#e3b341"; ctx.lineWidth = Math.max(1.5, 0.18 * s); ctx.beginPath();
  ctx.moveTo(-L / 2 + 0.6 * s, -H); ctx.lineTo(-L / 2 - 0.6 * s, -H - 3 * s); ctx.lineTo(-L / 2 + 1.8 * s, -H); ctx.stroke();
  ctx.restore();
}

function drawKelp(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, t: number, i: number) {
  const h = (2 + hash(i + 5) * 4) * s;
  ctx.strokeStyle = "rgba(70,120,60,0.8)"; ctx.lineWidth = Math.max(1, 0.15 * s); ctx.beginPath(); ctx.moveTo(x, y);
  for (let k = 1; k <= 8; k++) { const f = k / 8; ctx.lineTo(x + Math.sin(t * 0.9 + i + f * 3) * f * 0.6 * s, y - h * f); }
  ctx.stroke();
}

function drawSeaPen(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, t: number, i: number) {
  const h = (0.8 + hash(i + 9) * 1.2) * s, lean = Math.sin(t * 0.5 + i) * 0.15 * s;
  ctx.strokeStyle = "rgba(210,120,140,0.75)"; ctx.lineWidth = Math.max(1, 0.1 * s);
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + lean, y - h); ctx.stroke();
  ctx.fillStyle = "rgba(240,160,170,0.6)"; ctx.beginPath(); ctx.ellipse(x + lean, y - h, 0.12 * s + 1, 0.35 * s, 0, 0, TAU); ctx.fill();
}

function drawHeadlight(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, dir: number, s: number, deep: number) {
  const len = 16 * s, a = clamp(deep, 0.15, 1);
  ctx.save(); ctx.globalCompositeOperation = "lighter";
  const lg = ctx.createLinearGradient(x, y, x + dir * len, y);
  lg.addColorStop(0, `rgba(255,240,200,${0.28 * a})`); lg.addColorStop(1, "rgba(255,240,200,0)");
  ctx.fillStyle = lg; ctx.beginPath();
  ctx.moveTo(x + dir * r * 1.2, y - r * 0.2); ctx.lineTo(x + dir * len, y - len * 0.38); ctx.lineTo(x + dir * len, y + len * 0.42); ctx.lineTo(x + dir * r * 1.2, y + r * 0.25); ctx.closePath(); ctx.fill();
  const halo = ctx.createRadialGradient(x, y, 0, x, y, 6 * s);
  halo.addColorStop(0, `rgba(255,230,180,${0.18 * a})`); halo.addColorStop(1, "rgba(255,230,180,0)");
  ctx.fillStyle = halo; ctx.fillRect(x - 6 * s, y - 6 * s, 12 * s, 12 * s);
  ctx.restore();
}

function drawSub(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, dir: number, f: AbyssFrame, prev: AbyssFrame | undefined, t: number) {
  if (f.hp <= 0) {
    // Destroyed: scattered hull fragments.
    ctx.fillStyle = "#b8901f";
    for (let k = 0; k < 9; k++) { const a = hash(k) * TAU, d = r * (0.6 + 1.6 * hash(k + 4)); ctx.save(); ctx.translate(x + Math.cos(a) * d, y + Math.sin(a) * d); ctx.rotate(a * 3); ctx.fillRect(-r * 0.25, -r * 0.08, r * 0.5, r * 0.16); ctx.restore(); }
    return;
  }
  // Thruster bubbles behind the stern, rising as they go.
  const pow = Math.abs(f.th) + Math.abs(f.tv) * 0.5;
  if (pow > 0.05) for (let k = 0; k < 12; k++) {
    const b = mod(t * (1.5 + pow) + k / 12, 1);
    const bx = x - dir * (r * 1.9 + b * r * 3.5 * Math.max(0.4, Math.abs(f.th))), by = y + Math.sin(k * 2.3 + t * 5) * r * 0.25 - b * r * 1.2;
    ctx.strokeStyle = `rgba(220,240,255,${0.55 * (1 - b)})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(bx, by, (1 - b) * r * 0.14 + 1, 0, TAU); ctx.stroke();
  }
  // Water pushed out while the pump empties the tank.
  if (prev && prev.fill - f.fill > 0.0005) for (let k = 0; k < 6; k++) {
    const b = mod(t * 1.2 + k / 6, 1);
    ctx.strokeStyle = `rgba(230,245,255,${0.6 * (1 - b)})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x + Math.sin(k * 1.9 + t * 3) * r * 0.4, y - r - b * r * 3, r * 0.1 + 1, 0, TAU); ctx.stroke();
  }
  ctx.save(); ctx.translate(x, y); ctx.scale(dir, 1);
  // Stern shroud and propeller blur.
  ctx.fillStyle = "#59636b"; ctx.beginPath(); ctx.roundRect(-1.85 * r, -0.42 * r, 0.5 * r, 0.84 * r, 0.12 * r); ctx.fill();
  ctx.fillStyle = `rgba(200,220,230,${0.2 + 0.5 * Math.min(1, Math.abs(f.th))})`; ctx.beginPath(); ctx.ellipse(-1.92 * r, 0, 0.08 * r, 0.38 * r * (0.6 + 0.4 * Math.abs(Math.sin(t * 40))), 0, 0, TAU); ctx.fill();
  // Fins.
  ctx.fillStyle = "#c99b25"; ctx.beginPath(); ctx.moveTo(-1.2 * r, -0.55 * r); ctx.lineTo(-1.6 * r, -0.95 * r); ctx.lineTo(-1.45 * r, -0.4 * r); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-1.2 * r, 0.55 * r); ctx.lineTo(-1.6 * r, 0.95 * r); ctx.lineTo(-1.45 * r, 0.4 * r); ctx.closePath(); ctx.fill();
  // Body and sail.
  const bg = ctx.createLinearGradient(0, -0.78 * r, 0, 0.78 * r);
  bg.addColorStop(0, "#ffe68a"); bg.addColorStop(0.45, "#e8c34a"); bg.addColorStop(1, "#8a6a12");
  ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(-1.45 * r, -0.75 * r, 2.85 * r, 1.5 * r, 0.75 * r); ctx.fill();
  ctx.fillStyle = "#d4ad38"; ctx.beginPath(); ctx.roundRect(-0.55 * r, -1.18 * r, 0.9 * r, 0.55 * r, 0.16 * r); ctx.fill();
  // Ballast gauge on the flank.
  ctx.fillStyle = "rgba(10,20,30,0.75)"; ctx.fillRect(-0.95 * r, 0.05 * r, 1.05 * r, 0.38 * r);
  ctx.fillStyle = "#2f7fd0"; ctx.fillRect(-0.95 * r, 0.05 * r, 1.05 * r * clamp(f.fill, 0, 1), 0.38 * r);
  ctx.strokeStyle = "rgba(255,255,255,0.4)"; ctx.lineWidth = 0.8; ctx.strokeRect(-0.95 * r, 0.05 * r, 1.05 * r, 0.38 * r);
  // Viewport.
  const vp = ctx.createRadialGradient(1.0 * r, -0.2 * r, 0, 0.95 * r, -0.1 * r, 0.38 * r);
  vp.addColorStop(0, "#d8fbff"); vp.addColorStop(0.5, "#4ab3d6"); vp.addColorStop(1, "#0d3a4d");
  ctx.fillStyle = vp; ctx.beginPath(); ctx.arc(0.95 * r, -0.1 * r, 0.34 * r, 0, TAU); ctx.fill();
  ctx.strokeStyle = "#6b5414"; ctx.lineWidth = Math.max(1, 0.08 * r); ctx.stroke();
  // Highlight and a blinking navigation light.
  ctx.strokeStyle = "rgba(255,255,255,0.45)"; ctx.lineWidth = Math.max(1, 0.06 * r); ctx.beginPath(); ctx.moveTo(-1.0 * r, -0.55 * r); ctx.lineTo(0.6 * r, -0.55 * r); ctx.stroke();
  if (Math.sin(t * 3) > 0.2) { ctx.fillStyle = "#ff5a4f"; ctx.beginPath(); ctx.arc(-0.1 * r, -1.25 * r, 0.09 * r + 0.8, 0, TAU); ctx.fill(); }
  // Damage: cracks once the hull is below half.
  if (f.hp < 50) {
    ctx.strokeStyle = `rgba(40,10,0,${0.4 + (50 - f.hp) / 80})`; ctx.lineWidth = 1; ctx.beginPath();
    ctx.moveTo(-0.3 * r, -0.7 * r); ctx.lineTo(-0.1 * r, -0.3 * r); ctx.lineTo(-0.35 * r, 0); ctx.lineTo(-0.15 * r, 0.3 * r);
    if (f.hp < 25) { ctx.moveTo(0.4 * r, 0.7 * r); ctx.lineTo(0.2 * r, 0.35 * r); ctx.lineTo(0.45 * r, 0.1 * r); }
    ctx.stroke();
  }
  ctx.restore();
}

function drawOverview(ctx: CanvasRenderingContext2D, w: AbyssWorld, o: DiveViewOptions, ox: number, ow: number, height: number, view: { left: number; right: number; top: number; bottom: number }, t: number) {
  const pad = 6, oz = (height - pad * 2) / Math.max(10, w.maxDepth * 1.05), oxs = ow / w.width;
  const Y = (z: number) => pad + Math.max(0, z) * oz;
  ctx.save(); ctx.beginPath(); ctx.rect(ox, 0, ow, height); ctx.clip();
  const g = ctx.createLinearGradient(0, 0, 0, height);
  g.addColorStop(0, "#0c3550"); g.addColorStop(0.3, "#06182a"); g.addColorStop(1, "#02070d");
  ctx.fillStyle = g; ctx.fillRect(ox, 0, ow, height);
  ctx.fillStyle = "#3a3024"; ctx.beginPath(); ctx.moveTo(ox, height);
  for (let px = 0; px <= ow; px += 1) ctx.lineTo(ox + px, Y(seabedAt(w, px / oxs)));
  ctx.lineTo(ox + ow, height); ctx.closePath(); ctx.fill();
  // Camera window.
  ctx.strokeStyle = "rgba(255,255,255,0.35)"; ctx.lineWidth = 1;
  ctx.strokeRect(ox + clamp(view.left, 0, w.width) * oxs, Y(view.top), Math.max(3, (Math.min(view.right, w.width) - Math.max(0, view.left)) * oxs), Math.max(3, (view.bottom - Math.max(0, view.top)) * oz));
  // Path so far.
  ctx.strokeStyle = "rgba(255,226,140,0.7)"; ctx.beginPath();
  const step = Math.max(1, Math.floor(o.index / 400));
  for (let i = 0; i <= o.index; i += step) { const p = o.frames[i]; const px = ox + p.x * oxs, py = Y(p.z); if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); }
  ctx.stroke();
  const pulse = 3 + 2 * Math.abs(Math.sin(t * 2));
  ctx.fillStyle = "rgba(95,224,200,0.35)"; ctx.beginPath(); ctx.arc(ox + w.target.x * oxs, Y(w.target.z), pulse + 2, 0, TAU); ctx.fill();
  ctx.fillStyle = "#5fe0c8"; ctx.fillRect(ox + w.target.x * oxs - 2, Y(w.target.z) - 2, 4, 4);
  const f = o.frames[o.index];
  ctx.fillStyle = "#ffd86a"; ctx.beginPath(); ctx.arc(ox + f.x * oxs, Math.max(4, Y(f.z)), 3, 0, TAU); ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.15)"; ctx.strokeRect(ox + 0.5, 0.5, ow - 1, height - 1);
  ctx.restore();
}
