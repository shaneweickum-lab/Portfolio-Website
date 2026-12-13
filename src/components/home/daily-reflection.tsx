"use client";

import { useSyncExternalStore } from "react";
import { MAJOR_ARCANA, RUNES, dailyIndex } from "@/data/oracle";
import art from "@/data/tarot-art.generated.json";
import { OracleCard } from "@/components/magic/oracle-card";
import { Reveal } from "@/components/magic/reveal";

const noop = () => () => {};
// Primitive string => stable snapshot. Server snapshot is null, so nothing
// date-dependent renders until after hydration (avoids timezone mismatches).
const todayKey = () => `${dailyIndex(MAJOR_ARCANA.length)}-${dailyIndex(RUNES.length, 1)}`;

export function DailyReflection() {
  const key = useSyncExternalStore(noop, todayKey, () => null);
  const [ti, ri] = key ? key.split("-").map(Number) : [null, null];
  const card = ti === null ? null : MAJOR_ARCANA[ti];
  const rune = ri === null ? null : RUNES[ri];
  const cardArt = card ? (art.cards as Record<string, string>)[`major-${card.number}`] ?? null : null;

  return (
    <div className="grid gap-12 sm:grid-cols-2 sm:gap-8">
      <Reveal>
        <OracleCard
          label="Today's Tarot"
          hint="Tap to draw"
          backImage={art.back}
          frontImage={cardArt}
          below={cardArt && card ? <p className="mx-auto max-w-xs text-sm leading-relaxed text-muted">{card.meaning}</p> : null}
          front={card ? `${card.name}. ${card.meaning}` : ""}
          back={
            card && cardArt ? (
              <div className="text-center">
                <span className="font-display text-sm tracking-[0.3em] text-ember">{toRoman(card.number)}</span>
                <h3 className="font-display text-2xl font-semibold text-bright">{card.name}</h3>
                <p className="mt-1 text-[0.7rem] uppercase tracking-wider text-ember">{card.keywords.join(" · ")}</p>
              </div>
            ) : card && (
              <div className="relative flex h-full flex-col items-center justify-center gap-3">
                <span className="font-display text-5xl text-gilded">{toRoman(card.number)}</span>
                <h3 className="font-display text-2xl font-semibold text-bright">{card.name}</h3>
                <ul className="flex flex-wrap justify-center gap-1.5">
                  {card.keywords.map((k) => (
                    <li key={k} className="rounded-full border border-signal/30 px-2 py-0.5 text-[0.7rem] uppercase tracking-wider text-ember">
                      {k}
                    </li>
                  ))}
                </ul>
                <p className="text-sm leading-relaxed text-muted">{card.meaning}</p>
              </div>
            )
          }
        />
      </Reveal>
      <Reveal delay={0.12}>
        <OracleCard
          label="Today's Rune"
          hint="Tap to cast"
          front={rune ? `${rune.name}. ${rune.meaning}` : ""}
          back={
            rune && (
              <div className="relative flex h-full flex-col items-center justify-center gap-3">
                <span className="font-runic text-7xl text-signal drop-shadow-[0_0_16px_rgb(var(--signal-rgb)/0.7)]">{rune.glyph}</span>
                <h3 className="font-display text-2xl font-semibold text-bright">{rune.name}</h3>
                <p className="text-xs uppercase tracking-[0.2em] text-ember">{rune.meaning}</p>
                <p className="font-display text-lg italic leading-snug text-foreground/90">&ldquo;{rune.reflection}&rdquo;</p>
              </div>
            )
          }
        />
      </Reveal>
    </div>
  );
}

function toRoman(n: number): string {
  if (n === 0) return "0";
  const map: [number, string][] = [[10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]];
  let out = "";
  let rest = n;
  for (const [v, s] of map) while (rest >= v) { out += s; rest -= v; }
  return out;
}
