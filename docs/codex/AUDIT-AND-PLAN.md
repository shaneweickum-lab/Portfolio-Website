# Codex audit and plan

## Existing capabilities
`src/lib/numerology.ts`: Pythagorean and Chaldean letter tables, Life Path, Expression, Soul Urge, Personality,
karmic debt and lessons, personal year/month/day, pinnacles and challenges, compatibility; chart UI at
`/grimoire/numerology/calculator`, a wheel, and numerology at booking.

## Discrepancies found
| # | Finding | Status |
|---|---|---|
| 1 | Special letters (Ø, Æ, Þ, Ł, ß…) were silently dropped (Søren → "SREN") | **Fixed**: folded before cleaning |
| 2 | Non-Latin input returned no words and no warning | New normaliser warns; old API unchanged |
| 3 | Apostrophes/hyphens split words (O'Brien → O + BRIEN) | Left as default; join option exists. **Author decision** |
| 4 | Old Chaldean path keeps master 22 and reduces per word (Hannah → 22) | New engine uses whole-name compound, no masters. Old path untouched. **Author decision** |
| 5 | Pinnacle 3 uses root digits of P1 and P2; schools differ | Not changed. **Author decision** |
| 6 | Results carried no methodology, version, formula, sources or warnings | New `CalculationResult` shape |
| 7 | Missing: attitude, rational thought, cornerstone, capstone, first vowel, bridges | Added in the Codex layer |
| 8 | No committed tests | `npm test` (16 tests) |

## Architecture
`src/lib/codex/`: `types` (CalculationResult), `text` (normalisation), `reduction` (explicit policies),
`pythagorean`, `chaldean`, `runic/{rows,transliterate,calculate,history}`, `methodologies` (registry). Pure,
deterministic, no model calls. The legacy engine is untouched apart from the special-letter fix, so existing pages
keep working.

## Not yet built (Phases III–VII)
Mandala and fingerprint visuals, Wheel of Time, lifetime journey, encyclopedia, Sacred Math Lab, relationships,
Personal Codex in the client portal, PDF reports, admin content CMS, Hebrew Gematria, Lo Shu, the comparative view.
Planes of Expression are deliberately not implemented: the letter sets differ by source and are unverified.

## Decisions needed from the author
1. Apostrophes and hyphens: split (current) or join?
2. Master numbers: kept per tradition, or user-configurable everywhere?
3. Pinnacle 3 formula and other school-specific formulas.
4. Chaldean letter table: Cheiro (current) or another variant.
5. Runic glosses and sound values: verify against sources before publishing as scholarship.
6. Futhorc inventory: the 29-rune poem row (current) or another.
7. Transliteration defaults (v→f, j, ch, qu).
8. Whether the ordinal-sum method should be presented at all, given it is not attested in early sources (currently labelled modern practice).
