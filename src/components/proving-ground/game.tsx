"use client";

import Link from "next/link";
import { SceneBoundary } from "./view-boundary";
import { FullscreenGate, enterFullscreen, fullscreenSupported, useIsFullscreen } from "./fullscreen-gate";
import { useCallback, useEffect, useState } from "react";
import { ClipboardList, Cpu, Dices, FlaskConical, Home, Maximize2, Minimize2, Rocket, Settings, Target, Wrench, X, Box } from "lucide-react";
import { simulate } from "@/game/proving-ground/sim-client";
import { runRequestOf, type Scene } from "@/game/proving-ground/session";
import { QUALITIES, type Quality } from "@/game/proving-ground/quality";
import { CHALLENGES, getChallenge } from "@/game/robotics/briefing";
import { Workbench } from "@/components/robotics/workbench";
import { getStore, useSession } from "./use-session";
import { MenuScene } from "./menu-scene";
import { MissionScene } from "./mission-scene";
import { LabScene } from "./lab-scene";
import { LibraryScene } from "./library-scene";
import { LaunchScene } from "./launch-scene";
import { ArenaScene } from "./arena-scene";
import { DebriefScene } from "./debrief-scene";
import { blueprintToGraph } from "@/game/proving-ground/blueprint/graph";
import { AssemblyScene } from "./assembly-scene";
import { TrialsScene } from "./trials-scene";
import { EditorScene } from "./editor-scene";
import { IntroScreen } from "./intro-screen";
import { TitleBackdrop } from "./title-backdrop";
import { setMuted, sfx, useMuted } from "./sound";
import { parseLessonContext } from "@/game/proving-ground/curriculum/links";

const STEPS: { id: Scene; label: string; Icon: typeof Home }[] = [
  { id: "mission", label: "Mission", Icon: Target },
  { id: "workshop", label: "Workshop", Icon: Wrench },
  { id: "lab", label: "Laboratory", Icon: FlaskConical },
  { id: "arena", label: "Arena", Icon: Box },
  { id: "debrief", label: "Debrief", Icon: ClipboardList },
];

const newSeed = () => 1 + Math.floor(Math.random() * 999999);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** The whole game in one full-viewport shell. Every scene reads and writes the same session. */
export function ProvingGroundGame() {
  const s = useSession();
  const st = getStore();
  const [busy, setBusy] = useState(false);
  const [settings, setSettings] = useState(false);
  const full = useIsFullscreen();
  // The full-screen cover waits until the game knows whether the title screen will show (its key press enters full screen).
  const [decided, setDecided] = useState(false);
  const [back, setBack] = useState<string | null>(null);
  const [intro, setIntro] = useState(false);
  const INTRO_KEY = "pg-intro-seen";
  const muted = useMuted();
  // Called inside the title screen's key press or tap, which is what lets the browser go full screen.
  const endIntro = useCallback(() => { void enterFullscreen(); sfx.start(); setIntro(false); try { sessionStorage.setItem(INTRO_KEY, "1"); } catch { /* storage blocked */ } }, []);

  useEffect(() => {
    st.load();
    // Arriving from a lesson: open that lesson's challenge and remember the way back.
    const ctx = parseLessonContext(window.location.search);
    if (ctx) { st.setChallenge(ctx.challenge); st.go("mission"); const id = setTimeout(() => { setBack(ctx.back); setDecided(true); }, 0); return () => clearTimeout(id); }
    // The title screen, once per browser session, only when the game opens on its menu.
    let seen = true;
    try { seen = sessionStorage.getItem(INTRO_KEY) === "1"; } catch { /* storage blocked: skip the intro */ }
    const showIntro = !seen && st.getState().scene === "menu";
    const id = setTimeout(() => { if (showIntro) setIntro(true); setDecided(true); }, 0);
    return () => clearTimeout(id);
  }, [st]);
  useEffect(() => {
    if (!settings) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setSettings(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [settings]);
  useEffect(() => {
    // The game owns the viewport: no page scrolling underneath it.
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, []);

  const toggleFull = async () => {
    try { if (document.fullscreenElement) await document.exitFullscreen(); else await enterFullscreen(); } catch { /* not supported here */ }
  };
  const canFull = typeof document !== "undefined" && fullscreenSupported();

  const launch = useCallback(async (seed?: number) => {
    const cur = st.getState();
    const problems = st.buildProblems();
    if (problems.length) { st.set({ scene: "launch", errors: problems, stress: null }); return; }
    st.set({ scene: "launch", errors: [], stress: null });
    setBusy(true);
    const req = runRequestOf(cur, seed ?? newSeed());
    const [resp] = await Promise.all([simulate({ kind: "run", ...req }), sleep(2100)]);
    setBusy(false);
    if (resp.kind !== "run") return;
    if (resp.outcome.ok) {
      const patch = { run: { result: resp.outcome.result, challengeId: cur.challengeId }, started: true, errors: [] as string[] };
      st.set(st.getState().scene === "launch" ? { ...patch, scene: "arena" } : patch);
    } else st.set({ errors: resp.outcome.errors });
  }, [st]);

  const stress = useCallback(async () => {
    const cur = st.getState();
    const problems = st.buildProblems();
    if (problems.length) { st.set({ scene: "launch", errors: problems }); return; }
    setBusy(true);
    const req = runRequestOf(cur, newSeed());
    const resp = await simulate({ kind: "stress", ...req, runs: 10 });
    setBusy(false);
    if (resp.kind !== "stress") return;
    if ("errors" in resp.outcome) st.set({ scene: "launch", errors: resp.outcome.errors });
    else st.set({ stress: resp.outcome });
  }, [st]);

  const c = getChallenge(s.challengeId) ?? CHALLENGES[0];
  const inMenu = s.scene === "menu";
  const titleScreens = inMenu || intro;
  const hasRun = !!s.run;
  const disabled = (id: Scene) => (id === "arena" || id === "debrief") && !hasRun;

  const stepper = (cls: string, btn: (active: boolean, off: boolean) => string, labelCls = "") => (
    <nav aria-label="Game scenes" className={cls}>
      {STEPS.map(({ id, label, Icon }) => (
        <button key={id} type="button" disabled={disabled(id)} aria-current={s.scene === id ? "page" : undefined} onClick={() => st.go(id)} className={btn(s.scene === id, disabled(id))}>
          <Icon size={16} aria-hidden /> <span className={labelCls}>{label}</span>
        </button>
      ))}
    </nav>
  );

  return (
    <div data-wing="workshop" className="fixed inset-0 z-[80] flex flex-col overflow-hidden overscroll-none bg-[#050b0c] text-foreground" style={{ paddingTop: "env(safe-area-inset-top)" }}>
      {titleScreens && (
        <div className="absolute inset-0" style={{ background: "radial-gradient(ellipse at 65% 60%, #12302c 0%, #050b0c 70%)" }}>
          <TitleBackdrop shot={intro ? "intro" : "menu"} quality={s.quality} />
        </div>
      )}
      <header className={`${titleScreens ? "hidden" : "flex"} h-12 shrink-0 items-center gap-2 border-b border-signal/15 bg-black/40 px-2 sm:px-3`}>
        <button type="button" onClick={() => st.go("menu")} className="flex min-h-10 items-center gap-2 rounded-lg px-2 text-sm hover:bg-white/[0.05]" aria-label="Main menu">
          <Cpu size={18} className="text-signal" aria-hidden />
          <span className={`whitespace-nowrap font-display text-base sm:text-lg ${inMenu ? "" : "hidden sm:inline"}`}>The Proving Ground</span>
        </button>
        {!inMenu && stepper("ml-2 hidden items-center gap-1 md:flex", (a, off) => `flex min-h-9 items-center gap-1.5 rounded-lg px-3 text-xs transition ${a ? "bg-signal/20 text-foreground" : "text-muted hover:text-foreground"} ${off ? "opacity-30" : ""}`)}
        <span className="flex-1" />
        {back && <Link href={back} className="btn-ghost btn-sm whitespace-nowrap" aria-label="Back to the lesson">← <span className="hidden 2xl:inline">Back to the lesson</span><span className="2xl:hidden">Lesson</span></Link>}
        {!inMenu && s.scene !== "launch" && s.scene !== "arena" && (
          <>
            <span className="hidden whitespace-nowrap text-xs text-muted 2xl:block">{c.name}</span>
            <button type="button" className="btn-ghost btn-sm" disabled={busy} onClick={stress}><Dices size={14} /> <span className="hidden sm:inline">Stress ×10</span></button>
            <button type="button" className="btn-gold btn-sm" disabled={busy} onClick={() => launch()}><Rocket size={14} /> Launch</button>
          </>
        )}
        <button type="button" onClick={() => setSettings((v) => !v)} aria-expanded={settings} aria-label="Settings" className="flex h-10 w-10 items-center justify-center rounded-lg text-muted hover:bg-white/[0.05] hover:text-foreground"><Settings size={18} /></button>
        <Link href="/workshop/play" aria-label="Leave the game" className="flex h-10 w-10 items-center justify-center rounded-lg text-muted hover:bg-white/[0.05] hover:text-foreground"><X size={18} /></Link>
      </header>

      {settings && (
        <div className="absolute right-2 top-14 z-30 w-64 rounded-xl border border-signal/25 bg-[#0b1415] p-4 shadow-2xl" role="dialog" aria-label="Settings">
          <div className="mb-2 flex items-center justify-between"><p className="eyebrow">Graphics quality</p><button type="button" aria-label="Close settings" onClick={() => setSettings(false)} className="text-muted hover:text-foreground"><X size={14} /></button></div>
          <div className="grid grid-cols-3 gap-1">
            {QUALITIES.map((q: Quality) => (
              <button key={q} type="button" aria-pressed={s.quality === q} onClick={() => st.set({ quality: q })} className={`rounded-lg border px-2 py-1.5 text-xs capitalize ${s.quality === q ? "border-signal bg-signal/20 text-foreground" : "border-signal/25 text-muted"}`}>{q}</button>
            ))}
          </div>
          <p className="mt-2 text-[0.7rem] leading-snug text-faint">Changes only how the scene is drawn. Missions play out exactly the same at every setting.</p>
          <p className="eyebrow mb-2 mt-4">Sound</p>
          <button type="button" aria-pressed={!muted} onClick={() => setMuted(!muted)} className={`w-full rounded-lg border px-2 py-1.5 text-xs ${!muted ? "border-signal bg-signal/20 text-foreground" : "border-signal/25 text-muted"}`}>{muted ? "Off" : "On"}</button>
          {canFull && <button type="button" onClick={toggleFull} className="btn-ghost btn-sm mt-3 w-full">{full ? <Minimize2 size={14} /> : <Maximize2 size={14} />} {full ? "Exit full screen (pauses the game)" : "Full screen"}</button>}
        </div>
      )}

      {s.stress && s.scene !== "launch" && (
        <div role="status" className="absolute left-1/2 top-14 z-10 flex -translate-x-1/2 items-center gap-3 rounded-xl border border-signal/40 bg-[#0b1415] px-4 py-2 text-sm shadow-xl">
          <span><b>{s.stress.wins} of {s.stress.runs}</b> maps cleared · average score {s.stress.avgScore} · {Object.entries(s.stress.causes).map(([k, v]) => `${k} ${v}`).join(", ")}{c.target ? (s.stress.wins >= c.target ? ` · target of ${c.target} met` : ` · target is ${c.target}, not yet`) : ""}</span>
          <button type="button" aria-label="Dismiss" onClick={() => st.set({ stress: null })} className="text-muted hover:text-foreground"><X size={14} /></button>
        </div>
      )}

      <main className="relative min-h-0 flex-1">
        <SceneBoundary scene={s.scene} onBack={() => st.go("lab")}>
        {intro && <IntroScreen onDone={endIntro} />}
        <FullscreenGate paused={!decided || intro} />
        {inMenu && !intro && <MenuScene onSettings={() => setSettings(true)} />}
        {s.scene === "mission" && <MissionScene />}
        {s.scene === "workshop" && (
          <div className="flex h-full min-h-0 flex-col">
            <div className="flex shrink-0 items-center gap-1 border-b border-white/10 px-3 py-1.5 text-xs" role="tablist" aria-label="Build mode">
              <button type="button" role="tab" aria-selected={!s.graph} onClick={() => { if (s.graph) st.setBlueprint(s.blueprint); }} className={`rounded-md px-2.5 py-1 ${!s.graph ? "bg-signal/20 text-signal" : "text-muted hover:text-foreground"}`}>Quick build</button>
              <button type="button" role="tab" aria-selected={!!s.graph} onClick={() => { if (!s.graph) st.setGraph(blueprintToGraph(s.blueprint)); }} className={`rounded-md px-2.5 py-1 ${s.graph ? "bg-signal/20 text-signal" : "text-muted hover:text-foreground"}`}>Modular build</button>
              <span className="ml-2 hidden text-muted sm:inline">{s.graph ? "Place every part yourself." : "Pick a part for each slot."}</span>
            </div>
            <div className="min-h-0 flex-1">
              {s.graph ? <AssemblyScene /> : <Workbench layout="split" bp={s.blueprint} budget={c.budget} quality={s.quality} onChange={(b) => st.setBlueprint(b)} />}
            </div>
          </div>
        )}
        {s.scene === "lab" && <LabScene onLaunch={() => launch()} />}
        {s.scene === "library" && <LibraryScene />}
        {s.scene === "launch" && <LaunchScene />}
        {s.scene === "arena" && <ArenaScene />}
        {s.scene === "trials" && <TrialsScene />}
        {s.scene === "editor" && <EditorScene />}
        {s.scene === "debrief" && <DebriefScene busy={busy} onRun={(seed) => launch(seed)} />}
        </SceneBoundary>
      </main>

      {!inMenu && stepper("grid shrink-0 grid-cols-5 border-t border-signal/15 bg-black/50 pb-[env(safe-area-inset-bottom)] md:hidden", (a, off) => `flex min-h-14 flex-col items-center justify-center gap-0.5 text-[0.65rem] ${a ? "text-signal" : "text-muted"} ${off ? "opacity-30" : ""}`)}
    </div>
  );
}
