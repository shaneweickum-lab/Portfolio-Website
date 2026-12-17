"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Copy, FlipHorizontal2, Redo2, RotateCw, Trash2, Undo2, Upload } from "lucide-react";
import { CATEGORIES, byCategory, getDef, type Category } from "@/game/proving-ground/blueprint/registry";
import {
  GRID, blueprintToGraph, boxOf, diagnostics, emptyGraph, mirrorPart, moveParts, parseGraph, placePart, placementProblem, removePart, rotatePart, serializeGraph, sizeOf,
  type RobotGraph,
} from "@/game/proving-ground/blueprint/graph";
import { STARTER_BLUEPRINT } from "@/game/robotics/parts";
import { getChallenge } from "@/game/robotics/briefing";
import { AssemblyView } from "./assembly-view";
import { getStore, useSession } from "./use-session";

const CELLPX = 22;

/** The modular workshop: a palette, a layer-by-layer grid for exact placement, a 3D view, and honest diagnostics. */
export function AssemblyScene() {
  const s = useSession();
  const st = getStore();
  const graph = s.graph ?? emptyGraph();
  const diag = useMemo(() => diagnostics(graph), [graph]);
  const budget = (getChallenge(s.challengeId) ?? { budget: { cost: 999, mass: 999 } }).budget;
  const [cat, setCat] = useState<Category>("frame");
  const [tool, setTool] = useState<string | null>("frame_standard");
  const [rot, setRot] = useState<0 | 1 | 2 | 3>(0);
  const [layer, setLayer] = useState(1);
  const [sel, setSel] = useState<string[]>([]);
  const [hover, setHover] = useState<[number, number] | null>(null);
  const [note, setNote] = useState("");
  const [flat, setFlat] = useState(false);
  const [text, setText] = useState("");
  const [hist, setHist] = useState<{ past: RobotGraph[]; future: RobotGraph[] }>({ past: [], future: [] });

  const commit = useCallback((g: RobotGraph) => {
    const cur = st.getState().graph ?? emptyGraph();
    setHist((h) => ({ past: [...h.past.slice(-49), cur], future: [] }));
    st.setGraph(g);
  }, [st]);
  const undo = () => {
    const p = hist.past[hist.past.length - 1];
    if (!p) return;
    setHist({ past: hist.past.slice(0, -1), future: [...hist.future, st.getState().graph ?? emptyGraph()] });
    st.setGraph(p); setSel([]);
  };
  const redo = () => {
    const f = hist.future[hist.future.length - 1];
    if (!f) return;
    setHist({ past: [...hist.past, st.getState().graph ?? emptyGraph()], future: hist.future.slice(0, -1) });
    st.setGraph(f); setSel([]);
  };

  // Start in modular mode from the player's current classic build so nothing is lost.
  useEffect(() => { if (!st.getState().graph) st.setGraph(blueprintToGraph(st.getState().blueprint)); }, [st]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.tagName === "TEXTAREA" || t.tagName === "INPUT") return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") { e.preventDefault(); if (e.shiftKey) redo(); else undo(); }
      else if (e.key === "r" || e.key === "R") setRot((r) => (((r + 1) % 4) as 0 | 1 | 2 | 3));
      else if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); del(); }
      else if (e.key === "Escape") { setSel([]); setTool(null); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const def = tool ? getDef(tool) : undefined;
  const partsOnLayer = graph.parts.filter((p) => { const b = boxOf(p); return b && layer >= b.y0 && layer < b.y1; });
  const at = (x: number, z: number) => partsOnLayer.find((p) => { const b = boxOf(p)!; return x >= b.x0 && x < b.x1 && z >= b.z0 && z < b.z1; });

  const clickCell = (x: number, z: number, additive: boolean) => {
    const hit = at(x, z);
    if (hit) { setSel((cur) => additive ? (cur.includes(hit.id) ? cur.filter((i) => i !== hit.id) : [...cur, hit.id]) : [hit.id]); setNote(""); return; }
    if (!def) { setSel([]); return; }
    const r = placePart(graph, def.id, x, layer, z, rot);
    if (!r.ok) { setNote(r.reason); return; }
    setNote(""); commit(r.graph); setSel([r.id]);
  };
  function del() { if (!sel.length) return; let g = graph; for (const id of sel) g = removePart(g, id); commit(g); setSel([]); setNote(""); }
  const nudge = (dx: number, dy: number, dz: number) => {
    if (!sel.length) return;
    const r = moveParts(graph, sel, dx, dy, dz);
    if (!r.ok) { setNote(r.reason); return; }
    setNote(""); commit(r.graph); if (dy) setLayer((l) => Math.max(0, Math.min(GRID.y - 1, l + dy)));
  };
  const rotateSel = () => { if (sel.length !== 1) { setNote("Select one part to rotate it."); return; } const r = rotatePart(graph, sel[0]); if (!r.ok) setNote(r.reason); else { setNote(""); commit(r.graph); } };
  const mirrorSel = () => {
    let g = graph; const added: string[] = []; let why = "";
    for (const id of sel) { const r = mirrorPart(g, id); if (r.ok) { g = r.graph; added.push(r.id); } else why = r.reason; }
    if (!added.length) { setNote(why || "Select a part first."); return; }
    setNote(why); commit(g); setSel((c) => [...c, ...added]);
  };
  const doCopy = async () => { try { await navigator.clipboard.writeText(serializeGraph(graph)); setNote("Copied the modular blueprint."); } catch { setText(serializeGraph(graph)); setNote("Copy failed: the text is in the box below."); } };
  const doLoad = () => { const p = parseGraph(text); if (!p.ok) { setNote(p.errors.slice(0, 2).join(" ")); return; } setNote(""); commit(p.graph); setText(""); setSel([]); };

  const ghost = def && hover ? placementProblem(graph, def, hover[0], layer, hover[1], rot) : null;
  const gsize = def ? sizeOf(def, rot) : [1, 1, 1];
  const over = (diag.cost > budget.cost ? 1 : 0) + (diag.mass > budget.mass ? 1 : 0);

  return (
    <div className="flex h-full min-h-0 flex-col lg:flex-row">
      <div className="relative h-[34vh] min-h-[200px] shrink-0 lg:h-full lg:flex-1">
        {flat
          ? <div className="flex h-full items-center justify-center p-6 text-sm text-muted">3D view unavailable on this device. The layer grid still works.</div>
          : <AssemblyView graph={graph} selected={sel} diag={diag} quality={s.quality} onSelect={(id, add) => setSel((c) => add ? (c.includes(id) ? c.filter((i) => i !== id) : [...c, id]) : [id])} onFail={() => setFlat(true)} />}
        <div className="pointer-events-none absolute left-3 top-3 rounded-lg bg-black/50 px-2.5 py-1.5 text-[11px] text-muted">
          <span className="text-red-400">●</span> centre of mass &nbsp; <span className="text-amber-300">◆</span> centre of drive
        </div>
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto border-t border-white/10 p-3 lg:w-[26rem] lg:flex-none lg:border-l lg:border-t-0">
        <div className="flex flex-wrap items-center gap-1.5">
          <button type="button" className="btn-ghost btn-sm" onClick={undo} disabled={!hist.past.length} aria-label="Undo"><Undo2 size={14} /></button>
          <button type="button" className="btn-ghost btn-sm" onClick={redo} disabled={!hist.future.length} aria-label="Redo"><Redo2 size={14} /></button>
          <button type="button" className="btn-ghost btn-sm" onClick={rotateSel} disabled={sel.length !== 1}><RotateCw size={14} /> Rotate</button>
          <button type="button" className="btn-ghost btn-sm" onClick={mirrorSel} disabled={!sel.length}><FlipHorizontal2 size={14} /> Mirror</button>
          <button type="button" className="btn-ghost btn-sm" onClick={del} disabled={!sel.length}><Trash2 size={14} /> Delete</button>
        </div>

        <div className="flex flex-wrap gap-1" role="tablist" aria-label="Part categories">
          {CATEGORIES.map((c) => (
            <button key={c.id} type="button" role="tab" aria-selected={cat === c.id} onClick={() => setCat(c.id)} className={`rounded-md px-2 py-1 text-xs ${cat === c.id ? "bg-signal/20 text-signal" : "text-muted hover:text-foreground"}`}>{c.label}</button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {byCategory(cat).map((d) => (
            <button key={d.id} type="button" onClick={() => setTool(tool === d.id ? null : d.id)} aria-pressed={tool === d.id} title={d.note} className={`rounded-lg border p-2 text-left text-xs ${tool === d.id ? "border-signal bg-signal/10" : "border-white/10 hover:border-white/25"}`}>
              <span className="flex items-center gap-1.5"><span className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: d.color }} />{d.label}</span>
              <span className="mt-0.5 block text-[10px] text-muted">{d.size.join("×")} · cost {d.cost} · mass {d.mass}</span>
            </button>
          ))}
        </div>
        {def && <p className="text-[11px] text-muted">{def.note} <span className="text-foreground/70">Rotation {rot * 90}° (press R). Tap the grid to place.</span></p>}

        <div>
          <div className="mb-1 flex items-center justify-between text-xs text-muted">
            <span>Layer (height) {layer}</span>
            <span className="flex gap-1">
              <button type="button" className="btn-ghost btn-sm" onClick={() => setLayer((l) => Math.max(0, l - 1))} aria-label="Layer down">−</button>
              <button type="button" className="btn-ghost btn-sm" onClick={() => setLayer((l) => Math.min(GRID.y - 1, l + 1))} aria-label="Layer up">+</button>
            </span>
          </div>
          <div className="overflow-x-auto">
            <div
              className="relative select-none"
              style={{ width: GRID.x * CELLPX, height: GRID.z * CELLPX, background: "repeating-linear-gradient(0deg,#ffffff10 0 1px,transparent 1px 22px),repeating-linear-gradient(90deg,#ffffff10 0 1px,transparent 1px 22px)" }}
              onPointerLeave={() => setHover(null)}
            >
              {partsOnLayer.map((p) => { const b = boxOf(p)!, d = getDef(p.def)!; return (
                <div key={p.id} className={`absolute rounded-sm ${sel.includes(p.id) ? "ring-2 ring-signal" : ""}`} style={{ left: b.x0 * CELLPX, top: b.z0 * CELLPX, width: (b.x1 - b.x0) * CELLPX - 1, height: (b.z1 - b.z0) * CELLPX - 1, background: d.color, opacity: b.y0 === layer ? 0.95 : 0.55 }} />
              ); })}
              {hover && def && (
                <div className="pointer-events-none absolute rounded-sm border-2" style={{ left: hover[0] * CELLPX, top: hover[1] * CELLPX, width: gsize[0] * CELLPX, height: gsize[2] * CELLPX, borderColor: ghost ? "#f87171" : "#2dd4bf", background: ghost ? "#f8717125" : "#2dd4bf25" }} />
              )}
              <div className="absolute inset-0 grid" style={{ gridTemplateColumns: `repeat(${GRID.x}, ${CELLPX}px)`, gridTemplateRows: `repeat(${GRID.z}, ${CELLPX}px)` }}>
                {Array.from({ length: GRID.x * GRID.z }, (_, i) => { const x = i % GRID.x, z = Math.floor(i / GRID.x); return (
                  <button key={i} type="button" tabIndex={-1} aria-label={`Cell ${x},${z}`} onPointerEnter={() => setHover([x, z])} onClick={(e) => clickCell(x, z, e.shiftKey)} />
                ); })}
              </div>
            </div>
          </div>
          <p className="mt-1 text-[10px] text-muted">Front of the robot is to the right. Shift-click selects several parts.</p>
          {sel.length > 0 && (
            <div className="mt-2 flex flex-wrap items-center gap-1 text-xs text-muted">
              Move:
              {([["←", -1, 0, 0], ["→", 1, 0, 0], ["↑", 0, 0, -1], ["↓", 0, 0, 1], ["Up", 0, 1, 0], ["Down", 0, -1, 0]] as const).map(([l, dx, dy, dz]) => (
                <button key={l} type="button" className="btn-ghost btn-sm" onClick={() => nudge(dx, dy, dz)}>{l}</button>
              ))}
            </div>
          )}
        </div>

        {note && <p role="status" className="text-xs text-amber-300">{note}</p>}

        <section aria-label="Diagnostics" className="rounded-xl border border-white/10 p-3 text-xs">
          <p className="eyebrow mb-2">Diagnostics</p>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-1">
            <dt className="text-muted">Parts</dt><dd>{diag.count}</dd>
            <dt className="text-muted">Cost</dt><dd className={diag.cost > budget.cost ? "text-red-400" : ""}>{diag.cost} / {budget.cost}</dd>
            <dt className="text-muted">Mass</dt><dd className={diag.mass > budget.mass ? "text-red-400" : ""}>{diag.mass} / {budget.mass}</dd>
            <dt className="text-muted">Hit points</dt><dd>{diag.hp}</dd>
            <dt className="text-muted">Thrust</dt><dd>{diag.thrust}</dd>
            <dt className="text-muted">Battery</dt><dd>{diag.capacity} units</dd>
            <dt className="text-muted">Draw at full power</dt><dd>{diag.draw.toFixed(1)} /s</dd>
            <dt className="text-muted">Runtime</dt><dd>{diag.runtime ? `${diag.runtime.toFixed(0)} s` : "n/a"}</dd>
            <dt className="text-muted">Centre of mass</dt><dd>{diag.com ? diag.com.map((n) => n.toFixed(1)).join(", ") : "n/a"}</dd>
          </dl>
          {over > 0 && <p className="mt-2 text-red-400">Over this mission&apos;s budget. You can still build, but it will not launch.</p>}
          {diag.errors.map((e) => <p key={e} className="mt-1 text-red-400">{e}</p>)}
          {diag.warnings.map((e) => <p key={e} className="mt-1 text-amber-300">{e}</p>)}
          <p className="mt-2 text-[10px] text-muted">Mass, cost, hit points, thrust and battery are all used by the simulation. Centre of mass, balance and frame rating are shown for planning only: the physics does not use them yet.</p>
        </section>

        <details className="rounded-xl border border-white/10 p-3 text-xs">
          <summary className="cursor-pointer text-muted">Share or load a modular build</summary>
          <div className="mt-2 flex flex-wrap gap-2">
            <button type="button" className="btn-ghost btn-sm" onClick={doCopy}><Copy size={14} /> Copy</button>
            <button type="button" className="btn-ghost btn-sm" onClick={doLoad} disabled={!text.trim()}><Upload size={14} /> Load pasted</button>
            <button type="button" className="btn-ghost btn-sm" onClick={() => { commit(blueprintToGraph(STARTER_BLUEPRINT)); setSel([]); }}>Starter robot</button>
            <button type="button" className="btn-ghost btn-sm" onClick={() => { commit(emptyGraph()); setSel([]); }}>Clear</button>
          </div>
          <textarea className="field mt-2 h-24 w-full font-mono text-[11px]" spellCheck={false} data-gramm="false" data-gramm_editor="false" data-enable-grammarly="false" placeholder="Paste a modular build here (it starts with modular-v1)" value={text} onChange={(e) => setText(e.target.value)} />
        </details>
      </div>
    </div>
  );
}
