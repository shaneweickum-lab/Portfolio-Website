# ShaneWeickum.com

A spiritual services and education platform: divination (tarot, runes, I Ching, oracle), energy cleansing,
custom booking with Cash App payment, a client "Sanctuary" portal with a private journal, an admin panel,
the Grimoire reference library, and (later) DreamWell School.

Built with Next.js (App Router), React, TypeScript, Tailwind CSS 4 and Supabase. Deployed on Vercel.

> This project uses a newer Next.js than most documentation covers. Read the guides in
> `node_modules/next/dist/docs/` before changing framework-level code (see `AGENTS.md`).

## Running locally

```bash
npm install
cp .env.example .env.local   # then fill in values (never commit .env.local)
npm run dev
```

## Environment

See `.env.example`. Required in production: Supabase URL + keys, `JWT_SECRET`, `ADMIN_JWT_SECRET`,
`CRON_SECRET`. Production refuses to start without the secrets.

- The admin account lives in the `admin_users` table. Change the password from Admin → Account. If you are
  locked out, run `node scripts/reset-admin-password.mjs <email> '<new password>'` with `.env.local` loaded.
- The admin is an installable phone app (PWA): open `/admin` on your phone and use Add to Home Screen.
- `BUSINESS_TIMEZONE` sets the zone sessions are offered in (9:00–18:00); clients see their own time.

## The Workshop (hidden by default)

The technical wing (AI tutoring, glossary, courses, articles, projects) is built but switched off. While off, `/` redirects to the spiritual home, `/workshop/**` returns 404, the wing switch and Workshop links disappear, tech booking (`?wing=tech`), tech services and tech courses are unavailable. Set `NEXT_PUBLIC_WORKSHOP_ENABLED=true` and redeploy to bring everything back. See `src/lib/features.ts`.

## Structure

- `src/app/(marketing)` — public pages (home, divination, cleansing, DreamWell, Grimoire, booking…)
- `src/app/client` — client Sanctuary (login/signup + guarded portal: appointments, readings, journal, settings)
- `src/app/admin` — admin login and panel (dashboard, appointments, clients, services)
- `src/app/api` — route handlers; every `/api/admin/*` route requires an admin session
- `src/lib` — auth, rate limiting, validation, booking-slot rules (`slots.ts`)
- `src/components/magic` — starfield backdrop, sigil, reveal and oracle-card animations
- `supabase/migrations` — SQL migrations, applied in order

## Database & security model

All database access happens server-side with the service-role key. Row-level security is enabled on every
table; private tables (clients, appointments, journal, accounts…) have **no** policies, and anon/authenticated
roles are revoked. Only `services`, published courses and Grimoire reference tables are publicly readable.

Booking rules: one practitioner, so no two live appointments may overlap (enforced by an exclusion constraint,
migration 007). Unpaid requests hold a slot for 48 hours, then expire.

## Admin phone app: notifications & badge

The Observatory (`/admin`) is an installable PWA. With the VAPID keys set (see `.env.example`) it can send web-push
notifications to the phone: a ping for each new booking request (text omits the client's name) and a morning agenda
around 8 AM (cron `/api/cron/admin-agenda`). Each device chooses which it wants on the Account page. The app icon shows
the number of requests awaiting payment (Badging API). iPhones need the app added to the home screen first (iOS 16.4+).
Subscriptions live in `admin_push_subscriptions` (migration 011; private, service-role only).

## Scheduled jobs

`vercel.json` runs `/api/cron/journal-retention` nightly (Bearer `CRON_SECRET`), removing journal entries older
than each client's chosen retention period. `/api/cron/admin-agenda` runs daily at 12:00 UTC (8 AM Eastern in summer,
7 AM in winter) and sends the admin morning agenda. `/api/cron/rate-limit-cleanup` clears expired rate-limit windows.

Rate limiting is shared across server instances: counters live in the `rate_limits` table (migration 025), updated by the
atomic `rate_limit_hit` function, and callers are stored as a keyed hash, never a raw IP. `rateLimit()` is async, so always
`await` it. If the database is unreachable it falls back to a per-instance in-memory counter and logs the error.

## Seeding reference data

`npm run seed:oracle` (with `.env.local` loaded) seeds the full tarot deck (22 Major + 56 Minor Arcana), the 24
Elder Futhark runes and the 64 I Ching hexagrams. Content lives in `src/data/` (`oracle.ts`, `minor-arcana.ts`,
`iching.ts`). The script is idempotent per row (matched on arcana/suit/number, rune name and hexagram number), so
it is safe to re-run and only inserts what is missing.

## Tests

`npm test` runs unit tests. `npm run build && npm run test:e2e` runs the end-to-end suite against a real database; use a dedicated test Supabase project (see `tests/e2e/README.md`). CI is in `.github/workflows/ci.yml`.
