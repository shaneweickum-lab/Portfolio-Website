"use client";

import { useMemo, useState } from "react";
import { Bot, Check, Rocket, Upload } from "lucide-react";
import { STARTER_PROGRAM, FREE_SENSE, SENSORS, senseNamesFor, statsOf } from "@/game/robotics/parts";
import { parseEnvelope } from "@/game/proving-ground/blueprint/envelope";
import { STARTER_CPP, translateCpp, mapLine } from "@/game/proving-ground/controller/cpp";
import { MEM_LIMITS, SCRIPT_REFERENCE, compile } from "@/game/robotics/script";
import { SCOUT_MEM, SCOUT_SENSE } from "@/game/robotics/sim";
import { programFingerprint } from "@/game/proving-ground/session";
import { getStore, useSession } from "./use-session";
import { sfx } from "./sound";
import { starterSketchFor, sketchReport } from "@/game/proving-ground/arduino/robot";
import { ArduinoAside, SketchStatus } from "./arduino-panel";
import { HardwareBench } from "./hardware-bench";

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
  const [flashing, setFlashing] = useState(false);
  const [tab, setTab] = useState<"code" | "ref">("code");
  const isUno = bp.arduino !== undefined;
  const isCpp = !isUno && bp.cpp !== undefined;
  const report = useMemo(() => (bp.arduino !== undefined ? sketchReport(bp.arduino, bp) : null), [bp]);
  const tr = useMemo(() => (bp.cpp !== undefined ? translateCpp(bp.cpp, bp) : null), [bp]);
  const cppErrors = !tr ? [] : !tr.ok ? tr.errors : check.ok ? [] : check.errors.map((e) => ({ line: mapLine(tr.lineMap, e.line), message: e.message }));
  const onCpp = (v: string) => {
    const r = translateCpp(v, bp);
    st.set({ blueprint: { ...bp, cpp: v, program: r.ok ? r.source : bp.program }, started: true, run: null, stress: null });
  };
  const setMode = (mode: string) => {
    const { cpp: _c, arduino: _a, ...rest } = bp; void _c; void _a;
    if (mode === "uno") { st.set({ blueprint: { ...rest, arduino: bp.arduino ?? starterSketchFor(bp) }, started: true, run: null, stress: null }); return; }
    if (mode === "cpp") { setCppMode(true, rest); return; }
    st.set({ blueprint: rest, started: true, run: null, stress: null });
  };
  const setCppMode = (on: boolean, base: typeof bp = bp) => {
    const bp0 = base;
    if (on) { const r = translateCpp(STARTER_CPP, bp0); st.set({ blueprint: { ...bp0, cpp: STARTER_CPP, program: r.ok ? r.source : bp0.program }, started: true, run: null, stress: null }); }
    else { const { cpp: _drop, ...rest } = bp0; void _drop; st.set({ blueprint: rest, started: true, run: null, stress: null }); }
  };

  const onText = (v: string) => {
    // A whole blueprint pasted into the program box loads as a blueprint rather than failing on line 1.
    if (/^\s*(```\w*\s*)?(chassis|roboscript_version)\s*:/im.test(v)) {
      const p = parseEnvelope(v);
      if (p.ok) { st.setBlueprint(p.blueprint); setNote("Loaded the pasted blueprint."); return; }
      setNote(p.errors.join(" ")); return;
    }
    setNote(null);
    st.set({ blueprint: { ...bp, program: v }, started: true, run: null, stress: null });
  };
  const onBoard = s.uploaded !== null && s.uploaded === programFingerprint(bp);
  const blocked = (isUno ? !report?.ok : isCpp ? cppErrors.length > 0 : !check.ok) || (scoutCheck !== null && !scoutCheck.ok);
  const upload = () => {
    if (flashing) return;
    if (blocked) { setNote("Fix the errors first. The robot will not accept a program that does not compile."); return; }
    setNote(null); setFlashing(true); sfx.select();
    setTimeout(() => { st.upload(); setFlashing(false); sfx.start(); }, 900);
  };
  const names = senseNamesFor(bp).filter((n) => !FREE_SENSE.includes(n));

  return (
    <div className="flex h-full min-h-0 flex-col overflow-y-auto lg:flex-row lg:overflow-hidden">
      <div className="flex flex-col p-3 sm:p-4 lg:min-h-0 lg:flex-1">
        <div className="mb-2 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <p className="eyebrow hidden sm:block">Controller</p>
            <select className="field !py-1.5 text-sm sm:!w-auto sm:text-xs" value={isUno ? "uno" : isCpp ? "cpp" : "rs"} onChange={(e) => setMode(e.target.value)} aria-label="Controller language">
              <option value="rs">RoboScript</option><option value="cpp">Arduino C++ (simplified)</option><option value="uno">Arduino Uno (real hardware)</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:flex">
            <button type="button" className="btn-ghost btn-sm justify-center" onClick={() => st.set({ blueprint: isUno ? { ...bp, arduino: starterSketchFor(bp) } : { ...bp, program: STARTER_PROGRAM }, started: true })}><Bot size={14} className="shrink-0" /> <span className="sm:hidden">Starter</span><span className="hidden sm:inline">{isUno ? "Starter sketch" : "Starter program"}</span></button>
            <button type="button" className={`${onBoard ? "btn-ghost" : "btn-gold"} btn-sm justify-center`} disabled={flashing} onClick={upload}>
              {onBoard ? <Check size={14} className="shrink-0" /> : <Upload size={14} className="shrink-0" />} {flashing ? "Uploading…" : onBoard ? "Uploaded" : <><span className="sm:hidden">Upload</span><span className="hidden sm:inline">Upload to robot</span></>}
            </button>
            <button type="button" className={`${onBoard ? "btn-gold" : "btn-ghost"} btn-sm justify-center max-sm:hidden!`} onClick={onLaunch}><Rocket size={14} className="shrink-0" /> Launch</button>
          </div>
        </div>
        <div className="mb-2 flex rounded-lg border border-white/10 p-0.5 text-xs lg:hidden" role="tablist" aria-label="Laboratory view">
          {(["code", "ref"] as const).map((k) => (
            <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`flex-1 rounded-md py-1.5 ${tab === k ? "bg-signal/20 text-signal" : "text-muted"}`}>{k === "code" ? "Code" : isUno ? "Wiring & reference" : "Readings & reference"}</button>
          ))}
        </div>
        <div className={tab === "code" ? "contents" : "hidden lg:contents"}>
        <p role="status" className={`mb-2 text-xs ${onBoard ? "text-signal" : "text-amber-200/90"}`}>
          {flashing ? "Writing the program to the robot…" : onBoard ? "The robot holds this program." : s.uploaded === null ? "No program on the robot yet. It will not move until you upload one." : "You changed the program. The robot still holds the previous upload."}
        </p>
        {isUno ? (
          <>
            <textarea className="field h-[58dvh] min-h-[16rem] w-full resize-none font-mono text-[13px] leading-relaxed sm:text-sm lg:h-auto lg:min-h-0 lg:flex-1" spellCheck={false} data-gramm="false" data-gramm_editor="false" data-enable-grammarly="false" autoCapitalize="off" autoCorrect="off" value={bp.arduino} onChange={(e) => st.set({ blueprint: { ...bp, arduino: e.target.value }, started: true, run: null, stress: null })} aria-label="Arduino sketch" />
            {report && <SketchStatus report={report} />}
            {note && <p className="mt-1 text-xs text-muted">{note}</p>}
          </>
        ) : isCpp ? (
          <>
            <textarea className="field h-[58dvh] min-h-[16rem] w-full resize-none font-mono text-[13px] leading-relaxed sm:text-sm lg:h-auto lg:min-h-0 lg:flex-1" spellCheck={false} data-gramm="false" data-gramm_editor="false" data-enable-grammarly="false" autoCapitalize="off" autoCorrect="off" value={bp.cpp} onChange={(e) => onCpp(e.target.value)} aria-label="Arduino C++ controller" />
            <div className="mt-2 text-xs" role="status">
              {cppErrors.length === 0 ? <span className="text-signal">Translates and compiles ({stats.cycles} cycles per tick available). This is a documented subset of Arduino C++, not full C++.</span>
                : <ul className="space-y-0.5 text-red-300">{cppErrors.slice(0, 4).map((e, i) => <li key={i}>Line {e.line}: {e.message}</li>)}</ul>}
              {tr?.ok && tr.warnings.map((w, i) => <p key={i} className="mt-1 text-amber-200/80">{w}</p>)}
            </div>
          </>
        ) : (
          <>
            <textarea className="field h-[58dvh] min-h-[16rem] w-full resize-none font-mono text-[13px] leading-relaxed sm:text-sm lg:h-auto lg:min-h-0 lg:flex-1" spellCheck={false} data-gramm="false" data-gramm_editor="false" data-enable-grammarly="false" autoCapitalize="off" autoCorrect="off" value={bp.program} onChange={(e) => onText(e.target.value)} aria-label="RoboScript program" />
            <div className="mt-2 text-xs" role="status">
              {check.ok ? <span className="text-signal">Compiles. Program fits the budget as far as it can be told before a run ({stats.cycles} cycles per tick available).</span>
                : <ul className="space-y-0.5 text-red-300">{check.errors.slice(0, 4).map((e, i) => <li key={i}>Line {e.line}: {e.message}</li>)}</ul>}
              {note && <p className="mt-1 text-muted">{note}</p>}
            </div>
          </>
        )}
        {bay && (
          <div className="mt-3">
            <p className="eyebrow mb-1">Scout program</p>
            <textarea className="field h-32 w-full resize-none font-mono text-xs leading-relaxed" spellCheck={false} data-gramm="false" data-gramm_editor="false" data-enable-grammarly="false" autoCapitalize="off" autoCorrect="off" aria-label="Scout program" placeholder="The scout runs this once per tick after you deploy() it. Readings: sense.x, y, heading, goal_bearing, goal_dist, pit_*, rock_*, home_*. Use drive(), send(), recv()."
              value={bp.scoutProgram ?? ""} onChange={(e) => st.set({ blueprint: { ...bp, scoutProgram: e.target.value }, started: true, run: null, stress: null })} />
            <div className="mt-1 text-xs" role="status">
              {scoutCheck === null ? <span className="text-muted">No scout program: the scout will sit where it is deployed.</span>
                : scoutCheck.ok ? <span className="text-signal">Scout program compiles (40 cycles a tick, 8 memory cells).</span>
                : <ul className="space-y-0.5 text-red-300">{scoutCheck.errors.slice(0, 3).map((e, i) => <li key={i}>Scout, line {e.line}: {e.message}</li>)}</ul>}
            </div>
          </div>
        )}
        </div>
      </div>
      <aside className={`${tab === "ref" ? "block" : "hidden"} border-signal/15 bg-black/25 p-4 lg:block lg:min-h-0 lg:w-96 lg:shrink-0 lg:overflow-y-auto lg:border-l`}>
        <HardwareBench />
        {isUno ? <ArduinoAside bp={bp} report={report} /> : <>
        <p className="eyebrow mb-2">Readings your hardware gives you</p>
        <p className="mb-2 text-xs text-muted">Free: {FREE_SENSE.join(", ")}.</p>
        {names.length ? <p className="flex flex-wrap gap-1.5">{names.map((n) => <code key={n} className="rounded bg-white/[0.06] px-1.5 py-0.5 text-[0.7rem] text-signal">sense.{n}</code>)}</p> : <p className="text-xs text-faint">No sensors installed. Add some in the workshop to read more.</p>}
        <p className="eyebrow mb-2 mt-5">Language reference</p>
        <pre className="whitespace-pre-wrap text-[0.7rem] leading-relaxed text-muted">{SCRIPT_REFERENCE}</pre>
        </>}
      </aside>
    </div>
  );
}
