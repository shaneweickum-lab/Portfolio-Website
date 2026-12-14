# Platform audit

## MVP audit of the whole platform (2026-12-14, latest)

**Evidence gathered this pass:** the live site (all public pages crawled on a phone and desktop: titles, descriptions, headings, alt text, form labels, sideways scroll, console errors), production deployment and runtime-error history, Supabase security and performance advisors, CI results on `main`, a dependency audit, the full local suite (86 end-to-end tests, 42 unit tests, typecheck, lint, build). Not done: load or penetration testing, Lighthouse, a screen-reader pass, any check of what is in Vercel's environment variables (I was denied access, so please confirm those yourself).

### Verdict
The product is feature-complete for an MVP and the code is in good shape: production runs the latest `main`, no runtime errors since 11 Dec, no known dependency vulnerabilities, every public page returns 200 with a title, description, one heading and share image, nothing scrolls sideways on a phone. What stands between you and a public launch is mostly **email, payments, legal review, content review and monitoring**, not code quality.

### Fixed in this pass
- **CI had been failing on every push.** `src/app/layout.tsx` used a Next.js type that only exists after a local build, so the type-check failed on a clean checkout. Fixed, and verified without a local build folder.
- **No security headers.** Added `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, and removed `X-Powered-By`. (HSTS was already on.) A Content-Security-Policy is deliberately not added yet: it needs careful testing against the entrance-gate script and could break the site.
- **No error pages.** Added `error.tsx` and `global-error.tsx`, so an unexpected failure shows a themed "try again" page instead of a bare one.

### Done after this audit (everything except email)
- **Reported chat messages now alert you.** Admin push has a new "Reported chat messages" toggle (on by default); the alert carries no message text or names.
- **In-house error log and System health card** (Admin, Account). Server errors and browser crashes are stored (30 days, no query strings or ids) in `error_log` (migration 032). Read or clear it from the card. It is a stopgap, not a replacement for a real error tracker.
- **`/api/health`** returns `{ok:true}` or 503 if the database is down. Point an uptime monitor (UptimeRobot, Better Stack) at it and at `/`.
- **13 foreign-key indexes** added (migration 032).
- **Accessibility:** distinct labels on the header, mobile and footer navigation, fixed the heading order on `/cleansing`, and raised the `faint` text colour to meet WCAG AA contrast in both themes. An automated axe scan of 14 pages at desktop and phone width now reports zero violations. A screen-reader pass is still outstanding.
- **Tests:** booking (4) and ops (4) end-to-end tests added; full suite is now 96 end-to-end plus 42 unit tests, all passing. The CI end-to-end job is still skipped until the test Supabase project exists.
- **Not done on purpose:** a Content-Security-Policy (risk to the entrance script; do it report-only first) and an admin Stripe refund button (cannot be tested without Stripe keys; refund in the Stripe dashboard for now).

### Must do before a public launch
1. **Email does not exist.** No verification, no password reset, no booking confirmations or reminders (`RESEND_API_KEY` is only listed in `.env.example`). Concretely: a client who forgets their password has no way back except contacting you, and anyone who first booked as a guest is blocked from creating an account ("verification is coming soon"). Reports of abusive chat messages also reach you only if you open the admin Community page. This is the largest gap.
2. **Payments.** Stripe code is built and tested but not switched on (keys, webhook, `STRIPE_ENABLED`; see `docs/STRIPE.md`). There is no admin refund button. Cash App stays the default, as you asked.
3. **Legal review.** Privacy policy, terms, community guidelines and the age rule are drafts written from what the code does. A qualified person must review them, and `NEXT_PUBLIC_CONTACT_EMAIL` must be set.
4. **Your content review.** Tarot course text and six quizzes, the reversed Major Arcana meanings, the 121 practice seekers, the community guidelines. 41 of 78 card faces still use a placeholder instead of artwork. The Numerology price and length are still placeholders ($85, 60 minutes).
5. **Secrets and accounts (yours).** Rotate the Supabase database password and service key, change the admin password, add a passkey on the live site.
6. **Confirm production environment variables.** I could not read them. Check `JWT_SECRET`, `ADMIN_JWT_SECRET`, `CRON_SECRET`, `NEXT_PUBLIC_SITE_URL`, `VAPID_*`, `NEXT_PUBLIC_CONTACT_EMAIL` are set. Three runtime errors on 11 Dec (missing Supabase and JWT settings on earlier deployments) show this has bitten before.

### Should do soon after launch
7. **Monitoring.** No error tracking or uptime alerts; you would learn of an outage from a customer. Add an error tracker and an uptime check on `/`, `/appointments` and `/api/services`.
8. **Backups.** Not verified. Confirm the Supabase plan includes daily backups and test one restore.
9. **Test coverage gaps.** Booking and slot logic, admin flows, and browser UI checks have no committed tests. The CI end-to-end job is still skipped until a separate *test* Supabase project and three `E2E_SUPABASE_*` secrets exist. Until then the suite is run by hand against the live database (it cleans up after itself, but that is a risk).
10. **Content-Security-Policy** (see above) and an accessibility pass with a screen reader and an automated tool.
11. **Performance check.** Pages answer in 0.4 to 1.1 s on the first request, which is fine, but no Lighthouse run was done. `public/` is 17 MB (card art).
12. **One-off hydration warning.** The live home page logged a React hydration error (#418) once during my crawl; it did not repeat on a second live run or in a local production build. Watch for it once error tracking exists.

### Product decisions still open
- Who may use Friends (now: a paid course, a confirmed paid session, or an invitation code), message retention, who handles reports.
- Services still "coming soon": Oracle, I Ching, Runes, Numerology, cleansings. Single admin account only.
- Open questions in `docs/codex/AUDIT-AND-PLAN.md` and `docs/COMMUNITY-PLAN.md`; unverified bibliography citations.

### Database advisors (re-run today)
- Security: 39 "RLS enabled, no policy" notices, all INFO. Intentional: every table is closed to the public and the server's service key is the only way in, so protect and rotate that key.
- Performance: 13 foreign keys without an index and 9 unused indexes, all INFO and all on small tables. Add the foreign-key indexes before the community tables grow.

---

# Earlier audit (kept for history; several items below are now done)

Date: 2026-12-14. Method: read the repo, route list, migrations and tests; ran the Supabase security and performance advisors; checked what runs in production. Nothing here was load-tested or penetration-tested. "Verified" means I confirmed it in the repo or the live database; "not verified" means I could not.

## What exists

- **Public site:** home, divination (with four tarot sessions), cleansing, appointments, grimoire (tarot, runes, I Ching, numerology with a Codex and report, entries), DreamWell academy, journey, ethics. The Workshop (AI) is built but hidden by a flag.
- **Booking:** services, availability rules and overrides, holds, Cash App manual payment, Stripe card payment (built, not switched on), admin accounting.
- **Admin "Observatory":** dashboard, appointments, clients, availability, services, courses, accounting, testimonials, Codex notes and shared profiles, account, push notifications, passkeys.
- **Client "Sanctuary":** dashboard, appointments, readings, journal, learning (courses, lessons, quizzes, certificates), Numerology (calculator, traditions, saved people with sharing), settings, data export and account deletion, passkeys.
- **Data:** 24 migrations, 88 API routes, RLS on every table with no policies (all access goes through the server's service role).

## Needs building (in priority order)

### 1. Email delivery does not exist (blocker for anything social)
`RESEND_API_KEY` is listed in `.env.example`, but no code sends email. Consequences, all verified in code:
- **No email verification.** Signup marks an account verified unless the email already has bookings, in which case the account is blocked with "verification is coming soon; contact Shane" (`signup/route.ts`, `verification-banner.tsx`).
- **No "forgot password".** There is no reset flow for clients.
- **No email confirmations, reminders or receipts** for bookings or payments. Everything relies on the page, Cash App and admin push.
- A community needs a verified identity and notifications, so this comes first.

### 2. Production is behind the work (RESOLVED: main was merged and deployed on 2026-12-14)
117 commits on the working branch are not in `main`, so the live site does not have the Codex, Stripe code, tarot sessions, course lessons or quizzes. The database migrations and course content are already live, so the live site and database are out of step until the merge. (You merge PRs yourself; I have not opened one.)

### 3. Rate limiting is per server instance (FIXED 2026-12-14)
**Resolved:** counters now live in the database (`rate_limits`, migration 025) behind an atomic SQL function, shared by every instance, with callers stored as a keyed hash. Verified across two separate server processes. The text below describes the original problem.

`src/lib/rate-limit.ts` is an in-memory map. On serverless hosting each instance has its own, so it slows a casual abuser but does not stop a determined one. Login, signup, quiz grading and any community posting need a shared limiter (a database table or a hosted Redis).

### 4. Legal and privacy pages are missing (DRAFTED 2026-12-14)
**Drafted:** `/privacy` and `/terms`, linked from the footer, the signup form and the booking confirmation step, and listed in the sitemap. Account deletion now also scrubs the notes, birth details and reading summary a client left on their bookings. These are plain-English drafts written from what the code actually does; they need review by a qualified lawyer, and the contact address (`NEXT_PUBLIC_CONTACT_EMAIL`) must be set. The Community Guidelines are still to be written with the community. The text below describes the original gap.

There is no privacy policy, terms or cookie notice. The site stores birth names and dates, journals and payment records, and the sharing feature sends a client's chart to Shane. A community adds user-generated content, which needs terms, community guidelines and an age rule.

### 5. Stripe is not live
Needs `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_ENABLED=true` and the webhook endpoint (`docs/STRIPE.md`). Refund, dispute and duplicate-payment paths were written but never exercised against real Stripe. Courses are still paid manually and confirmed by hand. There is no admin refund button.

### 6. Tests and CI
- 26 unit tests, all for the Codex and tarot art. Nothing covers booking, slots, payments, auth or the Stripe webhook.
- **Done:** CI (`.github/workflows/ci.yml`) runs lint, type-check and unit tests on every push and PR. 86 end-to-end tests are committed under `tests/e2e/` (Codex, sharing, all six quizzes, rate limiter, account deletion, Stripe webhook, public pages); see `tests/e2e/README.md`.
- The CI `e2e` job skips itself until a dedicated *test* Supabase project and three `E2E_SUPABASE_*` secrets exist. The tests refuse to run against production unless forced.
- Still uncovered: booking and slot logic, admin flows, and browser (Playwright) UI checks. Those earlier scripts are not committed.

### 7. Operations
- No error tracking or uptime alerts; only Vercel logs.
- Backup and recovery are not verified (depends on the Supabase plan).
- **Still pending from you:** rotate the Supabase database password and service key, change the admin password, send the portrait photo, give the real Numerology price and length (placeholders $85 / 60 minutes), rescrape Facebook and LinkedIn share previews, add a passkey on the real site after the merge.

### 8. Product gaps
- Services marked "coming soon": Oracle, I Ching, Runes (inactive), Numerology, cleansings. The new tarot session "Three-Card Spread & Rune" includes a rune reading while the Runes service itself is inactive; fine as a bundled session, but worth a deliberate decision.
- Admin can now open any enrolled student's lesson-by-lesson progress and best quiz scores (Courses > Enrolments > Progress). There are still no course-wide analytics, and quizzes live in code, not in the admin.
- Open decisions in `docs/codex/AUDIT-AND-PLAN.md` (apostrophes and hyphens, master numbers, Chaldean table, runic glosses, and others) and unverified bibliography citations.
- The tarot course text and quiz questions were written by me from your lessons and a study guide; they need your read-through.

## Database advisors (Supabase)
- Security: 26 "RLS enabled, no policy" notices at INFO level. This is intentional (all access goes through the service role), so no action. The risk to remember is that the service key is the only gate, which is why rotating it matters.
- Performance: six foreign keys without an index (accounting_entries x2, certificates, journal_entries, student_progress, testimonials) and ten unused indexes. All INFO; the tables are small. Index the foreign keys when a community adds heavy tables.

## Small things
- Four lint warnings (two `window.location.href` in booking and admin code, two unused variables).
- The sitemap omits nothing public that I found.
- `tsconfig.tsbuildinfo` is in the repo root.

## Divination Studio (added 2026-12-14)
Tarot practice tool at `/client/studio` in the Sanctuary: seeker and question, five spreads, animated shuffle/cut/deal and card flips, a per-card meaning quiz (graded on the server), and a journal for the seeker. Cards are drawn on the server with a cryptographic shuffle and stored, so a refresh cannot re-roll them. Table `studio_sessions` (migration 026). Open points: reversed cards use a fair 50/50 coin flip; 41 of 78 card faces still use a drawn placeholder until the artwork exists; it is open to every signed-in client, not yet tied to the tarot course; quiz questions use the keyword meanings in `src/data/tarot-deck.ts` (reversed Major Arcana wording written by me, needs your review).

## Friends, chat and shared readings; promo codes (added 2026-12-14)
- **Promo codes** (`/admin/codes`, migration 027): free access, percent or dollar discounts on one course or any, a use limit, optional expiry, one use per person, atomic use-taking, a declined request returns its use. Migration 029 extends codes to **session bookings** (a discount, or a free session that is confirmed at once; a cancelled booking or an expired unpaid hold gives the use back) and to **Friends access** (an invitation code).
- **Friends and chat** (`/client/friends`, migration 028): opt-in profile with handle, guidelines and 18+ agreement; search by handle; requests; block; report; plain-text chat that polls every 4 seconds (no websockets); unread badges in the nav. Admin page `/admin/community` for reports, hiding messages and pausing members.
- **Reading together** (`/client/studio/together/...`): "Read for my friend" (friend is the seeker, sees the cards once studied and the notes once finished) or "Same scenario, separately" (nobody sees the other's reading until both finish). Each has its own chat.
- **Open decisions:** who may use it (now: a paid course, a confirmed paid session, or an invitation code), email notifications (none), message retention (kept until deleted by account deletion), moderation workload.

## Spread editor (added 2026-12-14)
- Members design their own tarot spreads at `/client/studio/spreads` (migration 030): up to 12 cards on a snapped board, a meaning and hint per position, optional crossing card, start from a classic. Up to 30 per person.
- A reading and a shared invitation each keep a **copy** of the layout, so editing or deleting a spread never changes past readings, and a friend can read your custom spread.
- Checks: 40 unit tests (`tests/spread-def.test.ts`) and `tests/e2e/spreads.e2e.ts`; drag and save checked in a browser on desktop and phone.

## Divination Studio MVP readiness (checked 2026-12-14)
**Verified:** 86 end-to-end tests and 40 unit tests pass; typecheck clean. Browser checks on desktop and a 390px phone with no sideways scroll or page errors: studio home, seeker, spread choice, shuffle and cut, dealing, reveal, quiz, journal, spread editor (drag and save), Friends (locked and unlocked), chat, shared readings, admin Codes and Community.
**Safety and privacy:** readings private to their owner; rate limits on every write; quiz graded and cards drawn on the server; chat is plain text with report, block and admin hide/pause; account deletion and export cover readings, spreads, chat and friends.
**Needs a human before launch (not code):**
- Review the community guidelines, terms, privacy text and the reversed-meaning wording with a lawyer or yourself. They are drafts.
- 41 of 78 card faces still use a drawn placeholder instead of artwork.
- Decide message retention and who handles reports (there is no email alert for reports yet).
- Not browser-checked: the "Have a code?" box in the booking form at its final step (its API is covered by tests).
**Known limits:** chat updates by polling every 4 seconds, with no push or email notification; the deck cannot be re-shuffled after the cut (start a new reading); custom spreads max 12 cards, 30 per person.

## Practice seekers (added 2026-12-14)
- `src/data/seeker-scenarios.ts` holds 121 invented seekers (name, question, how they look, what they wear, demeanor). In the Studio a student can pick "A seeker sits down" and draw one at random; the same works for "same scenario" shared readings, where both readers get the same person.
- Only the scenario id is stored (migration 031); the server fills in the name and question from the list, so the browser cannot inject text. Never reorder or delete entries, because saved readings point at an id.
- **Needs your review:** all 121 descriptions are my own writing. Please read them for tone, anything that feels like a stereotype, and anything you would want phrased differently.
