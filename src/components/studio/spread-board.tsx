"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { DECK_BY_KEY } from "@/data/tarot-deck";
import { CARD_H, type Spread } from "@/data/spreads";
import type { DrawnCard } from "@/lib/studio";
import { CardFace, FlipCard } from "./card-visual";
import { CardBack } from "./card-visual";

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
  const [viewing, setViewing] = useState<number | null>(null);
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
                    onOpen={flipped[i] ? () => setViewing(i) : undefined}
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
      {viewing !== null && cards[viewing] ? (
        <CardLightbox spread={spread} cards={cards} flipped={flipped} index={viewing} onChange={setViewing} onClose={() => setViewing(null)} />
      ) : null}
    </div>
  );
}

/** A turned-over card, enlarged. Arrows (or the arrow keys) step through the other turned cards, so one lying under another can be seen. */
function CardLightbox({ spread, cards, flipped, index, onChange, onClose }: {
  spread: Spread; cards: DrawnCard[]; flipped: boolean[]; index: number; onChange: (i: number) => void; onClose: () => void;
}) {
  const open = cards.map((_, i) => i).filter((i) => flipped[i]);
  const at = open.indexOf(index);
  const step = useCallback((d: number) => { if (open.length > 1) onChange(open[(at + d + open.length) % open.length]); }, [open, at, onChange]);
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    closeRef.current?.focus();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight") step(1);
      else if (e.key === "ArrowLeft") step(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, step]);

  const card = cards[index], pos = spread.positions[index], info = DECK_BY_KEY[card.key];
  const arrow = "absolute top-1/2 z-10 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full border border-signal/40 bg-surface/80 text-bright backdrop-blur hover:border-signal";
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={`${info?.name ?? "Card"}, ${pos.label}`} className="fixed inset-0 z-[200] flex flex-col items-center justify-center bg-black/85 p-4 backdrop-blur-sm" onClick={onClose}>
      <button ref={closeRef} type="button" aria-label="Close" onClick={onClose} className="absolute right-3 top-[max(0.75rem,env(safe-area-inset-top))] grid h-11 w-11 place-items-center rounded-full border border-signal/40 bg-surface/80 text-bright"><X size={18} aria-hidden /></button>
      {open.length > 1 ? (
        <>
          <button type="button" aria-label="Previous card" className={`${arrow} left-2`} onClick={(e) => { e.stopPropagation(); step(-1); }}><ChevronLeft size={20} aria-hidden /></button>
          <button type="button" aria-label="Next card" className={`${arrow} right-2`} onClick={(e) => { e.stopPropagation(); step(1); }}><ChevronRight size={20} aria-hidden /></button>
        </>
      ) : null}
      <div className="flex max-h-full w-full max-w-sm flex-col items-center gap-4 overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="aspect-[2/3] w-[min(62vw,20rem)] shrink-0 text-[1.1rem] sm:text-[1.4rem]" style={{ maxHeight: "62vh" }}>
          <div className={`h-full w-full ${card.reversed ? "rotate-180" : ""}`}><CardFace cardKey={card.key} sizes="(min-width: 640px) 320px, 62vw" /></div>
        </div>
        <div className="text-center">
          <p className="text-xs uppercase tracking-[0.2em] text-signal">{index + 1}. {pos.label}</p>
          <p className="mt-1 font-display text-2xl text-foreground">{info?.name ?? "Card"}{card.reversed ? <span className="text-base text-muted"> · reversed</span> : null}</p>
          {pos.hint ? <p className="mt-1 text-sm text-muted">{pos.hint}</p> : null}
        </div>
      </div>
    </div>,
    document.body
  );
}
