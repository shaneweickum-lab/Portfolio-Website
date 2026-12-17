"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Boxes, ChevronRight, FlaskConical, Library, LogOut, Play, Rocket, Settings, ShieldCheck, Volume2, VolumeX, Waves, Wrench } from "lucide-react";
import { playAmbience, setMuted, sfx, stopAmbience, useMuted } from "./sound";
import { CHALLENGES, getChallenge } from "@/game/robotics/briefing";
import { getStore, useSession } from "./use-session";

interface Item { id: string; label: string; icon: React.ReactNode; blurb: string; detail: string; act?: () => void; href?: string; badge?: string; primary?: boolean }

/** The main menu: a game-style list over the live backdrop, with a details panel and keyboard navigation. */
export function MenuScene({ onSettings }: { onSettings: () => void }) {
  const s = useSession();
  const st = getStore();
  const reduce = useReducedMotion();
  const c = getChallenge(s.challengeId) ?? CHALLENGES[0];
  const items: Item[] = [
    ...(s.started ? [{ id: "continue", label: "Continue", icon: <Play size={18} />, primary: true, blurb: `Back to ${c.name}.`, detail: `Pick up where you left off: your robot, your program and the mission ${c.name}.`, act: () => st.go("workshop") }] : []),
    { id: "new", label: "New challenge", icon: <Rocket size={18} />, primary: !s.started, blurb: "Choose a mission and read its briefing.", detail: "Every mission builds a fresh map each run. The briefing tells you what kinds of hazard to expect, never where they are.", act: () => st.go("mission") },
    { id: "workshop", label: "Robotics Workshop", icon: <Wrench size={18} />, blurb: "Assemble your robot in 3D.", detail: "Choose a chassis, drive, motor, battery, computer, sensors and extras, within the mission's budget. Quick build picks a part per slot; modular build lets you place every part.", act: () => st.go("workshop") },
    { id: "lab", label: "Intelligence Laboratory", icon: <FlaskConical size={18} />, blurb: "Write your robot's program.", detail: "Program in RoboScript, check it before launch, and open the language reference and starter programs.", act: () => st.go("lab") },
    { id: "editor", label: "Challenge Editor", icon: <Boxes size={18} />, blurb: `Design your own challenge (${s.customs.length} saved).`, detail: "Choose the hazards, the floors and the parts allowed. The world generates itself around your choices, and you can share a link.", act: () => st.go("editor") },
    { id: "trials", label: "Certification Trials", icon: <ShieldCheck size={18} />, blurb: `Prove a design on fixed maps (${s.certificates.length} earned).`, detail: "Trials run your design on a fixed set of maps, so results can be compared. Pass to earn a certificate on this device.", act: () => st.go("trials") },
    { id: "library", label: "Blueprint Library", icon: <Library size={18} />, blurb: `Saved robots on this device (${s.library.length}).`, detail: "Save robots you are proud of and load them into any mission.", act: () => st.go("library") },
    { id: "abyss", label: "Into the Abyss", icon: <Waves size={18} />, badge: "Preview", blurb: "Underwater robots: ten dives.", detail: "An expansion in progress. Build a submersible, trim its ballast and dive against real pressure, buoyancy and drag, from a first dive to the hadal zone.", href: "/proving-ground/abyss" },
    { id: "settings", label: "Settings", icon: <Settings size={18} />, blurb: "Graphics, sound and fullscreen.", detail: "Graphics settings change only how scenes are drawn. Missions play out exactly the same at every setting.", act: onSettings },
    { id: "leave", label: "Leave", icon: <LogOut size={18} />, blurb: "Back to the School of Technology.", detail: "Your session is saved on this device.", href: "/workshop/play" },
  ];
  const [focus, setFocusRaw] = useState(0);
  const muted = useMuted();
  const setFocus = (i: number) => { if (i !== focus) sfx.hover(); setFocusRaw(i); };
  useEffect(() => {
    // The hum plays while the menu is open. Browsers hold sound until the first click or key press, so try again then.
    playAmbience("pad");
    const wake = () => playAmbience("pad");
    window.addEventListener("pointerdown", wake, { once: true });
    window.addEventListener("keydown", wake, { once: true });
    return () => { window.removeEventListener("pointerdown", wake); window.removeEventListener("keydown", wake); stopAmbience(); };
  }, []);
  const refs = useRef<(HTMLElement | null)[]>([]);
  const cur = items[Math.min(focus, items.length - 1)];

  const onKey = (e: React.KeyboardEvent) => {
    const dir = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
    if (!dir) return;
    e.preventDefault();
    const next = (focus + dir + items.length) % items.length;
    setFocus(next); refs.current[next]?.focus();
  };

  const row = (it: Item, i: number) => {
    const active = i === focus;
    const cls = `group relative flex w-full items-center gap-3 rounded-lg py-2.5 pl-4 pr-3 text-left outline-none transition sm:py-3 ${active ? "bg-gradient-to-r from-signal/25 via-signal/10 to-transparent text-foreground" : "text-foreground/75 hover:text-foreground"}`;
    const inner = (
      <>
        <span aria-hidden className={`absolute left-0 top-1/2 h-7 w-[3px] -translate-y-1/2 rounded-full bg-signal transition ${active ? "opacity-100" : "opacity-0"}`} />
        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${active || it.primary ? "bg-signal/25 text-signal" : "bg-white/[0.04] text-signal/70"}`}>{it.icon}</span>
        <span className="min-w-0 flex-1">
          <span className={`block font-display text-xl leading-tight sm:text-2xl ${it.primary ? "text-foreground" : ""}`}>
            {it.label}{it.badge && <span className="ml-2 rounded-full border border-amber-400/40 px-1.5 align-middle font-sans text-[0.55rem] uppercase tracking-[0.15em] text-amber-200">{it.badge}</span>}
          </span>
          <span className="block truncate text-xs text-muted lg:hidden">{it.blurb}</span>
        </span>
        <ChevronRight size={16} aria-hidden className={`shrink-0 text-signal transition ${active ? "translate-x-0 opacity-100" : "-translate-x-1 opacity-0"}`} />
      </>
    );
    const common = { ref: (n: HTMLElement | null) => { refs.current[i] = n; }, onMouseEnter: () => setFocus(i), onFocus: () => setFocus(i), className: cls, "aria-describedby": "menu-detail" };
    return (
      <motion.li key={it.id} initial={{ opacity: 0, x: reduce ? 0 : -24 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: reduce ? 0 : 0.15 + i * 0.05, duration: reduce ? 0 : 0.45 }}>
        {it.href ? <Link href={it.href} onClick={() => sfx.select()} {...common}>{inner}</Link> : <button type="button" onClick={() => { sfx.select(); it.act?.(); }} {...common}>{inner}</button>}
      </motion.li>
    );
  };

  return (
    <div className="relative h-full overflow-y-auto">
      {/* Shade the left side so the menu reads over the 3D scene. */}
      <div className="pointer-events-none fixed inset-0 bg-black/60 lg:bg-transparent lg:bg-gradient-to-r lg:from-black/85 lg:via-black/30 lg:to-transparent" aria-hidden />
      <div className="relative mx-auto flex min-h-full max-w-6xl flex-col px-5 py-6 sm:px-10 sm:py-10">
        <button type="button" onClick={() => setMuted(!muted)} aria-pressed={!muted} aria-label={muted ? "Turn sound on" : "Turn sound off"}
          className="absolute right-5 top-6 z-10 flex h-10 w-10 items-center justify-center rounded-full border border-signal/25 bg-black/40 text-muted backdrop-blur hover:text-foreground sm:right-10 sm:top-10">
          {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
        </button>
        <motion.header initial={{ opacity: 0, y: reduce ? 0 : -10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: reduce ? 0 : 0.6 }}>
          <p className="text-[0.6rem] uppercase tracking-[0.4em] text-signal/80">DreamWell School of Technology</p>
          <h1 className="mt-2 font-display text-4xl uppercase tracking-[0.05em] text-foreground sm:text-5xl">The Proving Ground</h1>
        </motion.header>

        <div className="mt-6 flex flex-1 flex-col gap-8 lg:mt-10 lg:flex-row lg:items-start">
          <nav aria-label="Main menu" className="w-full lg:w-[26rem]" onKeyDown={onKey}>
            <ul className="space-y-0.5">{items.map(row)}</ul>
          </nav>

          <motion.aside key={cur.id} id="menu-detail" aria-live="polite" initial={{ opacity: 0, y: reduce ? 0 : 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: reduce ? 0 : 0.25 }}
            className="hidden max-w-sm rounded-2xl border border-signal/20 bg-black/55 p-6 backdrop-blur-md lg:mt-2 lg:block">
            <p className="eyebrow mb-2">{cur.label}</p>
            <p className="text-sm leading-relaxed text-foreground/90">{cur.detail}</p>
            <div className="mt-6 border-t border-white/10 pt-4">
              <p className="eyebrow mb-3">Engineer&apos;s record</p>
              <dl className="grid grid-cols-2 gap-3 text-xs">
                {[["Current mission", c.name], ["Certificates", String(s.certificates.length)], ["Saved robots", String(s.library.length)], ["Own challenges", String(s.customs.length)]].map(([k, v]) => (
                  <div key={k}><dt className="text-faint">{k}</dt><dd className="mt-0.5 font-display text-lg leading-tight text-foreground">{v}</dd></div>
                ))}
              </dl>
            </div>
          </motion.aside>
        </div>

        <motion.footer initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: reduce ? 0 : 0.9 }} className="mt-8 flex flex-wrap items-center justify-between gap-2 text-[0.65rem] uppercase tracking-[0.2em] text-faint">
          <span>Coming later: Engineering Academy · Research Laboratory · Beyond the Horizon</span>
          <span className="hidden sm:inline">↑ ↓ to choose · Enter to select</span>
        </motion.footer>
      </div>
    </div>
  );
}
