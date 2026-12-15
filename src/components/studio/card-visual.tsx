"use client";

import Image from "next/image";
import { motion, useReducedMotion } from "framer-motion";
import art from "@/data/tarot-art.generated.json";
import { DECK_BY_KEY, SUIT_ELEMENT, type DeckSuit } from "@/data/tarot-deck";

const ART = art as { back: string | null; cards: Record<string, string> };
const SUIT_GLYPH: Record<DeckSuit, string> = { wands: "✦", cups: "◖", swords: "⚔", pentacles: "⬡" };
const ROMAN = ["0", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "XIII", "XIV", "XV", "XVI", "XVII", "XVIII", "XIX", "XX", "XXI"];
const RANK_LABEL: Record<number, string> = { 1: "Ace", 11: "Page", 12: "Knight", 13: "Queen", 14: "King" };

const FRAME = "relative h-full w-full overflow-hidden rounded-[6%/4%] border border-signal/50 bg-surface shadow-[0_6px_22px_rgb(0_0_0/0.45)]";

export function CardBack() {
  return (
    <div className={FRAME}>
      {ART.back ? (
        <Image src={ART.back} alt="" fill sizes="(min-width: 768px) 160px, 100px" className="object-cover" draggable={false} />
      ) : (
        <svg viewBox="0 0 120 180" className="h-full w-full" aria-hidden>
          <rect width="120" height="180" fill="var(--surface)" />
          <rect x="6" y="6" width="108" height="168" rx="5" fill="none" stroke="var(--accent-signal)" strokeOpacity="0.4" strokeDasharray="1 3" />
          <g transform="translate(60 90)" fill="none" stroke="var(--accent-signal)" strokeWidth="0.8">
            <circle r="30" strokeOpacity="0.6" /><circle r="22" strokeOpacity="0.4" />
            <polygon points="0,-22 19,11 -19,11" strokeOpacity="0.6" /><polygon points="0,22 19,-11 -19,-11" strokeOpacity="0.6" />
          </g>
        </svg>
      )}
    </div>
  );
}

/** The face of a card: the real artwork when it exists, otherwise a drawn card carrying its name. */
export function CardFace({ cardKey, sizes = "(min-width: 768px) 160px, 100px" }: { cardKey: string; sizes?: string }) {
  const card = DECK_BY_KEY[cardKey];
  const src = ART.cards[cardKey];
  if (src) {
    return (
      <div className={FRAME}>
        <Image src={src} alt={card?.name ?? "Tarot card"} fill sizes={sizes} className="object-cover" draggable={false} />
      </div>
    );
  }
  const major = card?.arcana === "major";
  return (
    <div className={`${FRAME} flex flex-col items-center justify-between border-bright/60 bg-surface-muted px-[8%] py-[10%] text-center`}>
      <span className="font-display text-[0.7em] tracking-[0.2em] text-bright">
        {major ? ROMAN[card.number] : RANK_LABEL[card?.number ?? 0] ?? card?.number}
      </span>
      <span className="text-[2.2em] leading-none text-signal" aria-hidden>{major ? "✧" : SUIT_GLYPH[card.arcana as DeckSuit]}</span>
      <span className="font-display text-[0.62em] font-semibold uppercase leading-tight tracking-[0.12em] text-bright">{card?.name}</span>
      {!major ? <span className="text-[0.5em] uppercase tracking-[0.2em] text-faint">{SUIT_ELEMENT[card.arcana as DeckSuit]}</span> : null}
    </div>
  );
}

/**
 * A card that can be turned over. Face down it shows the back; turning it spins it on its vertical axis.
 * A reversed card shows its face upside down, as it fell. `sizeClass` should set the width; the height follows.
 */
export function FlipCard({
  cardKey, reversed, flipped, onFlip, onOpen, label, glow,
}: {
  cardKey: string; reversed: boolean; flipped: boolean; onFlip?: () => void; onOpen?: () => void; label: string; glow?: boolean;
}) {
  const reduce = useReducedMotion();
  return (
    <button
      type="button"
      onClick={flipped ? onOpen : onFlip}
      disabled={flipped ? !onOpen : !onFlip}
      aria-label={flipped ? (onOpen ? `Enlarge the card in the ${label} position` : label) : `Turn over the card in the ${label} position`}
      className="group relative block h-full w-full rounded-[6%/4%] outline-offset-4 [perspective:900px] disabled:cursor-default"
    >
      <motion.div
        className="relative h-full w-full [transform-style:preserve-3d]"
        initial={false}
        animate={{ rotateY: flipped ? 180 : 0, y: flipped && !reduce ? [0, -14, 0] : 0 }}
        transition={reduce ? { duration: 0.01 } : { rotateY: { duration: 0.8, ease: [0.3, 0.7, 0.2, 1] }, y: { duration: 0.8, times: [0, 0.4, 1] } }}
      >
        <div className="absolute inset-0 [backface-visibility:hidden]"><CardBack /></div>
        <div className="absolute inset-0 [backface-visibility:hidden] [transform:rotateY(180deg)]">
          <div className={`h-full w-full ${reversed ? "rotate-180" : ""}`}><CardFace cardKey={cardKey} /></div>
        </div>
      </motion.div>
      {glow && flipped ? <span className="pointer-events-none absolute -inset-2 -z-10 rounded-xl bg-signal/25 blur-xl" aria-hidden /> : null}
      {!flipped && onFlip ? <span className="pointer-events-none absolute inset-0 rounded-[6%/4%] ring-0 ring-signal/70 transition group-hover:ring-2 group-focus-visible:ring-2" aria-hidden /> : null}
    </button>
  );
}
