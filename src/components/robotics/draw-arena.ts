import { DT, type RunResult } from "@/game/robotics/sim";
import { ARENA, BUTTON_R, CRATE_R, gateRects, ROBOT_R, PAD_R, floorOf, innerPad, beltDir, crusherRect, dronePos, floodWet, rollerPos, shutterRects, sweeperTip, windPush, DRONE_R } from "@/game/robotics/world";

/** Draws one frame of a run as a flat 2D map (used as the fallback when WebGL is unavailable, and by the 2D view). */
export function drawArena(ctx: CanvasRenderingContext2D, res: RunResult, fi: number, px: number) {
  const f = res.frames[Math.min(fi, res.frames.length - 1)];
  const floor = Math.max(0, Math.round(f.lvl));
  const w = floorOf(res.world, floor);
  const t = fi * DT;
  ctx.clearRect(0, 0, ARENA.w * px, ARENA.h * px);
  ctx.fillStyle = "#0d1514"; ctx.fillRect(0, 0, ARENA.w * px, ARENA.h * px);
  for (const fl of w.floods) {
    const wet = floodWet(fl, t);
    ctx.fillStyle = wet ? "rgba(60,150,200,0.55)" : "rgba(60,150,200,0.12)";
    ctx.fillRect(fl.x0 * px, 0, fl.w * px, ARENA.h * px);
  }
  for (const b of w.belts) {
    const d = beltDir(b, t);
    ctx.fillStyle = "rgba(220,170,60,0.18)"; ctx.fillRect(b.x0 * px, b.y0 * px, b.w * px, b.h * px);
    ctx.strokeStyle = "rgba(220,170,60,0.8)"; ctx.lineWidth = 1.5;
    for (let i = 0; i < 3; i++) {
      const cx = (b.x0 + b.w * (0.2 + i * 0.3)) * px, cy = (b.y0 + b.h / 2) * px;
      ctx.beginPath(); ctx.moveTo(cx, cy - d * 8); ctx.lineTo(cx, cy + d * 8); ctx.lineTo(cx - 4, cy + d * 3); ctx.moveTo(cx, cy + d * 8); ctx.lineTo(cx + 4, cy + d * 3); ctx.stroke();
    }
  }
  for (const wd of w.winds) {
    const push = windPush(wd, t);
    ctx.fillStyle = "rgba(180,200,230,0.07)"; ctx.fillRect(wd.x0 * px, 0, wd.w * px, ARENA.h * px);
    ctx.strokeStyle = `rgba(190,210,240,${0.15 + Math.min(0.6, Math.abs(push) / 5)})`; ctx.lineWidth = 1.5;
    const dir = Math.sign(push) || 1;
    for (let i = 1; i < 6; i++) { const cx = (wd.x0 + (wd.w * i) / 6) * px; for (let j = 1; j < 4; j++) { const cy = ((ARENA.h * j) / 4) * px; ctx.beginPath(); ctx.moveTo(cx, cy - dir * 6); ctx.lineTo(cx, cy + dir * 6); ctx.stroke(); } }
  }
  for (const p of w.pits) { ctx.fillStyle = "#000"; ctx.beginPath(); ctx.arc(p.x * px, p.y * px, p.r * px, 0, 7); ctx.fill(); ctx.strokeStyle = "#c0504d"; ctx.stroke(); }
  for (const r of w.rocks) { ctx.fillStyle = "#4a4f52"; ctx.beginPath(); ctx.arc(r.x * px, r.y * px, r.r * px, 0, 7); ctx.fill(); }
  ctx.fillStyle = "#b9bcc0";
  for (const s of w.shutters) for (const r of shutterRects(s, t)) ctx.fillRect(r.x0 * px, r.y0 * px, (r.x1 - r.x0) * px, (r.y1 - r.y0) * px);
  ctx.fillStyle = "#d0763c";
  for (const c of w.crushers) { const r = crusherRect(c, t); ctx.fillRect(r.x0 * px, r.y0 * px, (r.x1 - r.x0) * px, (r.y1 - r.y0) * px); ctx.strokeStyle = "rgba(208,118,60,0.35)"; ctx.strokeRect(c.x * px, (c.fromTop ? 0 : ARENA.h - c.len) * px, c.w * px, c.len * px); }
  for (const sw of w.sweepers) { const tip = sweeperTip(sw, t); ctx.strokeStyle = "#e08a4a"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(sw.px * px, sw.py * px); ctx.lineTo(tip.x * px, tip.y * px); ctx.stroke(); }
  for (const rl of w.rollers) { const p = rollerPos(rl, t); ctx.strokeStyle = "rgba(190,140,90,0.3)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(rl.ax * px, rl.ay * px); ctx.lineTo(rl.bx * px, rl.by * px); ctx.stroke(); ctx.fillStyle = "#a9794a"; ctx.beginPath(); ctx.arc(p.x * px, p.y * px, rl.r * px, 0, 7); ctx.fill(); }
  const g = res.world.goal;
  if (floor === res.world.goalLevel) {
    ctx.strokeStyle = "#e0b84c"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(g.x * px, g.y * px, g.r * px, 0, 7); ctx.stroke();
    ctx.fillStyle = "rgba(224,184,76,0.2)"; ctx.fill();
  }
  // Stairs, elevator and buttons on multi-floor maps.
  for (const st of res.world.stairs) {
    if (floor !== st.from && floor !== st.from + 1) continue;
    ctx.fillStyle = "rgba(200,190,160,0.14)"; ctx.fillRect(st.x * px, st.y * px, st.w * px, st.h * px);
    ctx.strokeStyle = "rgba(200,190,160,0.55)"; ctx.lineWidth = 1;
    for (let i = 1; i < 8; i++) { const sx = (st.x + (st.w * i) / 8) * px; ctx.beginPath(); ctx.moveTo(sx, st.y * px); ctx.lineTo(sx, (st.y + st.h) * px); ctx.stroke(); }
    ctx.fillStyle = "rgba(230,220,190,0.8)"; ctx.font = "11px sans-serif"; ctx.fillText(floor === st.from ? "UP ▶" : "◀ DOWN", (st.x + 0.4) * px, (st.y + st.h / 2) * px + 4);
  }
  const el = res.world.elevator;
  if (el) {
    const h = el.half, here = Math.abs(f.ep - floor) < 0.3;
    ctx.fillStyle = here ? "rgba(140,170,200,0.22)" : "rgba(80,90,110,0.55)";
    ctx.fillRect((el.x - h) * px, (el.y - h) * px, h * 2 * px, h * 2 * px);
    ctx.strokeStyle = here && f.eo ? "#7fd18b" : "#8a93a6"; ctx.lineWidth = 2; ctx.strokeRect((el.x - h) * px, (el.y - h) * px, h * 2 * px, h * 2 * px);
    const call = el.pads[floor];
    if (call) { ctx.fillStyle = "rgba(255,200,80,0.35)"; ctx.beginPath(); ctx.arc(call.x * px, call.y * px, PAD_R * px, 0, 7); ctx.fill(); ctx.strokeStyle = "#ffc850"; ctx.lineWidth = 1.5; ctx.stroke(); }
    if (here) { const ip = innerPad(el); ctx.fillStyle = "rgba(125,209,139,0.35)"; ctx.beginPath(); ctx.arc(ip.x * px, ip.y * px, PAD_R * px, 0, 7); ctx.fill(); ctx.strokeStyle = "#7fd18b"; ctx.stroke(); }
  }
  if (res.world.levels > 1) { ctx.fillStyle = "#e0b84c"; ctx.font = "bold 13px sans-serif"; ctx.fillText(`FLOOR ${floor + 1} of ${res.world.levels}`, 10, 18); }
  for (const d of w.drones) {
    ctx.strokeStyle = "rgba(220,90,90,0.3)"; ctx.beginPath(); ctx.moveTo(d.ax * px, d.ay * px); ctx.lineTo(d.bx * px, d.by * px); ctx.stroke();
    const p = dronePos(d, t);
    ctx.fillStyle = "#e05a5a"; ctx.beginPath(); ctx.arc(p.x * px, p.y * px, DRONE_R * px, 0, 7); ctx.fill();
  }
  if (floor === 0) for (const c of res.world.chargers) {
    const on = !!f.ch && Math.hypot(f.x - c.x, f.y - c.y) < c.r;
    ctx.fillStyle = on ? "rgba(124,240,160,0.35)" : "rgba(124,240,160,0.15)"; ctx.beginPath(); ctx.arc(c.x * px, c.y * px, c.r * px, 0, 7); ctx.fill();
    ctx.strokeStyle = "#7cf0a0"; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = "#7cf0a0"; ctx.font = "bold 12px sans-serif"; ctx.textAlign = "center"; ctx.fillText("⚡", c.x * px, c.y * px + 4); ctx.textAlign = "start";
  }
  res.world.checkpoints.forEach((c, i) => {
    const done = (f.cp ?? 0) > i, next = (f.cp ?? 0) === i;
    ctx.strokeStyle = done ? "rgba(127,209,139,0.5)" : next ? "#6fd3e0" : "rgba(111,211,224,0.35)"; ctx.lineWidth = next ? 2.5 : 1.5; ctx.setLineDash(done ? [4, 4] : []);
    ctx.beginPath(); ctx.arc(c.x * px, c.y * px, c.r * px, 0, 7); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = done ? "rgba(127,209,139,0.12)" : "rgba(111,211,224,0.14)"; ctx.fill();
    ctx.fillStyle = done ? "#7fd18b" : "#6fd3e0"; ctx.font = "bold 13px sans-serif"; ctx.textAlign = "center"; ctx.fillText(String(i + 1), c.x * px, c.y * px + 5); ctx.textAlign = "start";
  });
  const gt = res.world.gate;
  if (gt && floor === 0) {
    ctx.fillStyle = "#8f98a6";
    for (const r of gateRects(gt, true)) ctx.fillRect(r.x0 * px, r.y0 * px, (r.x1 - r.x0) * px, (r.y1 - r.y0) * px);
    if (!f.go) { ctx.fillStyle = "#c2603a"; ctx.fillRect(gt.wx * px, (gt.y - gt.half) * px, gt.thick * px, gt.half * 2 * px); }
    else { ctx.strokeStyle = "rgba(127,209,139,0.7)"; ctx.setLineDash([4, 4]); ctx.strokeRect(gt.wx * px, (gt.y - gt.half) * px, gt.thick * px, gt.half * 2 * px); ctx.setLineDash([]); }
    ctx.fillStyle = f.go ? "rgba(127,209,139,0.4)" : "rgba(255,200,80,0.35)"; ctx.beginPath(); ctx.arc(gt.button.x * px, gt.button.y * px, BUTTON_R * px, 0, 7); ctx.fill();
    ctx.strokeStyle = f.go ? "#7fd18b" : "#ffc850"; ctx.lineWidth = 1.5; ctx.stroke();
  }
  if (res.world.crate && f.cx !== undefined && f.cy !== undefined) {
    ctx.fillStyle = f.cc ? "#e0a050" : "#b8864a"; ctx.strokeStyle = "#5a3d1e"; ctx.lineWidth = 1.5;
    ctx.fillRect((f.cx - CRATE_R) * px, (f.cy - CRATE_R) * px, CRATE_R * 2 * px, CRATE_R * 2 * px);
    ctx.strokeRect((f.cx - CRATE_R) * px, (f.cy - CRATE_R) * px, CRATE_R * 2 * px, CRATE_R * 2 * px);
  }
  if (f.ss !== undefined && f.ss !== 0 && f.sx !== undefined && f.sy !== undefined) {
    ctx.strokeStyle = f.ss === 1 ? "rgba(127,209,139,0.5)" : "rgba(180,100,100,0.5)"; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(f.x * px, f.y * px); ctx.lineTo(f.sx * px, f.sy * px); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = f.ss === 1 ? "#7fd18b" : "#b46464"; ctx.beginPath(); ctx.moveTo(f.sx * px, (f.sy - 0.7) * px); ctx.lineTo((f.sx + 0.6) * px, f.sy * px); ctx.lineTo(f.sx * px, (f.sy + 0.7) * px); ctx.lineTo((f.sx - 0.6) * px, f.sy * px); ctx.closePath(); ctx.fill();
  }
  // trail
  ctx.strokeStyle = "rgba(94,184,178,0.5)"; ctx.lineWidth = 1.5; ctx.beginPath();
  for (let i = 0; i <= fi && i < res.frames.length; i += 2) { const q = res.frames[i]; if (i === 0) ctx.moveTo(q.x * px, q.y * px); else ctx.lineTo(q.x * px, q.y * px); }
  ctx.stroke();
  ctx.save(); ctx.translate(f.x * px, f.y * px); ctx.rotate(f.theta);
  ctx.fillStyle = "#5eb8b2"; const r = ROBOT_R * px;
  ctx.beginPath(); ctx.moveTo(r, 0); ctx.lineTo(-r * 0.8, r * 0.8); ctx.lineTo(-r * 0.8, -r * 0.8); ctx.closePath(); ctx.fill();
  ctx.restore();
}
