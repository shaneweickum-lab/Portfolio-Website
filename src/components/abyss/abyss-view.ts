/**
 * Side-view drawing of a dive, canvas 2D, no libraries. The camera follows the submersible; a strip on the right shows the
 * whole course. Water darkens with depth using Beer-Lambert attenuation (k = 0.045 per metre, a clear-ocean value used for
 * look only; it does not affect the simulation).
 */
import { lightFraction } from "@/engine/physics/fluid";
import type { AbyssFrame } from "@/game/abyss/sim";
import { currentAt, seabedAt, type AbyssWorld } from "@/game/abyss/world";

const K = 0.045;
const water = (depth: number) => {
  const f = Math.max(0.03, lightFraction(depth, K));
  return `rgb(${Math.round(8 + 30 * f)},${Math.round(20 + 110 * f)},${Math.round(36 + 150 * f)})`;
};

export function drawDive(ctx: CanvasRenderingContext2D, w: AbyssWorld, f: AbyssFrame, width: number, height: number, opts: { tether: boolean; t: number }) {
  const mapW = Math.max(70, Math.round(width * 0.16));
  const vw = width - mapW;
  // Camera: about 90 m across, centred on the sub, never above the surface.
  const span = 90, s = vw / span;
  const cx = Math.min(Math.max(f.x, span / 2), Math.max(span / 2, w.width - span / 2));
  const top = Math.max(-8, f.z - (height / s) * 0.45);
  const X = (x: number) => (x - cx) * s + vw / 2, Z = (z: number) => (z - top) * s;
  ctx.clearRect(0, 0, width, height);
  // Water, banded by depth.
  for (let py = 0; py < height; py += 6) { ctx.fillStyle = water(top + py / s); ctx.fillRect(0, py, vw, 6); }
  // Sky and ship.
  if (Z(0) > 0) { ctx.fillStyle = "#1d2b33"; ctx.fillRect(0, 0, vw, Z(0)); ctx.fillStyle = "#9fb6c2"; ctx.fillRect(X(w.ship.x) - 14, Z(0) - 7, 28, 7); }
  // Currents: faint arrows in each layer, scaled by speed now.
  ctx.strokeStyle = "rgba(200,230,255,0.25)"; ctx.lineWidth = 1;
  for (const c of w.currents) {
    const v = currentAt(w, (c.top + c.bottom) / 2, opts.t);
    for (let x = Math.floor((cx - span / 2) / 12) * 12; x < cx + span / 2; x += 12) {
      for (let z = c.top + 4; z < c.bottom; z += 10) {
        const a = X(x + ((opts.t * v * 3) % 12)), b = Z(z), l = v * 10 * s * 0.6;
        ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(a + l, b); ctx.lineTo(a + l - Math.sign(l) * 3, b - 2); ctx.stroke();
      }
    }
  }
  // Seabed.
  ctx.fillStyle = "#2a241c"; ctx.beginPath(); ctx.moveTo(0, height);
  for (let px = 0; px <= vw; px += 3) ctx.lineTo(px, Z(seabedAt(w, cx + (px - vw / 2) / s)));
  ctx.lineTo(vw, height); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#5a4a34"; ctx.lineWidth = 2; ctx.beginPath();
  for (let px = 0; px <= vw; px += 3) { const y = Z(seabedAt(w, cx + (px - vw / 2) / s)); if (px === 0) ctx.moveTo(px, y); else ctx.lineTo(px, y); }
  ctx.stroke();
  for (const o of w.outcrops) { ctx.fillStyle = "#3b342a"; ctx.beginPath(); ctx.arc(X(o.x), Z(o.z), o.r * s, 0, Math.PI * 2); ctx.fill(); }
  // Target and its ping.
  const ring = ((opts.t % 3) / 3) * 6;
  ctx.strokeStyle = `rgba(95,224,200,${1 - ring / 6})`; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(X(w.target.x), Z(w.target.z), (1 + ring) * s, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = "#5fe0c8"; ctx.fillRect(X(w.target.x) - 0.8 * s, Z(w.target.z) - 0.8 * s, 1.6 * s, 1.6 * s);
  // Tether.
  if (opts.tether) { ctx.strokeStyle = "rgba(240,208,112,0.7)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(X(w.ship.x), Z(0)); ctx.quadraticCurveTo(X((w.ship.x + f.x) / 2), Z(f.z * 0.7), X(f.x), Z(f.z)); ctx.stroke(); }
  // Submersible: hull, ballast level, thrust wash.
  const sx = X(f.x), sz = Z(f.z), r = Math.max(6, 0.9 * s);
  if (Math.abs(f.th) > 0.05) { ctx.fillStyle = "rgba(255,255,255,0.18)"; ctx.beginPath(); ctx.ellipse(sx - Math.sign(f.th) * r * 1.8, sz, r * Math.abs(f.th), r * 0.35, 0, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = "#e8c34a"; ctx.beginPath(); ctx.ellipse(sx, sz, r * 1.3, r * 0.8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "rgba(20,60,120,0.85)"; ctx.fillRect(sx - r * 0.6, sz + r * 0.5 - r * f.fill, r * 1.2, r * f.fill);
  ctx.fillStyle = "#fff8"; ctx.beginPath(); ctx.arc(sx + r * 0.7, sz - r * 0.1, r * 0.25, 0, Math.PI * 2); ctx.fill();
  // Depth scale.
  ctx.fillStyle = "rgba(255,255,255,0.55)"; ctx.font = "11px ui-sans-serif, system-ui"; ctx.textAlign = "left";
  const stepM = span > 60 ? 20 : 10;
  for (let z = Math.ceil(top / stepM) * stepM; Z(z) < height; z += stepM) if (z >= 0) { ctx.fillRect(0, Z(z), 6, 1); ctx.fillText(`${z} m`, 9, Z(z) + 4); }

  // Overview strip: the whole course squeezed into the right-hand column.
  const ox = vw, ow = mapW, oz = height / Math.max(10, w.maxDepth * 1.05), oxs = ow / w.width;
  ctx.fillStyle = "#06121a"; ctx.fillRect(ox, 0, ow, height);
  ctx.fillStyle = "#2a241c"; ctx.beginPath(); ctx.moveTo(ox, height);
  for (let px = 0; px <= ow; px += 1) ctx.lineTo(ox + px, seabedAt(w, px / oxs) * oz);
  ctx.lineTo(ox + ow, height); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#5fe0c8"; ctx.fillRect(ox + w.target.x * oxs - 2, w.target.z * oz - 2, 4, 4);
  ctx.fillStyle = "#e8c34a"; ctx.beginPath(); ctx.arc(ox + f.x * oxs, Math.max(3, f.z * oz), 3, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.15)"; ctx.strokeRect(ox + 0.5, 0.5, ow - 1, height - 1);
}
