import type { Assignment, CalculationResult, HistoricalClass, Tradition } from "./types";

type Base = Pick<CalculationResult, "id" | "tradition" | "methodology" | "methodologyVersion" | "label" | "formula" | "sources" | "classification">;

/** Fills the optional parts of a result so every result has the full documented shape. */
export function makeResult(
  base: Base,
  part: Partial<Omit<CalculationResult, keyof Base>> & { inputs: CalculationResult["inputs"] }
): CalculationResult {
  const chain = part.reductionChain ?? (part.rawTotal != null ? [part.rawTotal] : []);
  return {
    ...base,
    assignments: [] as Assignment[],
    intermediate: [],
    rawTotal: null,
    reductionChain: chain,
    value: chain.length ? chain[chain.length - 1] : null,
    master: null,
    compound: null,
    interpretationId: `${base.id}:${chain.length ? chain[chain.length - 1] : "none"}`,
    warnings: [],
    ...part,
  };
}

export type { HistoricalClass, Tradition };
