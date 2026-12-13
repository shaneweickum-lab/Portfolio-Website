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

## Phase III (visual layer, first pass)
- `src/lib/codex/visual.ts`: deterministic geometry for the Numerical Mandala (petal length = letters of each value, dots = birth-date digits, centre = Life Path), Numerical Fingerprint (seven core numbers on spokes) and Wheel of Time (nine-year Personal Year cycle plus twelve Personal Months).
- Each figure has a legend saying what it encodes and an accessible text description; print uses the existing dark-on-white theme.
- Not built: animated sacred-geometry mode, interactive calculation explorer linking figures to steps, lifetime journey timeline, PDF export beyond browser print.
- Open for the author: whether the Wheel of Time cycle should start at the year whose Personal Year is 1 (current) or another convention.

## Phase IV (first pass)
- Lifetime journey: birth to ninety as a sideways-scrolling timeline (pinnacle and challenge bands, a Personal Year for every year) with an accessible period table.
- Calculation explorer: pick any core number and see its letters, values, totals and reductions (the same CalculationResult the engines produce). Shared `Result` component moved to `codex-result.tsx`.
- Not built: encyclopedia, Sacred Math Lab, relationship constellation, Personal Codex in the client portal, PDF reports, admin content CMS.
- Still open: pinnacle 3 formula and pinnacle ages are one school's convention.

## Phase V (first pass)
- Relationship constellation (`Relationships` tab): two to six people as points on a circle, joined by the traditional number-family relation (same number / same family / different families) for a chosen aspect (Life Path, Expression, Soul Urge, Personality). Nothing is scored or ranked; the page says the families are a convention. Nothing is stored.
- Not built: shared-cycle overlays, saved constellations in the client portal.

## Phase VI (first pass)
- `/grimoire/numerology/codex/report`: a printable report for one name and birth date (Pythagorean chart, mandala, fingerprint, Wheel of Time, lifetime journey with a Personal-Year-by-age table, Lo Shu grid, Chaldean, Elder Futhark, optional Hebrew gematria, the full working, an "about" page with method versions and sources marked "citation check pending"). Printed through the browser (Print, then Save as PDF); nothing is sent or stored.
- Print fixes: figures keep fills and hairlines (print-color-adjust), the sideways timeline is replaced on paper by a readable table, the site header/footer and skip link are hidden, a stronger dark-on-white palette is used for muted text.
- Checked by rendering the report to PDF (11 pages, A4) and reading the pages.
- Not built: server-generated PDFs, saving reports to the client portal, emailing reports, branded cover page.

## Phase VII (first pass)
- **Personal Codex (client portal):** `/client/codex`. A signed-in client saves up to six profiles (label, birth name, birth date, optional Hebrew spelling, one marked "me"), opens a locked printable report for any of them, and sees a relationship constellation of their saved people. Table `codex_profiles` (RLS on, service role only, cascade on client delete); profiles are deleted with the account, included in the data export, and cannot be read or changed by another client (tested).
- **Admin Codex notes (Observatory):** `/admin/codex`. The author edits each source note's text, classification (the seven classes), source ids, and ticks "Citations verified"; a published flag controls whether it shows. Notes are seeded from the built-in set and read by the public Codex (`/api/codex/notes`); unverified notes say "citation check pending" to visitors.
- Privacy: only the owner can see saved profiles; the form warns about saving someone else's details; nothing is shared or sent.
- Not built: sharing a profile with the practitioner for a session, version history of notes, notes for the numerology meanings (only the runic source notes are editable so far), emailing reports.

## Sharing and the Sanctuary calculator

- Migration `023_codex_sharing.sql`: `codex_profiles.shared_at`. Sharing is opt-in per profile, revocable by the owner only, and private by default.
- Clients: `/client/numerology` (full calculator with a saved-people picker and "Save to my people"), `/client/numerology/codex` (the traditions), `/client/codex` ("My people", with a Share with Shane toggle).
- Admin: `/admin/codex` lists shared profiles; `/admin/codex/shared/[id]` opens a read-only report, only while the profile is shared (404 otherwise). `GET /api/admin/codex/shared` is admin-only.
- Tested: 17-check e2e (share, unshare, isolation, admin visibility, UI at phone width), 26 unit tests, calculator regression 36/36.
