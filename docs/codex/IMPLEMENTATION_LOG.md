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
