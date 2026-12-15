// Divination Studio logic shared by the server (drawing, grading, validation) and the browser (shuffling, quiz display).
import { DECK, DECK_BY_KEY, type DeckCard } from "@/data/tarot-deck";
import { SPREAD_BY_ID, type Spread } from "@/data/spreads";
import { COMMUNITY_ID_RE, CUSTOM_ID_RE } from "@/lib/spread-def";

export interface DrawnCard { key: string; reversed: boolean }
export interface StudioQuestion {
  card: string;
  reversed: boolean;
  position: string;
  prompt: string;
  options: string[];
  answer: number;
}
export interface StudioJournal { notes: string[]; summary: string }

export const MAX_SEEKER = 80;
export const MAX_QUESTION = 500;
export const MAX_NOTE = 2000;
export const MAX_SUMMARY = 4000;
export const MAX_SESSIONS = 200;

/** Small deterministic generator so a session's quiz is identical every time it is rebuilt. */
function seeded(seed: string) {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) { h = Math.imul(h ^ seed.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
  let a = (h ^= h >>> 16) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const meaningOf = (c: DeckCard, reversed: boolean) => (reversed ? c.reversed : c.upright);

/** One question per card: which traditional meaning fits it, in the orientation it fell. */
export function buildQuiz(sessionId: string, spreadOrId: string | Spread, cards: DrawnCard[]): StudioQuestion[] {
  const spreadId = typeof spreadOrId === "string" ? spreadOrId : spreadOrId.id;
  const spread = typeof spreadOrId === "string" ? SPREAD_BY_ID[spreadOrId] : spreadOrId;
  const rnd = seeded(sessionId + spreadId + cards.map((c) => c.key + (c.reversed ? "r" : "u")).join(","));
  const shuffle = <T,>(arr: T[]) => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  return cards.map((drawn, i) => {
    const card = DECK_BY_KEY[drawn.key];
    const right = meaningOf(card, drawn.reversed);
    const near = shuffle(DECK.filter((c) => c.key !== card.key && c.arcana === card.arcana));
    const far = shuffle(DECK.filter((c) => c.key !== card.key && c.arcana !== card.arcana));
    const wrong: string[] = [];
    for (const c of [...near, ...far]) {
      const text = meaningOf(c, drawn.reversed);
      if (text !== right && !wrong.includes(text)) wrong.push(text);
      if (wrong.length === 3) break;
    }
    const answer = Math.floor(rnd() * 4);
    const options = [...wrong];
    options.splice(answer, 0, right);
    const position = spread?.positions[i]?.label ?? `Card ${i + 1}`;
    return {
      card: card.key,
      reversed: drawn.reversed,
      position,
      prompt: `${card.name}${drawn.reversed ? " reversed" : ""} fell in the "${position}" position. Which traditional meaning fits ${drawn.reversed ? "the reversed card" : "this card"}?`,
      options,
      answer,
    };
  });
}

export function gradeQuiz(questions: StudioQuestion[], answers: number[]): { score: number; total: number } {
  return { score: questions.reduce((n, q, i) => n + (answers[i] === q.answer ? 1 : 0), 0), total: questions.length };
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

export function cleanNew(body: unknown):
  | { ok: true; value: { seeker_name: string; question: string; spread: string; reversals: boolean } }
  | { ok: false; error: string } {
  if (!isObj(body)) return { ok: false, error: "Invalid request" };
  const seeker = typeof body.seeker_name === "string" ? body.seeker_name.trim() : "";
  const question = typeof body.question === "string" ? body.question.trim() : "";
  if (!seeker) return { ok: false, error: "Give the seeker a name or a nickname" };
  if (seeker.length > MAX_SEEKER) return { ok: false, error: `The seeker's name can be up to ${MAX_SEEKER} characters` };
  if (!question) return { ok: false, error: "Write the question the seeker wants answered" };
  if (question.length > MAX_QUESTION) return { ok: false, error: `The question can be up to ${MAX_QUESTION} characters` };
  if (typeof body.spread !== "string" || !(SPREAD_BY_ID[body.spread] || CUSTOM_ID_RE.test(body.spread) || COMMUNITY_ID_RE.test(body.spread))) return { ok: false, error: "Choose a spread" };
  return { ok: true, value: { seeker_name: seeker, question, spread: body.spread, reversals: body.reversals === true } };
}

export function cleanJournal(body: unknown, cardCount: number): { ok: true; value: StudioJournal } | { ok: false; error: string } {
  if (!isObj(body) || !Array.isArray(body.notes) || body.notes.length !== cardCount) return { ok: false, error: "Invalid journal" };
  const notes: string[] = [];
  for (const n of body.notes) {
    if (typeof n !== "string") return { ok: false, error: "Invalid journal" };
    if (n.length > MAX_NOTE) return { ok: false, error: `Each card note can be up to ${MAX_NOTE} characters` };
    notes.push(n.trim());
  }
  const summary = typeof body.summary === "string" ? body.summary.trim() : "";
  if (summary.length > MAX_SUMMARY) return { ok: false, error: `The summary can be up to ${MAX_SUMMARY} characters` };
  return { ok: true, value: { notes, summary } };
}
