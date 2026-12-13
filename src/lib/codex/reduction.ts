/**
 * Reduction policies. Schools disagree about master numbers, so the policy is always explicit and always
 * recorded with the result. The raw total is never replaced: the chain starts from it.
 */

export interface ReductionPolicy {
  id: string;
  label: string;
  /** Numbers at which reduction stops. */
  keep: readonly number[];
}

export const POLICIES = {
  masters3: { id: "masters-11-22-33", label: "Keep 11, 22 and 33", keep: [11, 22, 33] },
  masters2: { id: "masters-11-22", label: "Keep 11 and 22", keep: [11, 22] },
  none: { id: "no-masters", label: "Reduce everything to a single digit", keep: [] },
} as const satisfies Record<string, ReductionPolicy>;

export type PolicyKey = keyof typeof POLICIES;

const digitSum = (n: number) => String(Math.abs(n)).split("").reduce((t, d) => t + Number(d), 0);

export interface Reduced {
  chain: number[];
  value: number;
  /** Set when the chain stopped at a number the policy keeps (and which is above 9). */
  master: number | null;
}

export function reduceWith(n: number, policy: ReductionPolicy): Reduced {
  const chain = [n];
  let v = n;
  while (v > 9 && !policy.keep.includes(v)) {
    v = digitSum(v);
    chain.push(v);
  }
  return { chain, value: v, master: v > 9 ? v : null };
}

/** Compound numbers that traditions single out as "karmic debt" when met on the way to a single digit. */
export const KARMIC_COMPOUNDS = [13, 14, 16, 19] as const;
export const karmicIn = (chain: number[]) => chain.find((x) => (KARMIC_COMPOUNDS as readonly number[]).includes(x)) ?? null;
