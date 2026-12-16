"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { sparkleBurst } from "@/lib/magic-events";

/**
 * The entrance: on a visitor's first arrival at "/" each session, a sigil draws itself in the night sky,
 * the Elder Futhark wakes around it, the name appears, and "Enter" opens a portal from the sigil's heart
 * onto the home page already rendered underneath (so the content is real, crawlable HTML).
 *
 * Skipped for reduced motion, without JavaScript, on return visits in the same session, and when
 * arriving at "/" by in-site navigation. Esc or "Skip" dismisses it; Enter/Space, any click or tap,
 * or a swipe up enters.
 */

export const THRESHOLD_KEY = "sw-entered";
const AI_KEY = "sw-entered-ai";
export type ThresholdWing = "spiritual" | "workshop" | "knowledge";
const WINGS = {
  knowledge: { path: "/", key: THRESHOLD_KEY, glyphs: Array.from("ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ"), font: "font-runic", eyebrow: "Welcome", tag: "School of Knowledge", label: "Welcome to DreamWell School of Knowledge", glow: ["#f6e7bd", "#c5a363"] },
  spiritual: { path: "/", key: THRESHOLD_KEY, glyphs: Array.from("ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ"), font: "font-runic", eyebrow: "Welcome, seeker", tag: "School of Magick", label: "Welcome to DreamWell School of Magick", glow: ["#f6e7bd", "#c5a363"] },
  workshop: { path: "/workshop", key: AI_KEY, glyphs: Array.from("01⌬◇{}</>01⌬◇∴λ01⌘◇{}∑"), font: "font-mono", eyebrow: "Welcome, builder", tag: "School of Technology", label: "Welcome to DreamWell School of Technology", glow: ["#b9f0e8", "#5eb8b2"] },
} as const;
const NAME = "DreamWell";

// Deterministic star field (same on server and client).
const STARS = (() => {
  let seed = 20261212;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296);
  return Array.from({ length: 90 }, () => ({
    x: rnd() * 100, y: rnd() * 100, s: rnd() < 0.12 ? 2.2 : rnd() < 0.5 ? 1.4 : 1, d: rnd() * 1.6, t: 2.5 + rnd() * 4,
  }));
})();

/** Runs before paint (from the page's inline script) and again on mount. */
export const THRESHOLD_GATE_SCRIPT = `try{var n=performance.getEntriesByType("navigation")[0],w=location.pathname==="/workshop";if(sessionStorage.getItem(w?"${AI_KEY}":"${THRESHOLD_KEY}")||matchMedia("(prefers-reduced-motion: reduce)").matches||(n&&n.type==="back_forward"))document.documentElement.classList.add("th-skip")}catch(e){}`;

function shouldShow(wing: ThresholdWing): boolean {
  if (typeof window === "undefined") return true; // the server render is gated by pathname + the inline script
  if (document.documentElement.classList.contains("th-skip")) return true; // hidden by CSS; removed after mount
  // Only when this document was loaded at "/" (not when navigating here inside the site).
  const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
  try {
    return !!nav && new URL(nav.name).pathname === WINGS[wing].path && !sessionStorage.getItem(WINGS[wing].key);
  } catch {
    return false;
  }
}

/** A tiny haptic tick on phones that support it (only ever called from a touch). */
function buzz() {
  try { navigator.vibrate?.(12); } catch {}
}

type Phase = "intro" | "ready" | "leaving" | "skipping";

/** Mounted once in the root layout (outside the page's transformed wrapper, above the header). */
export function Threshold({ wing = "spiritual" }: { wing?: ThresholdWing }) {
  const W = WINGS[wing];
  const pathname = usePathname();
  const [show, setShow] = useState(() => shouldShow(wing));
  const [phase, setPhase] = useState<Phase>("intro");
  const root = useRef<HTMLDivElement>(null);
  const sigil = useRef<SVGSVGElement>(null);
  const enterBtn = useRef<HTMLButtonElement>(null);
  const started = useRef(0);
  const touchY = useRef<number | null>(null);

  const finish = useCallback(() => {
    try { sessionStorage.setItem(W.key, "1"); } catch {}
    document.documentElement.classList.add("th-skip");
    setShow(false);
  }, [W.key]);

  const enter = useCallback(() => {
    setPhase((p) => {
      if (p === "leaving" || p === "skipping") return p;
      const r = sigil.current?.getBoundingClientRect();
      const el = root.current;
      if (r && el) {
        const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        el.style.setProperty("--cx", `${cx}px`);
        el.style.setProperty("--cy", `${cy}px`);
        window.setTimeout(() => sparkleBurst(cx, cy, 70), 380);
      }
      window.setTimeout(finish, 1500);
      return "leaving";
    });
  }, [finish]);

  const skip = useCallback(() => {
    setPhase((p) => {
      if (p === "leaving" || p === "skipping") return p;
      window.setTimeout(finish, 450);
      return "skipping";
    });
  }, [finish]);

  const active = show && pathname === W.path;

  useEffect(() => {
    if (!active) return;
    if (document.documentElement.classList.contains("th-skip")) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- gate decided before paint; drop the hidden overlay
      setShow(false);
      return;
    }
    started.current = Date.now();
    const ready = window.setTimeout(() => { setPhase((p) => (p === "intro" ? "ready" : p)); enterBtn.current?.focus({ preventScroll: true }); }, 3300);
    const auto = window.setTimeout(enter, 11000);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.preventDefault(); skip(); }
      else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); enter(); }
      else if (e.key === "Tab") { e.preventDefault(); enterBtn.current?.focus(); }
    };
    window.addEventListener("keydown", onKey);
    return () => { window.clearTimeout(ready); window.clearTimeout(auto); window.removeEventListener("keydown", onKey); };
  }, [active, enter, skip]);

  if (!active) return null;

  return (
    <div
      ref={root}
      className="threshold"
      data-phase={phase}
      data-wing={wing}
      role="dialog"
      aria-modal="true"
      aria-label={W.label}
      onClick={() => { if (Date.now() - started.current > 900) enter(); }}
      onTouchStart={(e) => { touchY.current = e.touches[0]?.clientY ?? null; }}
      onTouchEnd={(e) => {
        const from = touchY.current;
        touchY.current = null;
        const to = e.changedTouches[0]?.clientY;
        // A swipe up opens the way (a plain tap is handled by onClick).
        if (from != null && to != null && from - to > 48 && Date.now() - started.current > 900) { buzz(); enter(); }
      }}
    >
      <div className="th-sky" aria-hidden>
        {STARS.map((s, i) => (
          <span key={i} style={{ left: `${s.x}%`, top: `${s.y}%`, width: s.s, height: s.s, animationDelay: `${s.d}s`, animationDuration: `${s.t}s` }} />
        ))}
      </div>
      <div className="th-aurora" aria-hidden />

      <div className="th-stage">
        <svg ref={sigil} className="th-sigil" viewBox="-200 -200 400 400" aria-hidden>
          <defs>
            <radialGradient id="th-moon-glow">
              <stop offset="0" stopColor={W.glow[0]} stopOpacity="0.55" />
              <stop offset="1" stopColor={W.glow[1]} stopOpacity="0" />
            </radialGradient>
            <mask id="th-crescent">
              <circle r="26" fill="#fff" />
              <circle r="23" cx="11" cy="-6" fill="#000" />
            </mask>
          </defs>
          <circle className="th-halo" r="120" fill="url(#th-moon-glow)" />

          <g className="th-spin">
            <circle className="th-draw" pathLength={1} r="188" style={{ ["--d" as string]: "0.15s", ["--t" as string]: "1.7s" }} />
            <circle className="th-ticks" r="178" pathLength={360} />
            <circle className="th-draw" pathLength={1} r="146" style={{ ["--d" as string]: "0.45s", ["--t" as string]: "1.5s" }} />
          </g>

          <g className="th-spin-rev">
            {W.glyphs.map((r, i) => {
              const a = (i * 360) / W.glyphs.length;
              return (
                <text key={i} className={`th-rune ${W.font}`} transform={`rotate(${a}) translate(0 -162)`} textAnchor="middle" dominantBaseline="central"
                  style={{ ["--i" as string]: i }}>{r}</text>
              );
            })}
          </g>

          <g className="th-spin-slow">
            <path className="th-draw" pathLength={1} d="M0,-130 L112.6,65 L-112.6,65 Z" style={{ ["--d" as string]: "0.8s", ["--t" as string]: "1.3s" }} />
            <path className="th-draw" pathLength={1} d="M0,130 L-112.6,-65 L112.6,-65 Z" style={{ ["--d" as string]: "1.0s", ["--t" as string]: "1.3s" }} />
            {Array.from({ length: 6 }, (_, i) => {
              const a = (i * Math.PI) / 3;
              return <circle key={i} className="th-draw th-petal" pathLength={1} r="44" cx={Math.round(Math.cos(a) * 44 * 100) / 100} cy={Math.round(Math.sin(a) * 44 * 100) / 100}
                style={{ ["--d" as string]: `${1.2 + i * 0.09}s`, ["--t" as string]: "1.1s" }} />;
            })}
            <circle className="th-draw" pathLength={1} r="88" style={{ ["--d" as string]: "1.15s", ["--t" as string]: "1.2s" }} />
          </g>

          <g className="th-moon">
            {wing === "workshop" ? <rect x="-18" y="-18" width="36" height="36" rx="6" fill="none" stroke="currentColor" strokeWidth="3" /> : <circle r="26" fill="#f1dda6" mask="url(#th-crescent)" />}
          </g>
        </svg>

        <div className="th-copy">
          <p className="th-eyebrow">✦ &nbsp;{W.eyebrow}&nbsp; ✦</p>
          <h2 className="th-name" aria-label={NAME}>
            {Array.from(NAME).map((ch, i) => (
              <span key={i} aria-hidden style={{ ["--i" as string]: i }}>{ch === " " ? " " : ch}</span>
            ))}
          </h2>
          <p className="th-tag">{W.tag}</p>
          <button ref={enterBtn} type="button" className="th-enter" onClick={(e) => { e.stopPropagation(); enter(); }}>
            <span>Enter</span>
          </button>
          <p className="th-hint" aria-hidden>Tap anywhere or swipe up</p>
        </div>
      </div>

      <button type="button" className="th-skip-btn" onClick={(e) => { e.stopPropagation(); skip(); }}>Skip intro</button>
      <div className="th-flare" aria-hidden />
    </div>
  );
}
