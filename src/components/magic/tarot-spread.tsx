/**
 * A fanned spread of five tarot cards: backed cards either side of one turned card, The Star (real artwork when present).
 * Decorative only. Pure SVG + CSS, so it renders on the server and costs no JavaScript.
 * Hovering (or focusing the page section) opens the fan a little wider.
 */

import Image from "next/image";
import art from "@/data/tarot-art.generated.json";

/** Real card artwork fills the card when it exists; the drawn cards below are the fallback. */
function Art({ src }: { src: string }) {
  return (
    <div className="relative h-full w-full overflow-hidden rounded-[6%/4%] border border-signal/40">
      <Image src={src} alt="" fill sizes="(min-width: 768px) 200px, 120px" className="object-cover" />
    </div>
  );
}
const STAR_ART = (art.cards as Record<string, string>)["major-17"];

function CardBack() {
  return (
    <svg viewBox="0 0 120 200" className="h-full w-full" aria-hidden>
      <rect x="1" y="1" width="118" height="198" rx="9" fill="var(--surface)" stroke="var(--accent-signal)" strokeOpacity="0.7" />
      <rect x="7" y="7" width="106" height="186" rx="6" fill="none" stroke="var(--accent-signal)" strokeOpacity="0.35" strokeDasharray="1 3" />
      <g transform="translate(60 100)" fill="none" stroke="var(--accent-signal)" strokeWidth="0.8">
        <circle r="38" strokeOpacity="0.55" />
        <circle r="31" strokeOpacity="0.35" />
        <polygon points="0,-31 26.8,15.5 -26.8,15.5" strokeOpacity="0.6" />
        <polygon points="0,31 26.8,-15.5 -26.8,-15.5" strokeOpacity="0.6" />
        <circle r="7" fill="var(--accent-signal)" fillOpacity="0.25" />
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
          <line key={i} x1="0" y1="-42" x2="0" y2="-48" transform={`rotate(${i * 45})`} strokeOpacity="0.6" />
        ))}
      </g>
      <path d="M60 22 l3 6 -3 6 -3 -6z M60 166 l3 6 -3 6 -3 -6z" fill="var(--accent-signal)" fillOpacity="0.6" />
    </svg>
  );
}

function StarCard() {
  // Seven small stars around one great eight-pointed star, over still water.
  const small = [[-34, -40], [30, -46], [-40, -6], [38, -10], [-22, 22], [24, 18], [0, -62]];
  return (
    <svg viewBox="0 0 120 200" className="h-full w-full" aria-hidden>
      <defs>
        <radialGradient id="ts-glow" cx="50%" cy="38%" r="55%">
          <stop offset="0%" stopColor="var(--accent-bright)" stopOpacity="0.45" />
          <stop offset="100%" stopColor="var(--accent-bright)" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="ts-water" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="var(--accent-signal)" stopOpacity="0.28" />
          <stop offset="100%" stopColor="var(--accent-signal)" stopOpacity="0.05" />
        </linearGradient>
      </defs>
      <rect x="1" y="1" width="118" height="198" rx="9" fill="var(--surface-muted)" stroke="var(--accent-bright)" strokeOpacity="0.85" />
      <rect x="7" y="7" width="106" height="186" rx="6" fill="url(#ts-glow)" stroke="var(--accent-signal)" strokeOpacity="0.5" />
      <text x="60" y="24" textAnchor="middle" fontSize="11" fill="var(--accent-bright)" style={{ fontFamily: "var(--font-display)", letterSpacing: "0.2em" }}>XVII</text>
      <g transform="translate(60 78)" fill="var(--accent-bright)">
        <g className="tarot-star-pulse">
          <path d="M0 -26 L5 -5 L26 0 L5 5 L0 26 L-5 5 L-26 0 L-5 -5Z" />
          <path d="M0 -16 L3 -3 L16 0 L3 3 L0 16 L-3 3 L-16 0 L-3 -3Z" transform="rotate(45)" opacity="0.7" />
        </g>
        {small.map(([x, y], i) => (
          <path key={i} d="M0 -5 L1.2 -1.2 L5 0 L1.2 1.2 L0 5 L-1.2 1.2 L-5 0 L-1.2 -1.2Z" transform={`translate(${x} ${y})`}
            className="tarot-twinkle" style={{ animationDelay: `${i * 0.45}s` }} />
        ))}
      </g>
      <path d="M8 140 Q 34 132 60 140 T 112 140 V 186 a6 6 0 0 1 -6 6 H14 a6 6 0 0 1 -6 -6Z" fill="url(#ts-water)" />
      <g fill="none" stroke="var(--accent-signal)" strokeOpacity="0.5" strokeWidth="0.7">
        <path d="M16 152 q 10 -4 20 0 t 20 0" />
        <path d="M54 164 q 10 -4 20 0 t 20 0" />
        <path d="M24 176 q 10 -4 20 0 t 20 0" />
      </g>
      <text x="60" y="186" textAnchor="middle" fontSize="10" fill="var(--accent-bright)" style={{ fontFamily: "var(--font-display)", letterSpacing: "0.18em" }}>THE STAR</text>
    </svg>
  );
}

export function TarotSpread({ className = "" }: { className?: string }) {
  const cards = [-2, -1, 0, 1, 2];
  return (
    <div aria-hidden className={`tarot-spread pointer-events-auto select-none ${className}`}>
      <div className="tarot-halo" />
      <div className="tarot-fan">
        {cards.map((i) => (
          <div key={i} className={`tarot-card ${i === 0 ? "is-face" : ""}`} style={{ "--i": i } as React.CSSProperties}>
            {i === 0 ? (STAR_ART ? <Art src={STAR_ART} /> : <StarCard />) : art.back ? <Art src={art.back} /> : <CardBack />}
          </div>
        ))}
      </div>
    </div>
  );
}
