// The 78-card deck used by the Divination Studio. Card keys match the artwork keys in src/lib/tarot-art.ts
// ("major-0" ... "major-21", "wands-1" ... "pentacles-14"). All wording is original.
import { MAJOR_ARCANA } from "./oracle";
import { MINOR_ARCANA } from "./minor-arcana";

export type DeckSuit = "wands" | "cups" | "swords" | "pentacles";
export interface DeckCard {
  key: string;
  name: string;
  arcana: "major" | DeckSuit;
  number: number;
  keywords: string[];
  upright: string;
  reversed: string;
}

// Reversed meanings for the Major Arcana, indexed by card number (0 = The Fool).
const MAJOR_REVERSED = [
  "Hesitation, recklessness or a leap taken without looking. The new beginning is stalled by fear or by carelessness.",
  "Skill without focus, or talent used to mislead. Intentions are unclear, scattered or not matched by action.",
  "Intuition is ignored or muffled. Secrets, surface noise or second-guessing keep you from the inner voice.",
  "Creative blockage, smothering care or neglecting your own needs. Nourishment is out of balance.",
  "Rigid control, domination or a lack of discipline. Structure has become either a cage or has collapsed.",
  "Blind conformity or rebellion for its own sake. Rules and teachers are accepted, or rejected, without thought.",
  "Misalignment, a difficult choice or a relationship pulling in two directions. Values and actions do not match.",
  "Lost direction, aggression or a struggle for control. Opposing forces are pulling you apart.",
  "Self-doubt, depleted courage or force used in place of gentleness. Inner strength needs rebuilding.",
  "Isolation that has gone too far, or refusing to turn inward at all. The lantern is dim or ignored.",
  "Resistance to change, bad luck felt as a setback, or a cycle repeating until its lesson is learned.",
  "Unfairness, dishonesty or avoiding accountability. The scales are tilted or the truth is being dodged.",
  "Stalling, needless sacrifice or resisting a pause. The new view is refused and the struggle continues.",
  "Clinging to what has ended, fear of change or a slow, drawn-out transformation. Release is being delayed.",
  "Excess, imbalance or impatience. The blend is rushed or the extremes are pulling apart.",
  "Loosening a hold, reclaiming power or breaking free. Or the chains tighten unnoticed through denial.",
  "Disaster averted, or change resisted. Fear of upheaval delays a collapse that is still coming.",
  "Lost faith, discouragement or feeling disconnected from hope. The light is there but hard to trust.",
  "Confusion clears, or fear and anxiety are projected. Hidden things surface and illusions lose their grip.",
  "Dimmed joy, overconfidence or optimism that is delayed. Clarity is close but clouded for now.",
  "Self-doubt, harsh self-judgement or ignoring the call. The past is not yet forgiven or understood.",
  "Unfinished business, a cycle that will not close or a goal just out of reach. Wholeness needs one more step.",
];

const majors: DeckCard[] = MAJOR_ARCANA.map((m) => ({
  key: `major-${m.number}`,
  name: m.name,
  arcana: "major",
  number: m.number,
  keywords: m.keywords,
  upright: m.meaning,
  reversed: MAJOR_REVERSED[m.number],
}));

const minors: DeckCard[] = MINOR_ARCANA.map((c) => ({
  key: `${c.suit}-${c.number}`,
  name: c.name,
  arcana: c.suit,
  number: c.number,
  keywords: c.keywords,
  upright: c.upright,
  reversed: c.reversed,
}));

export const DECK: DeckCard[] = [...majors, ...minors];
export const DECK_BY_KEY: Record<string, DeckCard> = Object.fromEntries(DECK.map((c) => [c.key, c]));

export const SUIT_ELEMENT: Record<DeckSuit, string> = { wands: "Fire", cups: "Water", swords: "Air", pentacles: "Earth" };
