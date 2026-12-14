# End-to-end tests

These drive the real built site over HTTP against a real Supabase database: Codex, sharing, course quizzes,
the shared rate limiter, account deletion, the Stripe webhook and public pages.

```
npm run build
npm run test:e2e
```

`run.mjs` starts `next start` on port 3190 (with Stripe in test mode using a fake key), runs the suites, and
stops only its own server. Set `E2E_BASE_URL` to test an already-running site instead.

Required environment (from `.env.local`, or CI secrets): `NEXT_PUBLIC_SUPABASE_URL`,
`NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `JWT_SECRET`, `ADMIN_JWT_SECRET`.

**Use a dedicated test Supabase project.** Apply `supabase/migrations/*` and run
`node scripts/seed-divination-courses.mjs` there. The tests create and delete their own rows, but they refuse
to run against the production project unless `E2E_ALLOW_PRODUCTION=yes` is set.

In CI (`.github/workflows/ci.yml`) the `e2e` job runs only when the repository secrets
`E2E_SUPABASE_URL`, `E2E_SUPABASE_ANON_KEY` and `E2E_SUPABASE_SERVICE_ROLE_KEY` exist.
Browser (Playwright) UI checks are not part of this suite.
