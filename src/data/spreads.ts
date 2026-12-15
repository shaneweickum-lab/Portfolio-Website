// Tarot spreads for the Divination Studio. Positions sit on a board measured in card widths:
// a card is 1 wide and CARD_H tall, and x/y are the card's top-left corner. The board scales to any screen.
export const CARD_H = 1.5;

export interface SpreadPosition {
  label: string;
  hint: string;
  x: number;
  y: number;
  /** Lies across another card (the Celtic Cross "crossing" card). */
  crossed?: boolean;
}
export interface Spread {
  id: string;
  name: string;
  blurb: string;
  width: number;
  height: number;
  /** Largest the board is allowed to grow, so a single card is not enormous. */
  maxRem: number;
  positions: SpreadPosition[];
}

const SX = 1.15;
const SY = 1.65;

export const SPREADS: Spread[] = [
  {
    id: "single",
    name: "Single card",
    blurb: "One card for one clear question. The best place to learn a card's voice.",
    width: 1, height: CARD_H, maxRem: 9,
    positions: [{ label: "The answer", hint: "The heart of the matter, or the guidance the seeker most needs now.", x: 0, y: 0 }],
  },
  {
    id: "past-present-future",
    name: "Past, present, future",
    blurb: "Three cards read as a story: where the seeker has been, where they stand, and where this is heading.",
    width: 3.3, height: CARD_H, maxRem: 26,
    positions: [
      { label: "Past", hint: "What has led up to this. Influences that are still being felt.", x: 0, y: 0 },
      { label: "Present", hint: "Where the seeker stands now, and the energy of the moment.", x: SX, y: 0 },
      { label: "Future", hint: "Where this is heading if nothing changes. A direction, not a verdict.", x: 2 * SX, y: 0 },
    ],
  },
  {
    id: "situation-challenge-advice",
    name: "Situation, challenge, advice",
    blurb: "Three cards for a problem the seeker wants to act on.",
    width: 3.3, height: CARD_H, maxRem: 26,
    positions: [
      { label: "Situation", hint: "What is really going on.", x: 0, y: 0 },
      { label: "Challenge", hint: "What stands in the way, or must be faced.", x: SX, y: 0 },
      { label: "Advice", hint: "A way to meet it, offered gently.", x: 2 * SX, y: 0 },
    ],
  },
  {
    id: "five-card-cross",
    name: "Five-card cross",
    blurb: "A compact cross that looks at the matter, what came before and after, its root, and its best outcome.",
    width: 3.3, height: 2 * SY + CARD_H, maxRem: 26,
    positions: [
      { label: "The matter", hint: "The centre of the question.", x: SX, y: SY },
      { label: "Past influence", hint: "What lies behind this.", x: 0, y: SY },
      { label: "What comes next", hint: "What is approaching.", x: 2 * SX, y: SY },
      { label: "Best outcome", hint: "What the seeker can reach for. Above the matter.", x: SX, y: 0 },
      { label: "Foundation", hint: "The root or support beneath the matter.", x: SX, y: 2 * SY },
    ],
  },
  {
    id: "celtic-cross",
    name: "Celtic Cross",
    blurb: "The classic ten-card spread, for a deep look at a major question.",
    width: 4.9, height: 3 * SY + CARD_H, maxRem: 30,
    positions: [
      { label: "The heart of the matter", hint: "The present situation, at the centre.", x: SX, y: SY },
      { label: "The crossing", hint: "What crosses, challenges or complicates it. Laid across the first card.", x: SX, y: SY, crossed: true },
      { label: "Foundation", hint: "The root, the hidden basis of the question.", x: SX, y: 2 * SY },
      { label: "Recent past", hint: "What is passing away.", x: 0, y: SY },
      { label: "Crown", hint: "The conscious aim, or the best that could be.", x: SX, y: 0 },
      { label: "Near future", hint: "What is approaching.", x: 2 * SX, y: SY },
      { label: "The seeker", hint: "How the seeker sees themselves in this.", x: 3.9, y: 3 * SY },
      { label: "Surroundings", hint: "People and circumstances around the seeker.", x: 3.9, y: 2 * SY },
      { label: "Hopes and fears", hint: "What the seeker longs for and dreads, often the same thing.", x: 3.9, y: SY },
      { label: "Outcome", hint: "Where this leads. A tendency, not a fixed fate.", x: 3.9, y: 0 },
    ],
  },
  {
    id: "safe-passage",
    name: "Safe Passage",
    blurb: "Seven cards for a journey. A fan reconstruction of the spread Agatha reads in the show's seventh episode, from the fiction's own description. The exact table layout is an interpretation.",
    width: 2 * SX + 1, height: 2 * SY + CARD_H, maxRem: 26,
    positions: [
      { label: "The Traveler", hint: "The seeker: who they are and what they carry into this journey.", x: SX, y: SY },
      { label: "The Quest", hint: "What is missing, and what is at stake in setting out.", x: SX, y: 0 },
      { label: "The Path Behind", hint: "Wounds taken and lessons learned on the way here.", x: 0, y: 0.75 * SY },
      { label: "The Path Ahead", hint: "Room to grow, and what is waiting to be discovered.", x: 2 * SX, y: 0.75 * SY },
      { label: "Obstacles", hint: "The challenges that must be met on the road.", x: 0, y: 2 * SY },
      { label: "Windfall", hint: "The gifts and blessings that follow the trials.", x: 2 * SX, y: 2 * SY },
      { label: "The Destination", hint: "The omen of where the road ends. Laid across the Traveler.", x: SX, y: SY, crossed: true },
    ],
  },
];

export const SPREAD_BY_ID: Record<string, Spread> = Object.fromEntries(SPREADS.map((s) => [s.id, s]));
