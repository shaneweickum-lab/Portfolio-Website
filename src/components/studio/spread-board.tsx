"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { CARD_H, type Spread } from "@/data/spreads";
import type { DrawnCard } from "@/lib/studio";
import { CardBack, FlipCard } from "./card-visual";

/** Where each card starts its flight: the offset from its slot to the deck, measured once the board is on screen. */
type Offset = { dx: number; dy: number; rot: number };

export function SpreadBoard({
  spread, cards, dealing, flipped, onFlip, compact, deckGone,
}: {
  spread: Spread; cards: DrawnCard[]; dealing: boolean; flipped: boolean[]; onFlip?: (i: number) => void; compact?: boolean; deckGone?: boolean;
}) {
  const reduce = useReducedMotion();
  const boardRef = useRef<HTMLDivElement>(null);
  const deckRef = useRef<HTMLDivElement>(null);
  const slotRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [offsets, setOffsets] = useState<Offset[] | null>(dealing ? null : []);

  useLayoutEffect(() => {
    if (!dealing) return;
    const deck = deckRef.current?.getBoundingClientRect();
    if (!deck) return;
    setOffsets(
      spread.positions.map((_, i) => {
        const r = slotRefs.current[i]?.getBoundingClientRect();
        return { dx: r ? deck.left + deck.width / 2 - (r.left + r.width / 2) : 0, dy: r ? deck.top + deck.height / 2 - (r.top + r.height / 2) : 0, rot: (i % 2 ? 1 : -1) * (6 + (i % 3) * 3) };
      })
    );
  }, [dealing, spread]);

  const sy = (v: number) => `calc(var(--u) * ${v})`;
  return (
    <div className="flex flex-col items-center">
      {dealing ? (
        <div ref={deckRef} className={`relative w-12 transition-all duration-700 ${deckGone ? "mb-0 h-0 opacity-0" : "mb-5 h-[4.5rem]"}`} aria-hidden>
          {[0, 1, 2, 3].map((i) => <div key={i} className="absolute inset-0" style={{ transform: `translateY(${-i * 1.5}px)` }}><CardBack /></div>)}
        </div>
      ) : null}
      <div className="w-full [container-type:inline-size]" style={{ maxWidth: `${compact ? Math.min(spread.maxRem, 18) : spread.maxRem}rem` }}>
        <div ref={boardRef} className="relative w-full" style={{ ["--u" as string]: `calc(100cqw / ${spread.width})`, aspectRatio: `${spread.width} / ${spread.height}` }}>
          {spread.positions.map((p, i) => (
            <div
              key={i}
              ref={(el) => { slotRefs.current[i] = el; }}
              className="absolute"
              style={{ left: sy(p.x), top: sy(p.y), width: sy(1), height: sy(CARD_H), zIndex: p.crossed ? 20 : 1, fontSize: sy(0.17) }}
            >
              <div className={`absolute inset-0 rounded-[6%/4%] border border-dashed border-signal/25 ${p.crossed ? "rotate-90" : ""}`} aria-hidden />
              {offsets && cards[i] ? (
                <motion.div
                  className={`absolute inset-0 ${p.crossed ? "rotate-90" : ""}`}
                  initial={dealing && !reduce ? { x: offsets[i]?.dx ?? 0, y: offsets[i]?.dy ?? 0, rotate: offsets[i]?.rot ?? 0, scale: 0.45, opacity: 0 } : false}
                  animate={{ x: 0, y: 0, rotate: 0, scale: 1, opacity: 1 }}
                  transition={reduce ? { duration: 0.01 } : { type: "spring", stiffness: 70, damping: 15, delay: 0.25 + i * 0.42, opacity: { duration: 0.2, delay: 0.25 + i * 0.42 } }}
                >
                  <FlipCard
                    cardKey={cards[i].key}
                    reversed={cards[i].reversed}
                    flipped={flipped[i]}
                    onFlip={onFlip && !flipped[i] ? () => onFlip(i) : undefined}
                    label={p.label}
                    glow
                  />
                </motion.div>
              ) : null}
              <span className="pointer-events-none absolute -left-1 -top-1 z-30 grid h-5 w-5 place-items-center rounded-full border border-signal/60 bg-surface text-[10px] font-semibold text-bright" style={{ fontSize: "10px" }} aria-hidden>
                {i + 1}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
