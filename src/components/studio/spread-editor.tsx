"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Loader2, Plus, Trash2 } from "lucide-react";
import { CARD_H, SPREADS, type SpreadPosition } from "@/data/spreads";
import { api } from "@/components/client/api";
import { ErrorNote } from "@/components/client/page-header";
import { CANVAS_H, CANVAS_W, cleanSpreadDef, MAX_BLURB, MAX_CARDS, MAX_HINT, MAX_LABEL, MAX_NAME, overlaps, STEP } from "@/lib/spread-def";

export interface EditableSpread { id?: string; name: string; blurb: string; positions: SpreadPosition[] }

const snap = (v: number) => Math.round(v / STEP) * STEP;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const MAX_X = CANVAS_W - 1, MAX_Y = CANVAS_H - CARD_H;

function freeSpot(cards: SpreadPosition[]): { x: number; y: number } {
  for (let y = 0; y <= MAX_Y; y += 1.75) {
    for (let x = 0; x <= MAX_X; x += 1.25) {
      if (!cards.some((c) => !c.crossed && overlaps(c, { x, y, label: "", hint: "" }))) return { x, y };
    }
  }
  return { x: 0, y: 0 };
}

export function SpreadEditor({ initial }: { initial?: EditableSpread }) {
  const router = useRouter();
  const [name, setName] = useState(initial?.name ?? "");
  const [blurb, setBlurb] = useState(initial?.blurb ?? "");
  const [cards, setCards] = useState<SpreadPosition[]>(initial?.positions ?? []);
  const [sel, setSel] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const canvas = useRef<HTMLDivElement>(null);
  const drag = useRef<{ i: number; px: number; py: number; x: number; y: number } | null>(null);

  const update = (i: number, patch: Partial<SpreadPosition>) => setCards((cs) => cs.map((c, j) => (j === i ? { ...c, ...patch } : c)));
  const move = (i: number, dx: number, dy: number) => setCards((cs) => cs.map((c, j) => (j === i ? { ...c, x: clamp(snap(c.x + dx), 0, MAX_X), y: clamp(snap(c.y + dy), 0, MAX_Y) } : c)));
  const clashes = new Set<number>();
  cards.forEach((a, i) => cards.forEach((b, j) => { if (i < j && overlaps(a, b) && !!a.crossed === !!b.crossed) { clashes.add(i); clashes.add(j); } }));

  function add() {
    if (cards.length >= MAX_CARDS) return;
    const spot = freeSpot(cards);
    setCards([...cards, { label: "", hint: "", ...spot }]);
    setSel(cards.length);
  }
  function remove(i: number) {
    setCards(cards.filter((_, j) => j !== i));
    setSel(null);
  }
  function fromTemplate(id: string) {
    const t = SPREADS.find((s) => s.id === id);
    if (!t) return;
    if (cards.length && !window.confirm("Replace the cards you have placed?")) return;
    setCards(t.positions.map((p) => ({ ...p, x: clamp(snap(p.x), 0, MAX_X), y: clamp(snap(p.y), 0, MAX_Y) })));
    if (!name) setName(`My ${t.name}`);
    setSel(null);
  }

  function down(e: React.PointerEvent, i: number) {
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setSel(i);
    drag.current = { i, px: e.clientX, py: e.clientY, x: cards[i].x, y: cards[i].y };
  }
  function dragMove(e: React.PointerEvent) {
    const d = drag.current, rect = canvas.current?.getBoundingClientRect();
    if (!d || !rect) return;
    const unit = rect.width / CANVAS_W;
    update(d.i, { x: clamp(snap(d.x + (e.clientX - d.px) / unit), 0, MAX_X), y: clamp(snap(d.y + (e.clientY - d.py) / unit), 0, MAX_Y) });
  }
  function key(e: React.KeyboardEvent, i: number) {
    const s = e.shiftKey ? 1 : STEP;
    if (e.key === "ArrowLeft") move(i, -s, 0);
    else if (e.key === "ArrowRight") move(i, s, 0);
    else if (e.key === "ArrowUp") move(i, 0, -s);
    else if (e.key === "ArrowDown") move(i, 0, s);
    else if (e.key === "Delete" || e.key === "Backspace") remove(i);
    else return;
    e.preventDefault();
  }

  async function save() {
    setError(null);
    const body = { name, blurb, positions: cards };
    const c = cleanSpreadDef(body);
    if (!c.ok) return setError(c.error);
    setBusy(true);
    try {
      await api(initial?.id ? `/api/client/studio/spreads/${initial.id}` : "/api/client/studio/spreads", { method: initial?.id ? "PUT" : "POST", body: JSON.stringify(body) });
      router.push("/client/studio/spreads");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save the spread");
      setBusy(false);
    }
  }

  const cur = sel !== null ? cards[sel] : null;
  return (
    <div className="space-y-6">
      {error ? <ErrorNote message={error} /> : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="sp-name" className="label">Name</label>
          <input id="sp-name" className="field" maxLength={MAX_NAME} value={name} onChange={(e) => setName(e.target.value)} placeholder="The Crossroads" />
        </div>
        <div>
          <label htmlFor="sp-tpl" className="label">Start from a classic <span className="normal-case tracking-normal text-faint">(optional)</span></label>
          <select id="sp-tpl" className="field" value="" onChange={(e) => fromTemplate(e.target.value)}>
            <option value="">Choose one to learn from and change…</option>
            {SPREADS.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
      </div>
      <div>
        <label htmlFor="sp-blurb" className="label">What is it for? <span className="normal-case tracking-normal text-faint">(optional)</span></label>
        <textarea id="sp-blurb" className="field min-h-16" maxLength={MAX_BLURB} value={blurb} onChange={(e) => setBlurb(e.target.value)} placeholder="A spread for choosing between two paths…" />
      </div>

      <div>
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-muted">Add cards, then drag them into place, or select one and use the arrows below. {cards.length}/{MAX_CARDS} cards.</p>
          <button type="button" className="btn-ghost btn-sm min-h-11" onClick={add} disabled={cards.length >= MAX_CARDS}><Plus size={14} aria-hidden /> Add a card</button>
        </div>
        <div className="mx-auto max-w-3xl [container-type:inline-size]">
          <div
            ref={canvas}
            className="relative w-full overflow-hidden rounded-xl border border-signal/25 bg-surface-muted"
            style={{ aspectRatio: `${CANVAS_W} / ${CANVAS_H}`, backgroundImage: "radial-gradient(circle, rgb(var(--signal-rgb) / 0.14) 1px, transparent 1px)", backgroundSize: `${100 / CANVAS_W / 4}cqw ${100 / CANVAS_W / 4}cqw` }}
            onPointerMove={dragMove} onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }}
            onPointerDown={(e) => { if (e.target === e.currentTarget) setSel(null); }}
          >
            {cards.map((c, i) => (
              <div
                key={i}
                role="button" tabIndex={0}
                aria-label={`Card ${i + 1}: ${c.label || "no meaning yet"}. Arrow keys move it.`}
                aria-pressed={sel === i}
                onPointerDown={(e) => down(e, i)} onKeyDown={(e) => key(e, i)} onFocus={() => setSel(i)}
                className={`absolute cursor-grab touch-none select-none rounded-md border bg-surface text-center shadow active:cursor-grabbing ${clashes.has(i) ? "border-danger" : sel === i ? "border-bright ring-2 ring-bright/60" : "border-signal/50"} ${c.crossed ? "rotate-90" : ""}`}
                style={{ left: `${(c.x / CANVAS_W) * 100}%`, top: `${(c.y / CANVAS_H) * 100}%`, width: `${100 / CANVAS_W}%`, height: `${(CARD_H / CANVAS_H) * 100}%`, zIndex: sel === i ? 30 : c.crossed ? 20 : 1 }}
              >
                <span className="absolute -left-1 -top-1 grid h-5 w-5 place-items-center rounded-full border border-signal/60 bg-surface text-[10px] font-semibold text-bright">{i + 1}</span>
                <span className={`flex h-full items-center justify-center p-0.5 text-[9px] leading-tight text-muted sm:text-[11px] ${c.crossed ? "-rotate-90" : ""}`}>{c.label}</span>
              </div>
            ))}
            {cards.length === 0 ? <p className="absolute inset-0 grid place-items-center p-6 text-center text-sm text-faint">Your spread is empty. Press &ldquo;Add a card&rdquo;, or start from a classic.</p> : null}
          </div>
        </div>
        {clashes.size ? <p role="alert" className="mt-2 text-sm text-danger">Cards that overlap are outlined in red. Move them apart. Only a card marked &ldquo;crosses&rdquo; may lie over another.</p> : null}
      </div>

      {cur && sel !== null ? (
        <div className="arcane-card static space-y-3 p-4 sm:p-5">
          <p className="eyebrow">✦ Card {sel + 1}</p>
          <div>
            <label htmlFor="sp-label" className="label">What this position means</label>
            <input id="sp-label" className="field" maxLength={MAX_LABEL} value={cur.label} onChange={(e) => update(sel, { label: e.target.value })} placeholder="The past, the obstacle, the advice…" />
          </div>
          <div>
            <label htmlFor="sp-hint" className="label">How to read it <span className="normal-case tracking-normal text-faint">(optional)</span></label>
            <textarea id="sp-hint" className="field min-h-16" maxLength={MAX_HINT} value={cur.hint} onChange={(e) => update(sel, { hint: e.target.value })} placeholder="A note to your future self about what to look for here." />
          </div>
          <label className="flex items-start gap-3 text-sm text-muted">
            <input type="checkbox" className="mt-1" checked={!!cur.crossed} onChange={(e) => update(sel, { crossed: e.target.checked || undefined })} />
            <span>This card crosses another (laid sideways over it, like the Celtic Cross).</span>
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" className="btn-ghost btn-sm min-h-11 min-w-11" aria-label="Move left" onClick={() => move(sel, -STEP, 0)}><ArrowLeft size={14} aria-hidden /></button>
            <button type="button" className="btn-ghost btn-sm min-h-11 min-w-11" aria-label="Move right" onClick={() => move(sel, STEP, 0)}><ArrowRight size={14} aria-hidden /></button>
            <button type="button" className="btn-ghost btn-sm min-h-11 min-w-11" aria-label="Move up" onClick={() => move(sel, 0, -STEP)}><ArrowUp size={14} aria-hidden /></button>
            <button type="button" className="btn-ghost btn-sm min-h-11 min-w-11" aria-label="Move down" onClick={() => move(sel, 0, STEP)}><ArrowDown size={14} aria-hidden /></button>
            <button type="button" className="btn-ghost btn-sm ml-auto min-h-11" onClick={() => remove(sel)}><Trash2 size={14} aria-hidden /> Remove card</button>
          </div>
        </div>
      ) : cards.length ? <p className="text-sm text-faint">Select a card to name its position.</p> : null}

      <div className="flex flex-wrap gap-3">
        <button type="button" className="btn-gold" onClick={save} disabled={busy}>{busy ? <Loader2 size={16} className="animate-spin" aria-hidden /> : null} Save spread</button>
        <button type="button" className="btn-ghost" onClick={() => router.push("/client/studio/spreads")}>Cancel</button>
      </div>
    </div>
  );
}
