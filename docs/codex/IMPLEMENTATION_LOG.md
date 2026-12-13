# Implementation log

## Phase I and II (first pass)
- Audited the existing engine; fixed the special-letter bug.
- Added the shared result shape, reduction policies, normaliser, Pythagorean and Chaldean adapters.
- Added the runic engine: three rows, transliteration with alternatives and manual override, ordinal sum,
  frequency, ætt distribution (Elder only), optional modern reductions labelled as such.
- Added `tests/codex` (`npm test`).
- Added the tradition selector at `/grimoire/numerology/codex`.
- Gematria, Lo Shu and comparative view are listed as in preparation, not built.
- No historical claim is presented as verified; bibliography needs the author's check.

## Phase II completion
- Hebrew gematria: standard, large (finals 500-900), small and ordinal methods; niqqud stripped; Hebrew input only (a Latin name has no single correct Hebrew spelling, so the author or client chooses it).
- Lo Shu: the square, birth-date digit counts, missing digits and complete lines. Counts and lines only; no meanings asserted.
- Comparative view: side by side per tradition, never merged or averaged.
- Open for the author: Hebrew method defaults; whether to show the Lo Shu "meaning of missing numbers" at all (modern practice, not attested).
