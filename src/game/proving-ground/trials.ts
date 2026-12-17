import type { Blueprint } from "@/game/robotics/parts";
import { getChallenge } from "@/game/robotics/briefing";
import { runChallenge } from "@/game/robotics/sim";

/**
 * Certification trials: one blueprint is run on a fixed list of maps and must win enough of them.
 * The seeds are fixed so a result is repeatable and comparable; they are listed here, not secret, so a trial proves a
 * build holds up across layouts, not that it survived a hidden test. Each map keeps its mission's own budget.
 */
export interface TrialEntry { challengeId: string; seed: number }
export interface Trial { id: string; name: string; blurb: string; entries: TrialEntry[]; pass: number }

const run = (id: string, seeds: number[]): TrialEntry[] => seeds.map((seed) => ({ challengeId: id, seed }));

export const TRIALS: Trial[] = [
  { id: "field", name: "Field Certificate", blurb: "Cross Tidal Crossing on five different maps. Win four.", entries: run("tidal-crossing", [1101, 2203, 3307, 4409, 5501]), pass: 4 },
  { id: "survey", name: "Survey Certificate", blurb: "Visit every checkpoint in order on four Waypoint Run maps. Win three.", entries: run("waypoint-run", [1201, 2309, 3407, 4513]), pass: 3 },
  {
    id: "transfer", name: "Transfer Certificate",
    blurb: "One map each from five different missions, under each mission's own budget. Win four. Tests whether a design carries over rather than being tuned to one course.",
    entries: [
      { challengeId: "tidal-crossing", seed: 7001 }, { challengeId: "gauntlet", seed: 7103 }, { challengeId: "rolling-thunder", seed: 7207 },
      { challengeId: "gale-ridge", seed: 7309 }, { challengeId: "crusher-corridor", seed: 7411 },
    ],
    pass: 4,
  },
];
export const getTrial = (id: string) => TRIALS.find((t) => t.id === id);

export interface TrialEntryResult { challengeId: string; name: string; seed: number; won: boolean; summary: string; score: number }
export interface TrialResult { trialId: string; entries: TrialEntryResult[]; wins: number; passed: boolean }

/** Runs the whole trial. A map the blueprint cannot even start (over budget, will not compile) counts as lost, with the reason. */
export function runTrial(bp: Blueprint, trial: Trial): TrialResult {
  const entries: TrialEntryResult[] = trial.entries.map((e) => {
    const c = getChallenge(e.challengeId);
    if (!c) return { challengeId: e.challengeId, name: e.challengeId, seed: e.seed, won: false, summary: "Unknown mission.", score: 0 };
    const out = runChallenge(bp, { seed: e.seed, limit: c.limit, gen: c.gen, budget: c.budget });
    if (!out.ok) return { challengeId: c.id, name: c.name, seed: e.seed, won: false, summary: out.errors[0] ?? "Could not start.", score: 0 };
    return { challengeId: c.id, name: c.name, seed: e.seed, won: out.result.ok, summary: out.result.summary, score: out.result.score };
  });
  const wins = entries.filter((e) => e.won).length;
  return { trialId: trial.id, entries, wins, passed: wins >= trial.pass };
}

/** A short fingerprint of a blueprint's parts and program, so a certificate says which design earned it. */
export function fingerprint(text: string): string {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return h.toString(16).padStart(8, "0");
}
