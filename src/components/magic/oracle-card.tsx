"use client";

import { useState, type ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Sparkles } from "lucide-react";
import { sparkleBurst } from "@/lib/magic-events";

/** A card that sits face-down until tapped, then turns over with a burst of sparkles. */
export function OracleCard({
  label,
  front,
  back,
  hint = "Tap to reveal",
}: {
  label: string;
  front: ReactNode;
  back: ReactNode;
  hint?: string;
}) {
  const [flipped, setFlipped] = useState(false);
  const reduce = useReducedMotion();

  function flip(e: React.MouseEvent<HTMLButtonElement>) {
    if (!flipped) {
      const r = e.currentTarget.getBoundingClientRect();
      sparkleBurst(r.left + r.width / 2, r.top + r.height / 2, 36);
    }
    setFlipped((f) => !f);
  }

  return (
    <div className="mx-auto w-full max-w-[18rem]" style={{ perspective: 1200 }}>
      <p className="eyebrow mb-3 justify-center">{label}</p>
      <button
        type="button"
        onClick={flip}
        aria-pressed={flipped}
        aria-label={flipped ? `${label}: tap to hide` : `${label}: ${hint}`}
        className="group relative block aspect-[2/3] w-full cursor-pointer rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-signal"
      >
        <motion.div
          className="relative h-full w-full"
          style={{ transformStyle: "preserve-3d" }}
          animate={{ rotateY: flipped ? 180 : 0 }}
          transition={reduce ? { duration: 0 } : { duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        >
          {/* Face-down */}
          <div
            className="absolute inset-0 flex flex-col items-center justify-center overflow-hidden rounded-2xl border border-signal/50 shadow-[0_20px_60px_-20px_rgb(var(--signal-rgb)/0.45)]"
            style={{
              backfaceVisibility: "hidden",
              background:
                "radial-gradient(circle at 50% 38%, rgb(var(--wonder-rgb)/0.55), transparent 62%), linear-gradient(160deg, #1f2c26, #0f1512)",
            }}
          >
            <div className="absolute inset-3 rounded-xl border border-signal/30" />
            <div className="absolute inset-6 rounded-lg border border-signal/15" />
            <svg viewBox="-50 -50 100 100" className="h-32 w-32 text-signal transition-transform duration-700 group-hover:rotate-[20deg] group-hover:scale-110" fill="none" stroke="currentColor" strokeWidth="0.8" aria-hidden>
              <circle r="42" opacity="0.5" />
              <circle r="30" />
              <polygon points="0,-30 26,15 -26,15" opacity="0.8" />
              <polygon points="0,30 26,-15 -26,-15" opacity="0.8" />
              <circle r="8" fill="currentColor" fillOpacity="0.25" />
            </svg>
            <span className="mt-6 flex items-center gap-2 text-xs uppercase tracking-[0.25em] text-ember">
              <Sparkles size={13} className="animate-pulse" /> {hint}
            </span>
          </div>

          {/* Face-up */}
          <div
            className="absolute inset-0 flex flex-col items-center justify-center overflow-hidden rounded-2xl border border-signal/60 p-6 text-center shadow-[0_20px_70px_-18px_rgb(var(--signal-rgb)/0.55)]"
            style={{
              backfaceVisibility: "hidden",
              transform: "rotateY(180deg)",
              background: "radial-gradient(circle at 50% 0%, rgb(var(--bright-rgb)/0.14), transparent 60%), linear-gradient(170deg, #1a2520, #0f1512)",
            }}
          >
            <div className="absolute inset-2.5 rounded-xl border border-signal/25" />
            {back}
          </div>
        </motion.div>
      </button>
      <div className="sr-only" aria-live="polite">{flipped ? front : null}</div>
    </div>
  );
}
