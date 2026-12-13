"use client";

import Image from "next/image";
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
  backImage,
  frontImage,
  below,
}: {
  label: string;
  front: ReactNode;
  back: ReactNode;
  hint?: string;
  /** Artwork for the face-down side (the card back). Falls back to the drawn sigil. */
  backImage?: string | null;
  /** Artwork for the revealed card. When present it fills the card and `back` becomes a caption. */
  frontImage?: string | null;
  /** Shown under the card once it is turned (used for the reading when artwork fills the card). */
  below?: ReactNode;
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
        className="group relative block aspect-[2/3] w-full cursor-pointer rounded-[3px] outline-none focus-visible:ring-1 focus-visible:ring-signal"
      >
        <motion.div
          className="relative h-full w-full"
          style={{ transformStyle: "preserve-3d" }}
          animate={{ rotateY: flipped ? 180 : 0 }}
          transition={reduce ? { duration: 0 } : { duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        >
          {/* Face-down */}
          <div
            className="absolute inset-0 flex flex-col items-center justify-center overflow-hidden rounded-[3px] border border-signal/40 shadow-[0_30px_60px_-30px_rgb(0_0_0/0.9)]"
            style={{
              backfaceVisibility: "hidden",
              background:
                "radial-gradient(circle at 50% 40%, rgb(var(--signal-rgb)/0.14), transparent 62%), linear-gradient(160deg, #181715, #0b0b0a)",
            }}
          >
            {backImage ? (
              <>
                <Image src={backImage} alt="" fill sizes="288px" className="object-cover" />
                <span className="absolute bottom-3 left-0 right-0 flex items-center justify-center gap-2 bg-black/55 py-1.5 text-xs uppercase tracking-[0.25em] text-ember backdrop-blur-sm">
                  <Sparkles size={13} className="animate-pulse" /> {hint}
                </span>
              </>
            ) : null}
            {backImage ? null : <div className="absolute inset-3 rounded-[2px] border border-signal/25" />}
            {backImage ? null : <div className="absolute inset-6 rounded-[1px] border border-signal/10" />}
            {backImage ? null : <svg viewBox="-50 -50 100 100" className="h-32 w-32 text-signal transition-transform duration-700 group-hover:rotate-[20deg] group-hover:scale-110" fill="none" stroke="currentColor" strokeWidth="0.8" aria-hidden>
              <circle r="42" opacity="0.5" />
              <circle r="30" />
              <polygon points="0,-30 26,15 -26,15" opacity="0.8" />
              <polygon points="0,30 26,-15 -26,-15" opacity="0.8" />
              <circle r="8" fill="currentColor" fillOpacity="0.25" />
            </svg>}
            {backImage ? null : <span className="mt-6 flex items-center gap-2 text-xs uppercase tracking-[0.25em] text-ember">
              <Sparkles size={13} className="animate-pulse" /> {hint}
            </span>}
          </div>

          {/* Face-up */}
          <div
            className="absolute inset-0 flex flex-col items-center justify-center overflow-hidden rounded-[3px] border border-signal/50 p-6 text-center shadow-[0_30px_60px_-30px_rgb(0_0_0/0.9)]"
            style={{
              backfaceVisibility: "hidden",
              transform: "rotateY(180deg)",
              background: "radial-gradient(circle at 50% 0%, rgb(var(--bright-rgb)/0.08), transparent 60%), linear-gradient(170deg, #181715, #0b0b0a)",
            }}
          >
            {frontImage ? (
              <>
                <Image src={frontImage} alt="" fill sizes="288px" className="object-cover" />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/55 to-transparent px-4 pb-4 pt-12">{back}</div>
              </>
            ) : (
              <>
                <div className="absolute inset-2.5 rounded-[2px] border border-signal/20" />
                {back}
              </>
            )}
          </div>
        </motion.div>
      </button>
      {flipped && below ? <div className="mt-5 text-center">{below}</div> : null}
      <div className="sr-only" aria-live="polite">{flipped ? front : null}</div>
    </div>
  );
}
