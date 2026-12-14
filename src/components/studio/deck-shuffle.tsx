"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { CardBack } from "./card-visual";

const N = 18;
const CARD = "h-[10.5rem] w-[7rem] sm:h-[12rem] sm:w-[8rem]";

/**
 * The deck on the table. "Shuffle" splits it into two halves that riffle back together (three times over);
 * "Cut" lifts the top half aside and puts it underneath. onCut fires as the cut begins and onCutDone when it lands.
 */
export function DeckShuffle({ disabled, onCut, onCutDone }: { disabled?: boolean; onCut: () => void; onCutDone: () => void }) {
  const reduce = useReducedMotion();
  const [phase, setPhase] = useState<"idle" | "shuffling" | "shuffled" | "cutting">("idle");
  const [run, setRun] = useState(0);
  const [times, setTimes] = useState(0);

  function shuffle() {
    setPhase("shuffling");
    setRun((r) => r + 1);
    setTimes((t) => t + 1);
    setTimeout(() => setPhase("shuffled"), reduce ? 50 : 3300);
  }
  function cut() {
    setPhase("cutting");
    setRun((r) => r + 1);
    onCut();
    setTimeout(onCutDone, reduce ? 50 : 1500);
  }

  const busy = phase === "shuffling" || phase === "cutting" || disabled;

  return (
    <div className="flex flex-col items-center gap-8">
      <div className={`relative ${CARD}`} aria-hidden>
        <div className="absolute inset-0 -z-10 scale-125 rounded-full bg-signal/10 blur-3xl" />
        {Array.from({ length: N }, (_, i) => {
          const side = i % 2 === 0 ? -1 : 1;
          const top = i >= N / 2;
          const animate =
            reduce || (phase !== "shuffling" && phase !== "cutting")
              ? { x: 0, y: -i * 1.2, rotate: (i % 3) - 1 }
              : phase === "shuffling"
                ? { x: [0, side * 78, side * 78, 0], y: [-i * 1.2, -i * 1.2 - 22, -i * 1.2 - 8, -i * 1.2], rotate: [0, side * 9, side * 5, 0] }
                : { x: top ? [0, 110, 110, 0] : [0, 0, 0, 0], y: top ? [-i * 1.2, -i * 1.2 - 40, -i * 1.2 + 4, -i * 1.2] : [-i * 1.2, -i * 1.2, -i * 1.2, -i * 1.2], rotate: top ? [0, 6, 4, 0] : 0 };
          return (
            <motion.div
              key={`${i}-${run}`}
              className="absolute inset-0"
              style={{ zIndex: i }}
              animate={animate}
              transition={
                phase === "shuffling"
                  ? { duration: 1.05, delay: i * 0.018, times: [0, 0.38, 0.62, 1], repeat: 2, repeatDelay: 0.05, ease: "easeInOut" }
                  : phase === "cutting"
                    ? { duration: 1.3, delay: top ? (i - N / 2) * 0.015 : 0, times: [0, 0.4, 0.7, 1], ease: "easeInOut" }
                    : { duration: 0.2 }
              }
            >
              <CardBack />
            </motion.div>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3">
        <button type="button" className={phase === "shuffled" ? "btn-ghost" : "btn-gold"} disabled={busy} onClick={shuffle}>
          {times === 0 ? "Shuffle the deck" : "Shuffle again"}
        </button>
        {phase === "shuffled" ? (
          <button type="button" className="btn-gold" disabled={busy} onClick={cut}>Cut the deck and draw</button>
        ) : null}
      </div>
      <p className="max-w-md text-center text-sm text-muted" role="status">
        {phase === "idle" && "Hold the seeker's question in mind. Shuffle for as long as you like."}
        {phase === "shuffling" && "Shuffling…"}
        {phase === "shuffled" && "When the deck feels ready, cut it. The cards are drawn as you cut."}
        {phase === "cutting" && "Cutting the deck…"}
      </p>
    </div>
  );
}
