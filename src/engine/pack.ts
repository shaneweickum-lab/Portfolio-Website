/**
 * The contract every edition implements. An edition is a pack: parts to build from, challenges, a world generator, a briefing
 * writer and a deterministic run function. The engine and the shared tools (calibration tests, Stress runs, editors) work with
 * any pack through this interface.
 */
import type { Edition } from "./editions";

export interface PartDef { id: string; label: string; cost: number; mass: number; note: string }
export interface Intel { hazards: string[]; terrain: string[]; objects: string[] }
export type Outcome<R> = { ok: true; result: R } | { ok: false; errors: string[] };

export interface PackChallenge<Spec> {
  id: string; name: string; tagline: string; story: string;
  limit: number; budget: { cost: number; mass?: number };
  spec: Spec;
  target?: number;
}

export interface RunSummary { ok: boolean; cause: string; summary: string; score: number; seed: number }

export interface EditionPack<Design, Spec, World, Result extends RunSummary> {
  edition: Edition;
  /** Parts grouped by slot, for building screens and editors. */
  slots: Record<string, readonly PartDef[]>;
  challenges: readonly PackChallenge<Spec>[];
  generate(seed: number, spec: Spec): World;
  briefing(spec: Spec): Intel;
  run(design: Design, opt: { seed: number; challenge: PackChallenge<Spec> }): Outcome<Result>;
  /** The programming reference shown to players and copied for their AI. */
  scriptReference: string;
}

export type AnyPack = EditionPack<unknown, unknown, unknown, RunSummary>;

/** Runs a design on `runs` fresh maps (seeds derived from `seed`) and counts wins and causes. */
export function stress<D, S, W, R extends RunSummary>(pack: EditionPack<D, S, W, R>, design: D, challenge: PackChallenge<S>, seed: number, runs: number) {
  const causes: Record<string, number> = {};
  let wins = 0;
  for (let i = 0; i < runs; i++) {
    const out = pack.run(design, { seed: seed + i * 7919, challenge });
    if (!out.ok) return { errors: out.errors };
    if (out.result.ok) wins++;
    causes[out.result.cause] = (causes[out.result.cause] ?? 0) + 1;
  }
  return { wins, runs, causes };
}
