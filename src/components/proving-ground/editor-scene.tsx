"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Dices, Link2, Play, RotateCcw, Save, Trash2 } from "lucide-react";
import { challengeFromSpec, decodeSpec, DEFAULT_SPEC, encodeSpec, genOf, HAZARDS, LIMITS, normalizeSpec, SLOT_PARTS, SLOTS, type CustomSpec, type HazardKey } from "@/game/robotics/custom";
import { generate } from "@/game/robotics/world";
import { drawMap, MAP_LEGEND, placedCounts } from "@/game/proving-ground/map-preview";
import { simulate } from "@/game/proving-ground/sim-client";
import type { PartSlot } from "@/game/robotics/sim";
import { getStore, useSession } from "./use-session";

const SLOT_LABEL: Record<PartSlot, string> = { chassis: "Hull", drive: "Drive", motor: "Motor", battery: "Battery", cpu: "Computer", sensors: "Sensors", extras: "Extras" };

function Num({ label, value, min, max, onChange, suffix }: { label: string; value: number; min: number; max: number; onChange: (n: number) => void; suffix?: string }) {
  return (
    <label className="flex items-center justify-between gap-2 text-xs text-muted">
      <span>{label}</span>
      <span className="flex items-center gap-1">
        <input type="number" inputMode="numeric" min={min} max={max} value={value} onChange={(e) => onChange(Number(e.target.value))}
          className="field w-20 py-1 text-right text-sm" />
        {suffix && <span className="w-6 text-faint">{suffix}</span>}
      </span>
    </label>
  );
}

function Section({ title, children, note }: { title: string; children: React.ReactNode; note?: string }) {
  return (
    <section className="rounded-xl border border-signal/20 p-4">
      <p className="eyebrow mb-1">{title}</p>
      {note && <p className="mb-3 text-[0.7rem] leading-snug text-faint">{note}</p>}
      <div className="space-y-2">{children}</div>
    </section>
  );
}

const chip = (on: boolean) => `rounded-lg border px-2 py-1 text-xs transition ${on ? "border-signal bg-signal/20 text-foreground" : "border-signal/20 text-muted hover:text-foreground"}`;

/** The Challenge Editor: pick the hazards, the clock, the budget and the parts allowed; the world is generated around the recipe. */
export function EditorScene() {
  const s = useSession();
  const st = getStore();
  const [spec, setSpecRaw] = useState<CustomSpec>(() => decodeSpec(s.challengeId) ?? DEFAULT_SPEC);
  const [seed, setSeed] = useState(1);
  const [level, setLevel] = useState(0);
  const [flash, setFlash] = useState<string | null>(null);
  const [test, setTest] = useState<{ busy: boolean; text: string | null }>({ busy: false, text: null });
  const canvas = useRef<HTMLCanvasElement>(null);
  const box = useRef<HTMLDivElement>(null);

  const setSpec = (patch: Partial<CustomSpec>) => { setSpecRaw((cur) => normalizeSpec({ ...cur, ...patch })); setTest({ busy: false, text: null }); };
  const setHazard = (k: HazardKey, i: 0 | 1, n: number) => {
    const cur = spec.hazards[k] ?? [0, 0];
    const next: [number, number] = i === 0 ? [n, Math.max(n, cur[1])] : [Math.min(cur[0], n), n];
    setSpec({ hazards: { ...spec.hazards, [k]: next } });
  };
  const toggleAllow = (slot: PartSlot, id: string) => {
    const all = SLOT_PARTS[slot].map((p) => p.id);
    const cur = spec.allow[slot] ?? all;
    const next = cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id];
    const allow = { ...spec.allow };
    if (next.length === all.length) delete allow[slot]; else allow[slot] = next;
    setSpec({ allow });
  };
  const toggleRequire = (id: string) => setSpec({ requires: spec.requires.includes(id) ? spec.requires.filter((x) => x !== id) : [...spec.requires, id] });

  const challenge = useMemo(() => challengeFromSpec(spec), [spec]);
  const world = useMemo(() => generate(seed, genOf(spec)), [seed, spec]);
  const placed = useMemo(() => placedCounts(world), [world]);
  const shortBy = HAZARDS.filter((h) => (spec.hazards[h.key]?.[0] ?? 0) > placed[h.key]);
  const floor = Math.min(level, world.levels - 1);

  useEffect(() => {
    const cv = canvas.current, el = box.current;
    if (!cv || !el) return;
    const draw = () => {
      const w = el.clientWidth, h = Math.round(w / 2);
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
      cv.style.width = `${w}px`; cv.style.height = `${h}px`;
      const ctx = cv.getContext("2d");
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawMap(ctx, world, w, h, floor);
    };
    draw();
    const ro = new ResizeObserver(draw);
    ro.observe(el);
    return () => ro.disconnect();
  }, [world, floor]);

  const say = (t: string) => { setFlash(t); setTimeout(() => setFlash(null), 1800); };
  const save = () => { st.saveCustom(challenge.id, spec.name); say("Saved on this device"); };
  const play = () => { st.saveCustom(challenge.id, spec.name); st.setChallenge(challenge.id); st.go("mission"); };
  const share = async () => {
    const url = `${window.location.origin}/proving-ground?${new URLSearchParams({ challenge: encodeSpec(spec) }).toString()}`;
    try { await navigator.clipboard.writeText(url); say("Link copied"); } catch { say("Copy blocked by the browser"); }
  };
  const tryRobot = async () => {
    setTest({ busy: true, text: null });
    const resp = await simulate({ kind: "stress", blueprint: s.blueprint, options: { seed: 1 + Math.floor(Math.random() * 999999), limit: challenge.limit, gen: challenge.gen, budget: challenge.budget, ...(challenge.requires ? { require: challenge.requires } : {}), ...(challenge.allow ? { allow: challenge.allow } : {}) }, runs: 10 });
    if (resp.kind !== "stress") return setTest({ busy: false, text: null });
    if ("errors" in resp.outcome) return setTest({ busy: false, text: `Your current robot cannot start: ${resp.outcome.errors.join(" ")}` });
    const o = resp.outcome;
    setTest({ busy: false, text: `Your current robot cleared ${o.wins} of ${o.runs} fresh maps. ${Object.entries(o.causes).map(([k, v]) => `${k} ${v}`).join(", ")}.` });
  };

  return (
    <div className="h-full overflow-y-auto lg:flex lg:min-h-0 lg:flex-row lg:overflow-hidden">
      <div className="p-4 sm:p-6 lg:min-h-0 lg:overflow-y-auto lg:w-[30rem] lg:shrink-0 lg:border-r lg:border-signal/15">
        <p className="eyebrow mb-1">Challenge Editor</p>
        <h2 className="font-display text-2xl text-foreground sm:text-3xl">Build a challenge</h2>
        <p className="mt-1 text-xs leading-relaxed text-muted">Choose what the world contains and what a robot may be built from. A new map is generated around your recipe for every run, so nobody, you included, can learn one layout.</p>
        <div className="mt-4 space-y-3">
          <Section title="Name and story">
            <input className="field w-full text-sm" maxLength={40} value={spec.name} onChange={(e) => setSpecRaw((c) => ({ ...c, name: e.target.value }))} onBlur={() => setSpec({})} aria-label="Challenge name" />
            <textarea className="field min-h-16 w-full text-xs" maxLength={280} placeholder="A sentence or two for the briefing (optional)." value={spec.story} onChange={(e) => setSpecRaw((c) => ({ ...c, story: e.target.value }))} onBlur={() => setSpec({})} aria-label="Story" />
          </Section>

          <Section title="Floors" note="More floors need stairs or an elevator. Three floors always have an elevator. Doors, cargo, checkpoints and charging stations are for single-floor maps.">
            <div className="flex gap-1" role="radiogroup" aria-label="Floors">
              {([1, 2, 3] as const).map((n) => <button key={n} type="button" role="radio" aria-checked={spec.levels === n} className={chip(spec.levels === n)} onClick={() => { setLevel(0); setSpec({ levels: n, ...(n > 1 && !spec.stairs && !spec.elevator ? { elevator: true } : {}) }); }}>{n} {n === 1 ? "floor" : "floors"}</button>)}
            </div>
            {spec.levels > 1 ? (
              <div className="flex flex-wrap gap-1">
                <button type="button" aria-pressed={spec.stairs} className={chip(spec.stairs)} onClick={() => setSpec({ stairs: !spec.stairs })}>Stairs</button>
                <button type="button" aria-pressed={spec.elevator} disabled={spec.levels === 3} className={chip(spec.elevator)} onClick={() => setSpec({ elevator: !spec.elevator })}>Elevator</button>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap gap-1">
                  <button type="button" aria-pressed={spec.gate} className={chip(spec.gate)} onClick={() => setSpec({ gate: !spec.gate })}>Door and button</button>
                  <button type="button" aria-pressed={spec.cargo} className={chip(spec.cargo)} onClick={() => setSpec({ cargo: !spec.cargo })}>Crate to deliver</button>
                </div>
                <Num label="Checkpoints, in order" value={spec.checkpoints} min={LIMITS.checkpoints[0]} max={LIMITS.checkpoints[1]} onChange={(n) => setSpec({ checkpoints: n })} />
                <Num label="Charging stations" value={spec.chargers} min={LIMITS.chargers[0]} max={LIMITS.chargers[1]} onChange={(n) => setSpec({ chargers: n })} />
              </>
            )}
          </Section>

          <Section title="Hazards" note="Each run picks a number between the least and the most you set.">
            <div className="grid grid-cols-[1fr_auto_auto] items-center gap-x-2 gap-y-1.5 text-xs text-muted">
              <span className="text-faint">Kind</span><span className="w-16 text-center text-faint">Least</span><span className="w-16 text-center text-faint">Most</span>
              {HAZARDS.map((h) => {
                const r = spec.hazards[h.key] ?? [0, 0];
                return (
                  <div key={h.key} className="contents">
                    <span>{h.label} <span className="text-faint">(up to {h.max})</span></span>
                    <input type="number" min={0} max={h.max} value={r[0]} onChange={(e) => setHazard(h.key, 0, Number(e.target.value))} className="field w-16 py-1 text-right text-sm" aria-label={`${h.label}, least`} />
                    <input type="number" min={0} max={h.max} value={r[1]} onChange={(e) => setHazard(h.key, 1, Number(e.target.value))} className="field w-16 py-1 text-right text-sm" aria-label={`${h.label}, most`} />
                  </div>
                );
              })}
            </div>
          </Section>

          <Section title="Clock and budget">
            <Num label="Time limit" value={spec.limit} min={LIMITS.limit[0]} max={LIMITS.limit[1]} suffix="s" onChange={(n) => setSpec({ limit: n })} />
            <Num label="Cost budget" value={spec.budget.cost} min={LIMITS.cost[0]} max={LIMITS.cost[1]} onChange={(n) => setSpec({ budget: { ...spec.budget, cost: n } })} />
            <Num label="Mass limit" value={spec.budget.mass} min={LIMITS.mass[0]} max={LIMITS.mass[1]} suffix="kg" onChange={(n) => setSpec({ budget: { ...spec.budget, mass: n } })} />
          </Section>

          <Section title="Parts allowed" note="Highlighted parts may be fitted. Switch one off to ban it. Hull, drive, motor, battery and computer need at least one choice each.">
            {SLOTS.map((slot) => {
              const allowed = spec.allow[slot] ?? SLOT_PARTS[slot].map((p) => p.id);
              return (
                <div key={slot}>
                  <p className="mb-1 text-[0.7rem] uppercase tracking-[0.15em] text-faint">{SLOT_LABEL[slot]}</p>
                  <div className="flex flex-wrap gap-1">
                    {SLOT_PARTS[slot].map((p) => (
                      <button key={p.id} type="button" aria-pressed={allowed.includes(p.id)} className={chip(allowed.includes(p.id))}
                        disabled={allowed.includes(p.id) && allowed.length === 1 && slot !== "sensors" && slot !== "extras"} onClick={() => toggleAllow(slot, p.id)}>{p.label}</button>
                    ))}
                  </div>
                </div>
              );
            })}
          </Section>

          <Section title="Required equipment" note="The challenge will not start unless these extras are fitted.">
            <div className="flex flex-wrap gap-1">
              {SLOT_PARTS.extras.map((p) => <button key={p.id} type="button" aria-pressed={spec.requires.includes(p.id)} className={chip(spec.requires.includes(p.id))} onClick={() => toggleRequire(p.id)}>{p.label}</button>)}
            </div>
          </Section>

          <label className="flex items-start gap-3 rounded-xl border border-signal/20 p-3 text-xs text-muted">
            <input type="checkbox" className="mt-0.5" checked={spec.blind} onChange={(e) => setSpec({ blind: e.target.checked })} />
            <span><span className="text-foreground">Start in Blind Mode.</span> Players see only the instruments while the robot runs.</span>
          </label>
        </div>
      </div>

      <div className="border-t border-signal/15 p-4 sm:p-6 lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:border-t-0">
        <div className="mx-auto max-w-4xl">
          <div className="flex flex-wrap items-center gap-2">
            <p className="eyebrow flex-1">Example map · seed {seed}</p>
            {world.levels > 1 && Array.from({ length: world.levels }, (_, k) => <button key={k} type="button" aria-pressed={floor === k} className={chip(floor === k)} onClick={() => setLevel(k)}>Floor {k + 1}</button>)}
            <button type="button" className="btn-ghost btn-sm" onClick={() => setSeed(1 + Math.floor(Math.random() * 999999))}><Dices size={14} /> Another example</button>
          </div>
          <div ref={box} className="mt-2 w-full overflow-hidden rounded-xl border border-signal/20 bg-black/40">
            <canvas ref={canvas} role="img" aria-label={`Example map for ${spec.name}`} />
          </div>
          <p className="mt-2 text-[0.7rem] leading-snug text-faint">One example of what your recipe makes. Every launch generates a different map, and players never see the map in advance: their briefing lists only the kinds of hazard below.</p>
          {shortBy.length > 0 && <p className="mt-2 rounded-lg border border-amber-400/40 p-2 text-xs text-amber-200">This map is crowded: the generator placed fewer {shortBy.map((h) => h.label.toLowerCase()).join(", ")} than your minimum so that a route to the goal still exists. Lower the counts for a fairer challenge.</p>}
          <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1">
            {MAP_LEGEND.map(([n, c]) => <span key={n} className="flex items-center gap-1 text-[0.65rem] text-faint"><span className="h-2.5 w-2.5 rounded-full" style={{ background: c }} />{n}</span>)}
          </div>

          <div className="mt-5 grid gap-4 text-sm sm:grid-cols-3">
            {([["Hazards", challenge.intel.hazards], ["Terrain", challenge.intel.terrain], ["Moving objects", challenge.intel.objects]] as const).map(([h, items]) => (
              <div key={h}><p className="eyebrow mb-1">{h}</p>{items.length ? <ul className="space-y-1 text-xs leading-relaxed text-muted">{items.map((i) => <li key={i}>{i}</li>)}</ul> : <p className="text-xs text-faint">None.</p>}</div>
            ))}
          </div>

          <div className="mt-6 flex flex-wrap gap-2">
            <button type="button" className="btn-gold" onClick={play}><Play size={16} /> Play this challenge</button>
            <button type="button" className="btn-ghost" onClick={save}><Save size={16} /> Save</button>
            <button type="button" className="btn-ghost" onClick={share}><Link2 size={16} /> Copy share link</button>
            <button type="button" className="btn-ghost" disabled={test.busy} onClick={tryRobot}><Dices size={16} /> {test.busy ? "Testing…" : "Test my current robot ×10"}</button>
            <button type="button" className="btn-ghost" onClick={() => { setSpecRaw(DEFAULT_SPEC); setSeed(1); }}><RotateCcw size={16} /> Start over</button>
          </div>
          {flash && <p role="status" className="mt-2 flex items-center gap-1 text-xs text-signal"><Check size={14} /> {flash}</p>}
          {test.text && <p role="status" className="mt-3 rounded-lg border border-signal/30 p-3 text-xs text-muted">{test.text} A challenge nobody can clear is not much fun; one that every robot clears teaches nothing.</p>}

          {s.customs.length > 0 && (
            <div className="mt-8">
              <p className="eyebrow mb-2">My challenges (on this device)</p>
              <ul className="space-y-1.5">
                {s.customs.map((c) => (
                  <li key={c.id} className="flex items-center gap-2 rounded-lg border border-signal/15 px-3 py-2 text-sm">
                    <button type="button" className="flex-1 truncate text-left text-foreground hover:text-signal" onClick={() => { const d = decodeSpec(c.id); if (d) { setSpecRaw(d); setSeed(1); } }}>{c.name}</button>
                    <button type="button" className="text-muted hover:text-foreground" aria-label={`Delete ${c.name}`} onClick={() => st.removeCustom(c.id)}><Trash2 size={14} /></button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
