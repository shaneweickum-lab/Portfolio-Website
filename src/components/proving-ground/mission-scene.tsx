"use client";

import { useState } from "react";
import { Check, Copy, PackageOpen, PencilRuler, Plus, Wrench } from "lucide-react";
import { isCustomId, SLOT_PARTS } from "@/game/robotics/custom";
import { serialize } from "@/game/robotics/parts";
import { CHALLENGES, aiPrompt, getChallenge } from "@/game/robotics/briefing";
import { getStore, useSession } from "./use-session";

/** Mission Control: the contract only. Nothing about where things are. */
export function MissionScene() {
  const s = useSession();
  const st = getStore();
  const c = getChallenge(s.challengeId) ?? CHALLENGES[0];
  const [copied, setCopied] = useState(false);
  const [givenCopied, setGivenCopied] = useState(false);
  const [loaded, setLoaded] = useState<string | null>(null);
  const copy = async () => {
    try { await navigator.clipboard.writeText(aiPrompt()); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch { /* clipboard blocked */ }
  };
  return (
    <div className="flex h-full min-h-0 flex-col md:flex-row">
      <nav aria-label="Missions" className="flex shrink-0 gap-2 overflow-x-auto border-b border-signal/15 p-3 md:w-64 md:flex-col md:overflow-y-auto md:border-b-0 md:border-r">
        {CHALLENGES.map((x, i) => (
          <button key={x.id} type="button" onClick={() => st.setChallenge(x.id)} aria-current={x.id === c.id ? "true" : undefined}
            className={`shrink-0 rounded-xl border px-3 py-2 text-left text-sm transition md:w-full ${x.id === c.id ? "border-signal bg-signal/15 text-foreground" : "border-signal/20 text-muted hover:text-foreground"}`}>
            <span className="block text-[0.65rem] uppercase tracking-[0.2em] text-faint">Mission {i + 1}</span>
            {x.name}
          </button>
        ))}
        <p className="hidden pt-3 text-[0.65rem] uppercase tracking-[0.2em] text-faint md:block">My challenges</p>
        {s.customs.map((x) => (
          <button key={x.id} type="button" onClick={() => st.setChallenge(x.id)} aria-current={x.id === c.id ? "true" : undefined}
            className={`shrink-0 truncate rounded-xl border px-3 py-2 text-left text-sm transition md:w-full ${x.id === c.id ? "border-signal bg-signal/15 text-foreground" : "border-signal/20 text-muted hover:text-foreground"}`}>
            {x.name}
          </button>
        ))}
        <button type="button" onClick={() => st.go("editor")} className="flex shrink-0 items-center gap-1.5 rounded-xl border border-dashed border-signal/30 px-3 py-2 text-left text-sm text-muted hover:text-foreground md:w-full"><Plus size={14} /> Make a challenge</button>
      </nav>
      <div className="min-h-0 flex-1 overflow-y-auto p-5 sm:p-8">
        <div className="mx-auto max-w-3xl">
          <p className="eyebrow mb-1">Mission briefing</p>
          <h2 className="font-display text-3xl text-foreground sm:text-4xl">{c.name}</h2>
          <p className="mt-1 text-sm italic text-muted">{c.tagline}</p>
          <p className="mt-4 text-sm leading-relaxed text-muted">{c.story}</p>
          <div className="mt-5 grid grid-cols-3 gap-3 text-center">
            {[["Time limit", `${c.limit}s`], ["Cost budget", String(c.budget.cost)], ["Mass limit", `${c.budget.mass} kg`]].map(([k, v]) => (
              <div key={k} className="rounded-xl border border-signal/20 p-3"><p className="text-[0.65rem] uppercase tracking-[0.2em] text-faint">{k}</p><p className="font-display text-xl text-foreground">{v}</p></div>
            ))}
          </div>
          <div className="mt-6 grid gap-5 text-sm sm:grid-cols-3">
            {([["Hazards", c.intel.hazards], ["Moving terrain", c.intel.terrain], ["Moving objects", c.intel.objects]] as const).map(([h, items]) => (
              <div key={h}>
                <p className="eyebrow mb-1">{h}</p>
                {items.length ? <ul className="space-y-1.5 text-xs leading-relaxed text-muted">{items.map((i) => <li key={i}>{i}</li>)}</ul> : <p className="text-xs text-faint">None.</p>}
              </div>
            ))}
          </div>
          <p className="mt-6 text-xs text-faint">You are never shown the map in advance. A new one is generated every launch, so design for any layout. The AI copy holds only the rules and the RoboScript structure: describe this mission to your AI in your own words.</p>
          {c.target && <p className="mt-6 rounded-xl border border-signal/30 p-3 text-xs leading-relaxed text-muted"><span className="text-foreground">Your target:</span> clear at least {c.target} of 10 maps with <b>Stress ×10</b>. One lucky run does not count. Improve the design a step at a time until the result holds up.</p>}
          {c.requires && <p className="mt-6 rounded-xl border border-signal/30 p-3 text-xs leading-relaxed text-muted"><span className="text-foreground">Required equipment:</span> {c.requires.map((r) => r.replace(/_/g, " ")).join(", ")}. The mission will not start without it.</p>}
          {c.allow && (
            <div className="mt-6 rounded-xl border border-signal/30 p-3 text-xs leading-relaxed text-muted">
              <p className="mb-1 text-foreground">Parts allowed in this challenge</p>
              <ul className="space-y-0.5">{(Object.entries(c.allow) as [keyof typeof SLOT_PARTS, string[]][]).map(([slot, ids]) => <li key={slot}><span className="capitalize text-faint">{slot === "cpu" ? "computer" : slot}:</span> {ids.length ? ids.map((id) => SLOT_PARTS[slot].find((p) => p.id === id)?.label ?? id).join(", ") : "none"}</li>)}</ul>
            </div>
          )}
          {isCustomId(c.id) && <button type="button" className="btn-ghost btn-sm mt-4" onClick={() => st.go("editor")}><PencilRuler size={14} /> Edit in the Challenge Editor</button>}
          {c.given && (
            <div className="mt-6 rounded-xl border border-signal/30 bg-signal/[0.06] p-4 text-sm">
              <p className="eyebrow mb-1">A robot has been prepared for you</p>
              <p className="text-xs leading-relaxed text-muted">{c.given.note} It has a flaw. Run it, read what happens, then find the flaw yourself or with your assistant, and fix it.</p>
              <div className="mt-3 flex flex-wrap gap-3">
                <button type="button" className="btn-ghost btn-sm" onClick={() => { st.setBlueprint(c.given!.blueprint); setLoaded(c.id); }}>
                  {loaded === c.id ? <Check size={14} /> : <PackageOpen size={14} />} {loaded === c.id ? "Loaded into the workshop" : "Load it into the workshop"}
                </button>
                <button type="button" className="btn-ghost btn-sm" onClick={async () => { try { await navigator.clipboard.writeText(serialize(c.given!.blueprint)); setGivenCopied(true); setTimeout(() => setGivenCopied(false), 1800); } catch { /* clipboard blocked */ } }}>
                  {givenCopied ? <Check size={14} /> : <Copy size={14} />} Copy it for my AI
                </button>
              </div>
            </div>
          )}
          <label className="mt-6 flex items-start gap-3 rounded-xl border border-signal/20 p-3 text-xs text-muted">
            <input type="checkbox" className="mt-0.5" checked={s.blind} onChange={(e) => st.set({ blind: e.target.checked })} />
            <span><span className="text-foreground">Blind Mode.</span> The map stays hidden while the robot runs. You see only its instruments and event log, as if the robot were out of sight, and can reveal the map afterwards. Good practice for programs that must not rely on being watched.</span>
          </label>
          <div className="mt-6 flex flex-wrap gap-3">
            <button type="button" className="btn-gold" onClick={() => st.go("workshop")}><Wrench size={16} /> Enter the workshop</button>
            <button type="button" className="btn-ghost" onClick={copy}>{copied ? <Check size={16} /> : <Copy size={16} />} Copy the rules for my AI</button>
          </div>
        </div>
      </div>
    </div>
  );
}
