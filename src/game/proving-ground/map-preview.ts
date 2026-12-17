/**
 * A flat, top-down drawing of a generated map for the Challenge Editor. Plain canvas 2D, no libraries. It shows one example
 * of what the recipe produces; every real run generates its own map, and players are never shown this in advance.
 */
import { ARENA, GOAL_R, floorOf, gateRects, type World } from "../robotics/world";

export interface PlacedCounts { rocks: number; pits: number; floods: number; belts: number; shutters: number; drones: number; rollers: number; crushers: number; sweepers: number; winds: number }

/** What the generator actually placed on the ground floor (it may place fewer than asked when a map gets crowded). */
export function placedCounts(w: World): PlacedCounts {
  return {
    rocks: w.rocks.length, pits: w.pits.length, floods: w.floods.length, belts: w.belts.length, shutters: w.shutters.length,
    drones: w.drones.length, rollers: w.rollers.length, crushers: w.crushers.length, sweepers: w.sweepers.length, winds: w.winds.length,
  };
}

const C = {
  charger: "#7cf0a0",
  ground: "#0d1a1b", grid: "rgba(120,220,210,0.06)", rock: "#6f7a7c", pit: "#000000", pitEdge: "#3b1f1f", flood: "rgba(40,120,200,0.35)",
  belt: "rgba(200,160,60,0.35)", shutter: "#8a6d3b", drone: "#e05a4f", roller: "#a98f6a", crusher: "rgba(220,90,60,0.55)", sweeper: "#e08a3c",
  wind: "rgba(180,220,255,0.12)", goal: "#5fe0c8", start: "#f0d070", gate: "#9aa4a6", button: "#ff8f3f", crate: "#c58b4a", stairs: "#7fb0ff", lift: "#b48cff", cp: "#5fe0c8",
};

export function drawMap(ctx: CanvasRenderingContext2D, world: World, width: number, height: number, level = 0) {
  const w = floorOf(world, level);
  const s = Math.min(width / ARENA.w, height / ARENA.h);
  const ox = (width - ARENA.w * s) / 2, oy = (height - ARENA.h * s) / 2;
  const X = (x: number) => ox + x * s, Y = (y: number) => oy + y * s;
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = C.ground;
  ctx.fillRect(X(0), Y(0), ARENA.w * s, ARENA.h * s);
  ctx.strokeStyle = C.grid;
  ctx.lineWidth = 1;
  for (let gx = 0; gx <= ARENA.w; gx += 4) { ctx.beginPath(); ctx.moveTo(X(gx), Y(0)); ctx.lineTo(X(gx), Y(ARENA.h)); ctx.stroke(); }
  for (let gy = 0; gy <= ARENA.h; gy += 4) { ctx.beginPath(); ctx.moveTo(X(0), Y(gy)); ctx.lineTo(X(ARENA.w), Y(gy)); ctx.stroke(); }
  const circle = (x: number, y: number, r: number, fill: string, stroke?: string) => {
    ctx.beginPath(); ctx.arc(X(x), Y(y), Math.max(1.5, r * s), 0, Math.PI * 2); ctx.fillStyle = fill; ctx.fill();
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.5; ctx.stroke(); }
  };
  const rect = (x0: number, y0: number, x1: number, y1: number, fill: string) => { ctx.fillStyle = fill; ctx.fillRect(X(x0), Y(y0), (x1 - x0) * s, (y1 - y0) * s); };
  const line = (ax: number, ay: number, bx: number, by: number, color: string, width = 1.5, dash: number[] = []) => {
    ctx.setLineDash(dash); ctx.strokeStyle = color; ctx.lineWidth = width; ctx.beginPath(); ctx.moveTo(X(ax), Y(ay)); ctx.lineTo(X(bx), Y(by)); ctx.stroke(); ctx.setLineDash([]);
  };

  for (const f of w.winds) rect(f.x0, 0, f.x0 + f.w, ARENA.h, C.wind);
  for (const f of w.floods) rect(f.x0, 0, f.x0 + f.w, ARENA.h, C.flood);
  for (const b of w.belts) rect(b.x0, b.y0, b.x0 + b.w, b.y0 + b.h, C.belt);
  for (const p of w.pits) circle(p.x, p.y, p.r, C.pit, C.pitEdge);
  for (const r of w.rocks) circle(r.x, r.y, r.r, C.rock);
  for (const sh of w.shutters) {
    rect(sh.x - sh.w / 2, 0, sh.x + sh.w / 2, ARENA.h, C.shutter);
    rect(sh.x - sh.w / 2, sh.c - sh.amp - sh.gap / 2, sh.x + sh.w / 2, sh.c + sh.amp + sh.gap / 2, "rgba(13,26,27,0.75)");
  }
  for (const c of w.crushers) rect(c.x - c.w / 2, c.fromTop ? 0 : ARENA.h - c.len, c.x + c.w / 2, c.fromTop ? c.len : ARENA.h, C.crusher);
  for (const sw of w.sweepers) { ctx.beginPath(); ctx.arc(X(sw.px), Y(sw.py), sw.len * s, 0, Math.PI * 2); ctx.strokeStyle = C.sweeper; ctx.lineWidth = 1; ctx.setLineDash([3, 4]); ctx.stroke(); ctx.setLineDash([]); circle(sw.px, sw.py, 0.7, C.sweeper); }
  for (const d of w.drones) { line(d.ax, d.ay, d.bx, d.by, C.drone, 1.5, [4, 3]); circle(d.ax, d.ay, 0.6, C.drone); }
  for (const r of w.rollers) { line(r.ax, r.ay, r.bx, r.by, C.roller, 1, [2, 3]); circle(r.ax, r.ay, r.r, C.roller); }
  if (w.gate) { for (const g of gateRects(w.gate, false)) rect(g.x0, g.y0, g.x1, g.y1, C.gate); circle(w.gate.button.x, w.gate.button.y, 1.1, C.button); }
  if (w.crate) rect(w.crate.x - 0.7, w.crate.y - 0.7, w.crate.x + 0.7, w.crate.y + 0.7, C.crate);
  for (const st of world.stairs.filter((x) => x.from === level || x.from + 1 === level)) rect(st.x, st.y, st.x + st.w, st.y + st.h, C.stairs);
  if (world.elevator) { const e = world.elevator; rect(e.x - e.half, e.y - e.half, e.x + e.half, e.y + e.half, C.lift); const pad = e.pads[level]; if (pad) circle(pad.x, pad.y, 0.9, C.button); }
  w.checkpoints.forEach((cp, i) => { circle(cp.x, cp.y, cp.r, "rgba(95,224,200,0.15)", C.cp); ctx.fillStyle = C.cp; ctx.font = `${Math.max(9, s * 1.4)}px sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(String(i + 1), X(cp.x), Y(cp.y)); });
  if (level === 0) for (const c of world.chargers) circle(c.x, c.y, c.r, "rgba(124,240,160,0.2)", C.charger);
  if (level === world.goalLevel) circle(world.goal.x, world.goal.y, GOAL_R, "rgba(95,224,200,0.25)", C.goal);
  if (level === 0) { circle(world.start.x, world.start.y, 0.9, C.start); line(world.start.x, world.start.y, world.start.x + Math.cos(world.start.theta) * 2, world.start.y + Math.sin(world.start.theta) * 2, C.start, 2); }
}

export const MAP_LEGEND: [string, string][] = [
  ["Start", C.start], ["Goal", C.goal], ["Boulder", C.rock], ["Pit", C.pitEdge], ["Water", "#2878c8"], ["Belt", "#c8a03c"], ["Shutter", C.shutter],
  ["Drone path", C.drone], ["Rolling boulder", C.roller], ["Crusher", "#dc5a3c"], ["Sweeper", C.sweeper], ["Wind", "#b4dcff"], ["Door", C.gate], ["Button", C.button],
  ["Crate", C.crate], ["Charger", C.charger], ["Stairs", C.stairs], ["Elevator", C.lift],
];
