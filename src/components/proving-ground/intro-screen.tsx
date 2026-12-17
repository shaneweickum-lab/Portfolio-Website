"use client";

import { useEffect, useRef } from "react";
import { motion, useReducedMotion } from "framer-motion";

export interface IntroText { eyebrow: string; title: [string, string]; tagline: string; label: string }
const PROVING_GROUND: IntroText = { eyebrow: "DreamWell School of Technology presents", title: ["The Proving", "Ground"], tagline: "Build the machine. Engineer its intelligence. Prove its adaptability.", label: "The Proving Ground title screen" };

/** The title card: shown once per browser session over a live backdrop. Any key, click or tap continues. */
export function IntroScreen({ onDone, text = PROVING_GROUND }: { onDone: () => void; text?: IntroText }) {
  const reduce = useReducedMotion();
  const done = useRef(onDone);
  useEffect(() => { done.current = onDone; });
  useEffect(() => {
    // Ignore input for a moment so a click that opened the page doesn't skip straight past the title.
    const armedAt = performance.now() + 500;
    const go = (e: Event) => {
      if (performance.now() < armedAt) return;
      if (e instanceof KeyboardEvent && ["Shift", "Control", "Alt", "Meta", "Tab"].includes(e.key)) return;
      done.current();
    };
    window.addEventListener("keydown", go);
    window.addEventListener("pointerdown", go);
    return () => { window.removeEventListener("keydown", go); window.removeEventListener("pointerdown", go); };
  }, []);
  const d = (s: number) => (reduce ? 0 : s);
  const fade = (delay: number, y = 12) => ({ initial: { opacity: 0, y: reduce ? 0 : y }, animate: { opacity: 1, y: 0 }, transition: { delay: d(delay), duration: d(1.1), ease: [0.2, 0.7, 0.2, 1] as const } });

  return (
    <div className="absolute inset-0 z-20 flex cursor-pointer select-none flex-col items-center justify-center px-6 text-center" role="dialog" aria-label={text.label}>
      {/* Cinematic bars and a vignette. */}
      <motion.div className="pointer-events-none absolute inset-x-0 top-0 h-[9vh] bg-black" initial={{ y: reduce ? 0 : "-100%" }} animate={{ y: 0 }} transition={{ duration: d(1.2) }} />
      <motion.div className="pointer-events-none absolute inset-x-0 bottom-0 h-[9vh] bg-black" initial={{ y: reduce ? 0 : "100%" }} animate={{ y: 0 }} transition={{ duration: d(1.2) }} />
      <div className="pointer-events-none absolute inset-0" style={{ background: "radial-gradient(ellipse at center, rgba(0,0,0,0) 35%, rgba(0,0,0,0.75) 100%)" }} />
      <div className="pointer-events-none absolute inset-x-0 top-1/2 h-[46vh] -translate-y-1/2" style={{ background: "linear-gradient(to bottom, transparent, rgba(2,6,8,0.55) 30%, rgba(2,6,8,0.55) 70%, transparent)" }} />

      <div className="relative">
        <motion.p {...fade(0.4)} className="text-[0.65rem] uppercase tracking-[0.45em] text-signal sm:text-xs">{text.eyebrow}</motion.p>
        <motion.h1
          initial={{ opacity: 0, letterSpacing: reduce ? "0.06em" : "0.6em", filter: reduce ? "none" : "blur(8px)" }}
          animate={{ opacity: 1, letterSpacing: "0.06em", filter: "blur(0px)" }}
          transition={{ delay: d(1.2), duration: d(2), ease: [0.16, 1, 0.3, 1] }}
          className="mt-5 font-display text-5xl uppercase leading-none text-foreground drop-shadow-[0_0_30px_rgba(94,184,178,0.35)] sm:text-7xl lg:text-8xl">
          {text.title[0]}<br className="sm:hidden" /> {text.title[1]}
        </motion.h1>
        <motion.div initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: d(2.4), duration: d(1.2) }} className="mx-auto mt-6 h-px w-48 origin-center bg-gradient-to-r from-transparent via-signal to-transparent sm:w-80" />
        <motion.p {...fade(2.8)} className="mx-auto mt-5 max-w-lg text-sm text-muted drop-shadow-[0_1px_6px_rgba(0,0,0,0.95)] sm:text-base">{text.tagline}</motion.p>
      </div>

      <motion.p
        initial={{ opacity: 0 }}
        animate={reduce ? { opacity: 1 } : { opacity: [0, 1, 0.35, 1] }}
        transition={reduce ? { duration: 0 } : { delay: 3.6, duration: 2.4, repeat: Infinity, repeatType: "reverse" }}
        className="absolute bottom-[14vh] rounded-full bg-black/45 px-4 py-1.5 text-xs uppercase tracking-[0.35em] text-foreground/90 backdrop-blur-sm">
        <span className="hidden sm:inline">Press any key to begin</span><span className="sm:hidden">Tap to begin</span>
      </motion.p>
    </div>
  );
}
