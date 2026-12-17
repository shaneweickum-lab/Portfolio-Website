"use client";

import { useMemo, useState } from "react";
import { Bot, Rocket } from "lucide-react";
import { STARTER_PROGRAM, FREE_SENSE, SENSORS, parseBlueprint, senseNamesFor, statsOf } from "@/game/robotics/parts";
import { MEM_LIMITS, SCRIPT_REFERENCE, compile } from "@/game/robotics/script";
import { SCOUT_MEM, SCOUT_SENSE } from "@/game/robotics/sim";
import { getStore, useSession } from "./use-session";

/** The Intelligence Laboratory: write the controller and see, live, whether it compiles with the hardware you installed. */
export function LabScene({ onLaunch }: { onLaunch: () => void }) {
  const s = useSession();
  const st = getStore();
  const bp = s.blueprint;
  const stats = useMemo(() => statsOf(bp), [bp]);
  const allSense = useMemo(() => ["t", "battery", "integrity", "level", ...SENSORS.flatMap((x) => x.reads)], []);
  const check = useMemo(() => compile(bp.program, senseNamesFor(bp), allSense, { memLimit: MEM_LIMITS[bp.cpu] ?? MEM_LIMITS.basic, grabber: bp.extras.includes("grabber"), scoutBay: bp.extras.includes("scout_bay") }), [bp, allSense]);
  const bay = bp.extras.includes("scout_bay");
  const scoutCheck = useMemo(() => (bay && bp.scoutProgram?.trim() ? compile(bp.scoutProgram, SCOUT_SENSE, SCOUT_SENSE, { role: "scout", memLimit: SCOUT_MEM }) : null), [bay, bp.scoutProgram]);
  const [note, setNote] = useState<string | null>(null);

  const onText = (v: string) => {
    // A whole blueprint pasted into the program box loads as a blueprint rather than failing on line 1.
    if (/^\s*(```\w*\s*)?chassis\s*:/im.test(v)) {
      const p = parseBlueprint(v);
      if (p.ok) { st.setBlueprint(p.blueprint); setNote("Loaded the pasted blueprint."); return; }
      setNote(p.errors.join(" ")); return;
    }
    setNote(null);
    st.set({ blueprint: { ...bp, program: v }, started: true, run: null, stress: null });
  };
  const names = senseNamesFor(bp).filter((n) => !FREE_SENSE.includes(n));

  return (
    <div className="flex h-full min-h-0 flex-col lg:flex-row">
      <div className="flex min-h-0 flex-1 flex-col p-3 sm:p-4">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <p className="eyebrow">Controller (RoboScript)</p>
          <div className="flex gap-2">
            <button type="button" className="btn-ghost btn-sm" onClick={() => st.set({ blueprint: { ...bp, program: STARTER_PROGRAM }, started: true })}><Bot size={14} /> Starter program</button>
            <button type="button" className="btn-gold btn-sm" onClick={onLaunch}><Rocket size={14} /> Launch</button>
          </div>
        </div>
        <textarea className="field min-h-0 w-full flex-1 resize-none font-mono text-xs leading-relaxed sm:text-sm" spellCheck={false} autoCapitalize="off" autoCorrect="off" value={bp.program} onChange={(e) => onText(e.target.value)} aria-label="RoboScript program" />
        <div className="mt-2 text-xs" role="status">
          {check.ok ? <span className="text-signal">Compiles. Program fits the budget as far as it can be told before a run ({stats.cycles} cycles per tick available).</span>
            : <ul className="space-y-0.5 text-red-300">{check.errors.slice(0, 4).map((e, i) => <li key={i}>Line {e.line}: {e.message}</li>)}</ul>}
          {note && <p className="mt-1 text-muted">{note}</p>}
        </div>
        {bay && (
          <div className="mt-3">
            <p className="eyebrow mb-1">Scout program</p>
            <textarea className="field h-32 w-full resize-none font-mono text-xs leading-relaxed" spellCheck={false} autoCapitalize="off" autoCorrect="off" aria-label="Scout program" placeholder="The scout runs this once per tick after you deploy() it. Readings: sense.x, y, heading, goal_bearing, goal_dist, pit_*, rock_*, home_*. Use drive(), send(), recv()."
              value={bp.scoutProgram ?? ""} onChange={(e) => st.set({ blueprint: { ...bp, scoutProgram: e.target.value }, started: true, run: null, stress: null })} />
            <div className="mt-1 text-xs" role="status">
              {scoutCheck === null ? <span className="text-muted">No scout program: the scout will sit where it is deployed.</span>
                : scoutCheck.ok ? <span className="text-signal">Scout program compiles (40 cycles a tick, 8 memory cells).</span>
                : <ul className="space-y-0.5 text-red-300">{scoutCheck.errors.slice(0, 3).map((e, i) => <li key={i}>Scout, line {e.line}: {e.message}</li>)}</ul>}
            </div>
          </div>
        )}
      </div>
      <aside className="min-h-0 shrink-0 overflow-y-auto border-t border-signal/15 bg-black/25 p-4 lg:w-96 lg:border-l lg:border-t-0">
        <p className="eyebrow mb-2">Readings your hardware gives you</p>
        <p className="mb-2 text-xs text-muted">Free: {FREE_SENSE.join(", ")}.</p>
        {names.length ? <p className="flex flex-wrap gap-1.5">{names.map((n) => <code key={n} className="rounded bg-white/[0.06] px-1.5 py-0.5 text-[0.7rem] text-signal">sense.{n}</code>)}</p> : <p className="text-xs text-faint">No sensors installed. Add some in the workshop to read more.</p>}
        <p className="eyebrow mb-2 mt-5">Language reference</p>
        <pre className="whitespace-pre-wrap text-[0.7rem] leading-relaxed text-muted">{SCRIPT_REFERENCE}</pre>
      </aside>
    </div>
  );
}
