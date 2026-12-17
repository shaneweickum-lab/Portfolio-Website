"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { Check } from "lucide-react";
import { BATTERIES, CHASSIS, CPUS, DRIVES, EXTRAS, MOTORS, SENSORS, statsOf, type Blueprint, type Part } from "@/game/robotics/parts";
import type { Slot } from "@/game/robotics/voxel";
import type { Quality } from "@/game/proving-ground/quality";
import { NO_OVERLAYS, type OverlayFlags } from "@/game/geometry/overlays";
import { OverlayChips } from "./overlay-chips";

const WorkbenchView = dynamic(() => import("./voxel-scene").then((m) => m.WorkbenchView), {
  ssr: false,
  loading: () => <div className="flex h-full items-center justify-center text-xs text-faint">Loading the workbench…</div>,
});

interface SlotDef { id: Slot; label: string; multi: boolean; parts: Part[]; key: keyof Blueprint }
const SLOTS: SlotDef[] = [
  { id: "chassis", label: "Hull", multi: false, parts: CHASSIS, key: "chassis" },
  { id: "drive", label: "Drive", multi: false, parts: DRIVES, key: "drive" },
  { id: "motor", label: "Motor", multi: false, parts: MOTORS, key: "motor" },
  { id: "battery", label: "Battery", multi: false, parts: BATTERIES, key: "battery" },
  { id: "cpu", label: "Computer", multi: false, parts: CPUS, key: "cpu" },
  { id: "sensors", label: "Sensors", multi: true, parts: SENSORS, key: "sensors" },
  { id: "extras", label: "Extras", multi: true, parts: EXTRAS, key: "extras" },
];

/** A KSP-style workbench: orbit the 3D robot, click a part (or a tab) and pick what goes in that slot. */
export function Workbench({ bp, budget, onChange, layout = "stack", quality }: { bp: Blueprint; budget: { cost: number; mass: number }; onChange: (b: Blueprint) => void; layout?: "stack" | "split"; quality?: Quality }) {
  const [slot, setSlot] = useState<Slot>("chassis");
  const [fail, setFail] = useState(false);
  const [ov, setOv] = useState<OverlayFlags>(NO_OVERLAYS);
  const [wv, setWv] = useState({ exploded: false, xray: false });
  const st = statsOf(bp);
  const def = SLOTS.find((s) => s.id === slot) ?? SLOTS[0];
  const chosen = (id: string) => (def.multi ? (bp[def.key] as string[]).includes(id) : bp[def.key] === id);
  const pick = (id: string) => {
    if (def.multi) {
      const cur = bp[def.key] as string[];
      onChange({ ...bp, [def.key]: cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id] });
    } else onChange({ ...bp, [def.key]: id });
  };
  const over = st.cost > budget.cost || st.mass > budget.mass;

  // Bill of materials: what each fitted part costs in money and kilograms.
  const bom: { name: string; cost: number; mass: number }[] = [];
  const look = (parts: Part[], id: string) => parts.find((p) => p.id === id);
  for (const [parts, id] of [[CHASSIS, bp.chassis], [DRIVES, bp.drive], [MOTORS, bp.motor], [BATTERIES, bp.battery], [CPUS, bp.cpu]] as const) { const p = look(parts, id); if (p) bom.push({ name: p.label, cost: p.cost, mass: p.mass }); }
  for (const id of bp.sensors) { const p = look(SENSORS, id); if (p) bom.push({ name: p.label, cost: p.cost, mass: p.mass }); }
  for (const id of bp.extras) { const p = look(EXTRAS, id); if (p) bom.push({ name: p.label, cost: p.cost, mass: p.mass }); }

  const split = layout === "split";
  const view = !fail ? (
    <div className={split ? "relative h-full w-full overflow-hidden" : "relative h-64 overflow-hidden rounded-xl border border-signal/15 sm:h-72"}>
      <WorkbenchView bp={bp} selected={slot} onSelect={setSlot} onFail={() => setFail(true)} quality={quality} overlays={ov} view={wv} />
      <div className="pointer-events-auto absolute bottom-2 left-2 flex flex-wrap gap-1.5">
        <OverlayChips value={ov} onChange={setOv} />
        {([["exploded", "Exploded"], ["xray", "X-ray"]] as const).map(([k, label]) => (
          <button key={k} type="button" aria-pressed={wv[k]} onClick={() => setWv({ ...wv, [k]: !wv[k] })} className={`rounded-full border px-2.5 py-0.5 text-[0.7rem] backdrop-blur-sm ${wv[k] ? "border-signal bg-signal/25 text-foreground" : "border-signal/25 bg-black/40 text-muted"}`}>{label}</button>
        ))}
      </div>
    </div>
  ) : null;
  const header = (
    <div className="flex items-center justify-between gap-4">
      <p className="eyebrow">Workbench</p>
      <p className={`text-xs ${over ? "text-red-400" : "text-muted"}`}>Cost {st.cost}/{budget.cost} · Mass {st.mass}/{budget.mass} kg</p>
    </div>
  );
  const panel = (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Robot slots">
        {SLOTS.map((s) => (
          <button key={s.id} type="button" role="tab" aria-selected={slot === s.id} onClick={() => setSlot(s.id)}
            className={`rounded-full border px-3 py-1 text-xs transition ${slot === s.id ? "border-signal bg-signal/15 text-foreground" : "border-signal/25 text-muted hover:text-foreground"}`}>
            {s.label}
          </button>
        ))}
      </div>
      <ul className="grid gap-2 sm:grid-cols-2" aria-label={`${def.label} options`}>
        {def.parts.map((p) => {
          const on = chosen(p.id);
          return (
            <li key={p.id}>
              <button type="button" onClick={() => pick(p.id)} aria-pressed={on}
                className={`flex h-full w-full flex-col rounded-xl border p-3 text-left transition ${on ? "border-signal bg-signal/10" : "border-signal/20 hover:border-signal/50"}`}>
                <span className="flex items-center justify-between gap-2 text-sm text-foreground">
                  {p.label}
                  {on && <Check size={14} className="text-signal" aria-hidden />}
                </span>
                <span className="mt-0.5 text-xs text-faint">{p.cost} cost · {p.mass} kg</span>
                <span className="mt-1 text-xs leading-snug text-muted">{p.note}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <details className="rounded-xl border border-signal/15 p-3 text-xs text-muted">
        <summary className="cursor-pointer text-foreground">Engineering numbers</summary>
        <p className="mt-2">Top speed about {st.topSpeed.toFixed(1)} units/s · acceleration {st.accel.toFixed(1)} · {st.cycles} cycles/tick · {st.capacity} energy · {st.hp} hit points · power draw at full throttle about {(st.motorDraw + st.sensorDraw + st.cpuDraw).toFixed(1)}/s (about {(st.capacity / Math.max(0.1, st.motorDraw + st.sensorDraw + st.cpuDraw)).toFixed(0)} seconds of battery).</p>
        <table className="mt-2 w-full text-left">
          <thead className="text-faint"><tr><th className="py-1 font-normal">Part</th><th className="font-normal">Cost</th><th className="font-normal">Mass</th></tr></thead>
          <tbody>{bom.map((r, i) => <tr key={i}><td className="py-0.5">{r.name}</td><td>{r.cost}</td><td>{r.mass}</td></tr>)}</tbody>
        </table>
      </details>
    </div>
  );
  if (split) {
    return (
      <div className="flex h-full min-h-0 flex-col lg:flex-row">
        <div className="relative h-[38%] min-h-[14rem] shrink-0 lg:h-full lg:min-h-0 lg:flex-1">
          {view}
          <div className="pointer-events-none absolute left-3 top-3 rounded-lg bg-black/40 px-3 py-1.5 backdrop-blur-sm">{header}</div>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto border-t border-signal/15 bg-black/25 p-4 lg:w-[26rem] lg:flex-none lg:border-l lg:border-t-0">{panel}</div>
      </div>
    );
  }
  return (
    <div className="space-y-4">
      {header}
      {view}
      {panel}
    </div>
  );
}
