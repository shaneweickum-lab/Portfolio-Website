import type { Blueprint } from "@/game/robotics/parts";
import { getTrial, runTrial, type TrialResult } from "./trials";
import { runChallenge, stressTest, type RunOptions, type RunOutcome, type StressSummary } from "@/game/robotics/sim";

/**
 * Messages between the game and its simulation worker. Everything in a request is plain data and contains only
 * what the simulation needs: graphics settings are never part of it, so rendering quality cannot change results.
 */
export type SimRequest =
  | { id: number; kind: "run"; blueprint: Blueprint; options: RunOptions }
  | { id: number; kind: "stress"; blueprint: Blueprint; options: RunOptions; runs: number }
  | { id: number; kind: "trial"; blueprint: Blueprint; trialId: string };

export type SimResponse =
  | { id: number; kind: "run"; outcome: RunOutcome }
  | { id: number; kind: "stress"; outcome: StressSummary | { errors: string[] } }
  | { id: number; kind: "trial"; result: TrialResult | null };

/** Pure request handler: the worker is a thin wrapper around this, and tests call it directly. */
export function handleRequest(req: SimRequest): SimResponse {
  if (req.kind === "run") return { id: req.id, kind: "run", outcome: runChallenge(req.blueprint, req.options) };
  if (req.kind === "trial") { const t = getTrial(req.trialId); return { id: req.id, kind: "trial", result: t ? runTrial(req.blueprint, t) : null }; }
  return { id: req.id, kind: "stress", outcome: stressTest(req.blueprint, req.options, req.runs) };
}
