# Engine

The engineering-robotics engine behind the Proving Ground and its planned editions (Into the Abyss, Beyond the Horizon).
See `docs/engine-plan.md`.

Rules for everything under `src/engine/`:

- No React, Next.js, DOM or three.js imports. The engine must run headless (tests, workers, a future desktop build).
- SI units everywhere: metres, kilograms, seconds, newtons, pascals, radians. Convert only at the edges (UI, briefings).
- Deterministic: the same inputs and seed give the same result. No `Math.random`, no wall-clock time.
- Every physical formula has a test against a known analytic result.
