"use client";

import Link from "next/link";
import { Waves, Bot, BookOpen, Boxes, FlaskConical, GraduationCap, Library, Play, Rocket, Settings, ShieldCheck, Telescope, Wrench } from "lucide-react";
import { getStore, useSession } from "./use-session";

function Tile({ icon, title, note, onClick, locked, primary }: { icon: React.ReactNode; title: string; note: string; onClick?: () => void; locked?: boolean; primary?: boolean }) {
  return (
    <button type="button" onClick={onClick} disabled={locked}
      className={`group flex h-full min-h-[5.5rem] items-center gap-4 rounded-2xl border p-4 text-left transition ${
        locked ? "cursor-not-allowed border-signal/10 opacity-45" : primary ? "border-signal bg-signal/15 hover:bg-signal/25" : "border-signal/25 bg-white/[0.02] hover:border-signal/60 hover:bg-signal/10"
      }`}>
      <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${primary ? "bg-signal/25 text-signal" : "bg-white/[0.05] text-signal"}`}>{icon}</span>
      <span className="min-w-0">
        <span className="block text-base text-foreground">{title}</span>
        <span className="block text-xs leading-snug text-muted">{locked ? "Opening in time." : note}</span>
      </span>
    </button>
  );
}

export function MenuScene({ onSettings }: { onSettings: () => void }) {
  const s = useSession();
  const st = getStore();
  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto flex min-h-full max-w-4xl flex-col justify-center px-5 py-8">
        <div className="mb-8 text-center">
          <p className="eyebrow mb-2 flex items-center justify-center gap-2"><Bot size={14} aria-hidden /> DreamWell School of Technology</p>
          <h1 className="font-display text-4xl text-foreground sm:text-6xl">The Proving Ground</h1>
          <p className="mx-auto mt-3 max-w-xl text-sm text-muted sm:text-base">Build the machine. Engineer its intelligence. Prove its adaptability.</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {s.started && <Tile primary icon={<Play size={20} />} title="Continue engineering" note="Back to your robot and your last mission." onClick={() => st.go("workshop")} />}
          <Tile primary={!s.started} icon={<Rocket size={20} />} title="New challenge" note="Pick a mission and read its briefing." onClick={() => st.go("mission")} />
          <Tile icon={<Wrench size={20} />} title="Robotics Workshop" note="Assemble your robot in 3D." onClick={() => st.go("workshop")} />
          <Tile icon={<FlaskConical size={20} />} title="Intelligence Laboratory" note="Write and check your robot's program." onClick={() => st.go("lab")} />
          <Tile icon={<Library size={20} />} title="Blueprint Library" note={`Saved robots on this device (${s.library.length}).`} onClick={() => st.go("library")} />
          <Tile icon={<BookOpen size={20} />} title="RoboScript Library" note="The language reference and starter programs." onClick={() => st.go("lab")} />
          <Tile icon={<Boxes size={20} />} title="Challenge Editor" note={`Choose the hazards and parts; the world builds itself (${s.customs.length} saved).`} onClick={() => st.go("editor")} />
          <Tile locked icon={<GraduationCap size={20} />} title="Engineering Academy" note="" />
          <Tile icon={<ShieldCheck size={20} />} title="Certification Trials" note={`Prove your design on fixed maps (${s.certificates.length} earned).`} onClick={() => st.go("trials")} />
          <Tile locked icon={<Telescope size={20} />} title="Research Laboratory" note="" />
          <Link href="/proving-ground/abyss" className="group flex h-full min-h-[5.5rem] items-center gap-4 rounded-2xl border border-signal/25 bg-white/[0.02] p-4 text-left transition hover:border-signal/60 hover:bg-signal/10">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/[0.05] text-signal"><Waves size={20} /></span>
            <span className="min-w-0"><span className="block text-base text-foreground">Into the Abyss <span className="ml-1 rounded-full border border-amber-400/40 px-1.5 text-[0.6rem] uppercase tracking-[0.15em] text-amber-200">Preview</span></span><span className="block text-xs leading-snug text-muted">Underwater robots: buoyancy, pressure and ten dives.</span></span>
          </Link>
          <Tile icon={<Settings size={20} />} title="Settings" note="Graphics quality and fullscreen." onClick={onSettings} />
        </div>
      </div>
    </div>
  );
}
