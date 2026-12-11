/**
 * Tutoring services for The Workshop (technical wing).
 *
 * PRICES ARE PLACEHOLDERS. These rows are seeded with active = false so nobody can book at a price the
 * owner has not chosen. Set the real price and switch the service on in Admin → Services.
 *
 * Durations are multiples of 15 and fit the slot engine (src/lib/slots.ts: sessions start on the hour
 * between 9:00 and 18:00 Eastern and must finish by close).
 */
export interface TechService {
  name: string;
  description: string;
  duration_minutes: number;
  price_usd: number; // placeholder – confirm before activating
}

export const TECH_SERVICES: TechService[] = [
  {
    name: "AI Tutoring Session",
    description:
      "One-to-one tutoring on whatever you want to understand about AI: how it works, how to use it well, or how to get started building. Bring questions or a goal and we'll work through it together.",
    duration_minutes: 60,
    price_usd: 60,
  },
  {
    name: "AI Deep-Dive Session",
    description:
      "A longer session for going properly into one topic, such as how language models work, evaluating an AI tool for your job, or planning a small project, without rushing.",
    duration_minutes: 90,
    price_usd: 90,
  },
  {
    name: "AI Lingo Decoder",
    description:
      "For anyone who keeps hearing the jargon and wants it explained in plain English. Bring the terms and conversations that confuse you and we'll make sense of them.",
    duration_minutes: 45,
    price_usd: 45,
  },
  {
    name: "Build-Along Session",
    description:
      "Pair up on a small AI project. You drive, I guide: from a first script that calls an AI service to wiring a simple idea into something that works.",
    duration_minutes: 90,
    price_usd: 90,
  },
];
