// Server-only: the draw itself. Kept apart from studio.ts so the browser bundle never pulls in node:crypto.
import { randomInt } from "node:crypto";
import { DECK } from "@/data/tarot-deck";
import type { DrawnCard } from "@/lib/studio";

/** A fair shuffle (Fisher-Yates) with a cryptographic source, then the top `count` cards. */
export function drawCards(count: number, reversals: boolean, rand: (max: number) => number = (m) => randomInt(m)): DrawnCard[] {
  const deck = DECK.map((c) => c.key);
  for (let i = deck.length - 1; i > 0; i--) {
    const j = rand(i + 1);
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck.slice(0, count).map((key) => ({ key, reversed: reversals ? rand(2) === 1 : false }));
}
