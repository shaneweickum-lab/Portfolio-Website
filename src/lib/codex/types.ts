/**
 * The Numerology Codex: shared result shapes. Every number the Codex shows is a CalculationResult, so any
 * result can be opened and checked step by step, and none of it comes from a language model.
 */

export type Tradition = "pythagorean" | "chaldean" | "runic" | "gematria" | "loshu";

/** How the platform classifies a piece of content or a calculation. Shown to the public. */
export type HistoricalClass =
  | "mathematical-fact"
  | "historically-documented"
  | "traditional-belief"
  | "scholarly-interpretation"
  | "modern-esoteric"
  | "original-framework"
  | "author-perspective";

export const CLASS_LABEL: Record<HistoricalClass, string> = {
  "mathematical-fact": "Mathematical fact",
  "historically-documented": "Historically documented",
  "traditional-belief": "Traditional belief",
  "scholarly-interpretation": "Scholarly interpretation",
  "modern-esoteric": "Modern esoteric practice",
  "original-framework": "Original interpretive framework",
  "author-perspective": "Author's perspective",
};

/** One letter or rune and the number it was given. */
export interface Assignment {
  /** The letter, rune or word this applies to. */
  unit: string;
  value: number;
  /** Why this value (e.g. "vowel", "ordinal position 4 in the Elder Futhark row"). */
  note?: string;
}

export interface CalculationResult {
  /** Stable identifier of this calculation, e.g. "pythagorean.expression". */
  id: string;
  tradition: Tradition;
  /** The methodology it was computed under, and its version (bumped whenever a formula changes). */
  methodology: string;
  methodologyVersion: string;
  label: string;
  inputs: { original: string; normalized: string; options: Record<string, string | number | boolean> };
  assignments: Assignment[];
  /** Named intermediate values in the order they were produced. */
  intermediate: { label: string; value: number | string }[];
  /** The unreduced total. Never discarded, even when a reduced value is shown. */
  rawTotal: number | null;
  /** Every number on the way down, starting from the raw total. A single entry when nothing was reduced. */
  reductionChain: number[];
  value: number | null;
  /** The master number this result stands at, where the policy keeps masters. */
  master: number | null;
  /** The compound (two-digit) number met on the way, where the tradition reads compounds. */
  compound: number | null;
  /** The formula in words. */
  formula: string;
  /** Bibliography ids (see docs/codex/BIBLIOGRAPHY.md). */
  sources: string[];
  classification: HistoricalClass;
  interpretationId: string;
  warnings: string[];
}

export interface Methodology {
  id: string;
  version: string;
  tradition: Tradition;
  name: string;
  summary: string;
  classification: HistoricalClass;
  /** What the methodology does about master numbers. */
  masters: string;
  sources: string[];
}
