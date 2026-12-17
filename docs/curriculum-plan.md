# Proving Ground curriculum: 10 courses, 100 lessons, 200 challenges

Status: PLAN plus a data outline (`src/game/proving-ground/curriculum/outline.ts`). No lesson prose is written and almost
no new challenge is built. Titles and goals are drafts for the author to edit.

## Shape
- 10 courses, beginner to expert. Each has 10 taught lessons; each lesson has one **guided challenge** that practises exactly
  that lesson (100 total), and each course has 10 **practice challenges** that are never taught (100 total).
- Thread: the learner works with an LLM by copy-and-paste (the site has no built-in model). Course 1 = how to talk to it at
  all; course 10 = specifying, testing, reviewing and owning decisions like an engineer.
- Outline: 1 First Words · 2 Clear Instructions · 3 Reading the Machine · 4 The Iteration Loop · 5 Sensing the World ·
  6 Budgets and Trade-offs · 7 Designs That Survive · 8 Teams of Machines · 9 From Code to Hardware · 10 Thinking Like an Engineer.

## What exists today
- 15 missions (`robotics/briefing.ts`); 13 are reused as guided challenges in the outline. 187 challenges are still to be built.
- Courses live in Supabase (`courses`, `lessons`, quizzes, progress), seeded from `src/data/course-seeds-*.ts`; the lesson
  page renders markdown. Nothing links a lesson to a mission. The 15 missions are hard from the start (pits, floods, drones),
  so there is no gentle on-ramp for course 1.

## Architecture (proposed)
1. **Challenge ladder**: add `curriculum/ladder.ts` that derives challenges from a difficulty number (hazard counts, limit,
   budget, sensors allowed, Blind Mode) plus a short hand-written story. Easier tiers need a new gentle generator setting
   (open field, few rocks, no hazards) because today's minimum is already hazardous.
2. **Solvability gate**: every challenge needs a reference blueprint that wins it under budget, enforced by a test. This is
   the real quality bar; without it a "challenge" can be impossible. Difficulty is then measured (win rate of reference
   designs and of deliberately naive ones across seeds), not guessed.
3. **Lesson link**: each lesson gets a "Try it in the Proving Ground" card that deep-links to its challenge with a lesson
   context (`?challenge=..&course=..&lesson=..`); the Proving Ground shows a "Back to the lesson" chip.
4. **Progress**: phase A keeps results local (as certificates are today). Phase B re-runs the deterministic simulator on the
   server from a submitted blueprint, so a lesson's challenge can be marked complete without trusting the browser.
   This needs a table (`challenge_runs`) and a rate limit; it is a migration for you to approve.
5. **Courses in the database**: seed each course through the existing seed scripts (idempotent by slug), wing `tech`, with
   the existing quiz mechanism for lesson checks. Practice challenges unlock after the course's lessons are finished.
6. **Tests**: structure test (done), solvability test per built challenge, and a Blind Mode test that no briefing leaks maps.

## Phases
- A (next): gentle generator tier, ladder file, reference solutions and solvability tests for Course 1; lesson-link card;
  write Course 1's ten lessons and publish it behind the Workshop flag.
- B: courses 2-4 content and challenges; server-verified completion.
- C: courses 5-8 (uses sensors, Blind Mode, scout, cargo, multi-stage already built).
- D: courses 9-10 (Arduino C++ and export exist; hardware lessons must say plainly nothing was physically verified unless it was).
- Each course ships only when all 20 of its challenges pass the solvability gate.

## Decisions needed from the author
1. Lesson prose: should I draft all lessons for your edit (large; one course per batch), or outline only?
2. Server-verified completion (migration + rate limit) versus local-only progress at first?
3. Pricing: are these free, or paid (the Stripe flow exists, still OFF)?
4. Should the existing AI Foundations course stay as a separate primer, or be folded in as a prerequisite to Course 1?
5. Names: the 100 challenge names in the outline are placeholders.

## Honest limits
- The simulator is a 2D point-mass model; lessons about hardware teach concepts, not proven physical results.
- Difficulty ordering is a design intent until measured by the calibration step above.
- The LLM learning outcomes are claims about habits, not measured learning gains.

## Phase A delivery notes (Course 1 challenges and lesson links) — BUILT, lesson text NOT written
- `GenConfig.align`: start and goal share a height (gentlest lessons). Existing missions unchanged (same random draws).
- `curriculum/ladder.ts`: 9 guided + 10 practice challenges for Course 1 (step 9 reuses Tidal Crossing). Same simulator, rules and Blind Mode as every mission; briefings are generated from the settings and list kinds and counts only. Found by id via `getChallenge`, not listed as free-play missions.
- Reference solutions live in `tests/fixtures/references.ts`, not `src/`, so they never reach the browser.
- Tests: every Course 1 challenge is won by a reference robot on >=60% of 20 maps within its budget; a straight-driving robot wins <=50% of the non-aligned ones; no briefing leaks a position.
- Honest finding: the simulator is forgiving. Pits are the only hazard that stops a simple "steer at the goal" robot, and even then it wins ~70-80%. Course 1 is therefore easy by design; later courses will need the harder hazards (belts, shutters, crushers, drones) and tighter budgets to separate good prompting from lucky runs. Difficulty ordering inside Course 1 is intent plus these win rates, not a learner study.
- Lesson link: `curriculum/links.ts` maps a lesson position to its built challenge. With the Workshop flag on, the lesson page shows a "Practise this lesson" card; the Proving Ground opens that challenge from `?challenge=&course=&lesson=` (known ids and slug-shaped strings only) and shows a "Back to the lesson" button. Checked in a browser for the Proving Ground side; the lesson-page card itself was not exercised (needs a signed-in enrolled account and seeded course).
- NOT built: Course 1 lesson text, seeding the course into Supabase, server-verified completion, practice-unlock rule, Courses 2 to 10 challenges.

## Course 1 lesson drafts — WRITTEN AS A DRAFT, not seeded
- `src/data/course-seeds-first-words.ts`: ten short lessons (about 250 words each), each ending with a "Try it in the Proving Ground" section naming its challenge; a test checks titles match the outline and each lesson names the challenge it links to, and that no product names appear.
- `scripts/seed-first-words.mjs` seeds the course UNPUBLISHED unless `PUBLISH=1`. It has NOT been run: the live database has no First Words course yet.
- Draft quality: these are first drafts for the author to rewrite in their own voice. They have no quizzes (completion is "Mark lesson complete"); no learner has tried them. Lesson 1 introduces the whole loop early because its challenge needs it; lesson 4 then covers it in detail.

## Course 2 (Clear Instructions): challenges and lesson drafts — BUILT, not seeded
- 9 guided + 10 practice challenges in `curriculum/ladder.ts` (step 10 reuses Shifting Vault); draft lessons in `src/data/course-seeds-clear-instructions.ts`; unpublished seed script `scripts/seed-clear-instructions.mjs` (not run).
- Measured design lever: in this simulator hazards barely separate designs, but the clock does. A winning run takes about 11 s, and motor size moves that by seconds, so Course 2 uses short clocks (12 to 22 s) and tight budgets. A test proves Pick a Winner (12 s) is lost by the smallest build and won by a large motor (>=80%). All 19 new challenges are won by a reference robot on >=60% of 20 maps.
- Limits: reference robots are mine, not learners'. "Winnable" means a simple program can win, not that a beginner will. No lesson has been tried by a person.
- Consequence for later courses: hazard-based difficulty needs the simulator's belts, shutters, crushers and drones to be genuinely threatening, or later courses will rely on time and budget alone. That should be examined before Course 5.

## Course 3 (Reading the Machine): "given robot" challenges and lesson drafts — BUILT, not seeded
- New mechanic: `Challenge.given` supplies a robot "written by an assistant" with a flaw (wrong sign, missing sensor, over budget, dead code, inverted condition, wrong units, a final `drive()` that overrides the rest, a thrifty build that misses a short clock). The mission screen shows it with "Load it into the workshop" and "Copy it for my AI". The flawed robots are the puzzles; they are not solutions.
- 9 guided (step 9 is the existing Gauntlet) + 10 practice, in `curriculum/ladder.ts`; minimal repairs live only in `tests/fixtures/references.ts`.
- Gate (tested): each flawed robot either will not start (compile or budget error) or wins <=40% of 20 maps as supplied, and its minimal repair wins >=60% within budget. Several flaws first turned out not to fail (a robot that ignores pits still survives about 75% of the time; a dead "avoid boulders" branch does not matter on sparse maps), so the flaws were changed until they genuinely failed. That again shows the simulator is forgiving; the flaws that bite are steering, speed, budget and compile errors.
- Draft lessons: `src/data/course-seeds-reading-the-machine.ts`, unpublished seed script `scripts/seed-reading-the-machine.mjs` (not run). Browser check: loaded a supplied robot on the mission screen, launched it and watched it run, no console errors.
- Limits: the lesson text claims about assistants (fluent but sometimes wrong; self-review is imperfect; agreement between two assistants is a hint, not proof) are general and hedged, not measured here. No learner has tried the course.

## Courses 4 (The Iteration Loop) and 5 (Sensing the World) — BUILT, lesson text DRAFT, not seeded
- Earlier I suspected hazards were too weak to separate designs. A measurement of every hazard type (20 maps each, steering-only robots) refines that: **crushers and sweepers** (steering-only light hull wins ~30%, armoured hull ~90%), **three tide channels** (45%, with flotation ~100%) and **several pits** genuinely separate designs. Boulders, drones, belts, shutters, wind and rolling boulders barely do. Courses 4 and 5 are built on the hazards that bite.
- Pits turned out to be a sensing test: a robot that reads the ground scanner and backs away/spins in place when a pit is ahead wins ~85% of pit-heavy maps; steering-only wins ~25 to 60%. (A "brake and reverse" variant helps much less: how you react matters, and Course 5 can teach that.)
- New mechanics: `Challenge.target` (clear N of 10 with Stress ×10; shown on the mission screen and in the stress banner as "target met / not yet") and `Challenge.blind` (switches Blind Mode on when chosen; the learner can turn it off).
- Course 4: 8 guided new + Rolling Thunder and Crusher Corridor (existing), 10 practice. Every challenge supplies "version 1" (wins 10 to 60% as given) and a minimal repair (fixtures) whose win rate covers the target. Targets were set from the repair's measured rate.
- Course 5: 8 guided new + Gale Ridge (existing, wind; its difficulty is NOT calibrated here), 10 practice. Tests: a steering-only robot wins <=65% and a ground-sensing reference wins >=65% on each; Blind Mode on for Blind Crossing and three practice challenges.
- Browser check: Stress ×10 on a supplied version-1 robot showed "7 of 10 … target is 8, not yet"; Blind Crossing opens with Blind Mode checked; no console errors.
- Limits: a single reference solution per challenge (spin-on-pit, armour, flotation) is mine; cleverer solutions may exist. Stress ×10 is only ten maps, so the target can be missed or met by chance (a repair at 85% reaches 8 of 10 about 82% of the time). Existing missions used as steps (Rolling Thunder, Crusher Corridor, Gale Ridge) were not re-calibrated. Many Course 5 challenges are pit-based because pits are the one hazard that rewards sensing; that is repetitive, and later sensor types (radar, lidar, gyro, odometer) have no hazard here that needs them yet.

## Courses 6 (Budgets and Trade-offs) and 7 (Designs That Survive) — BUILT, lesson text DRAFT, not seeded
- Calibration method: a sweep of 120 designs (5 hulls x 3 motors x 2 batteries x pit scanner on/off x flotation on/off) over 16 hazard configurations, 12 maps each, stored time-to-goal so any clock and budget could be queried afterwards. Budgets and clocks for the challenges were chosen from it.
- Measured trade-offs in THIS simulator (not real robots): armour cuts crusher and sweeper losses but slows the robot; a bigger motor buys speed for cost and mass; flotation and a ground scanner are cheap and decisive where their hazard exists; a bigger battery is nearly pure penalty (extra mass; no run drains a small one). The heavy hull with a large motor turned out to be a strong all-rounder, better than armoured hulls on short clocks.
- Course 6: 8 new guided (Skyline Run and Vault Run existing), 10 practice, no supplied robot. Tests: at least one design (usually two different ones) listed in fixtures fits and wins >=60%, "buy everything" (armoured, large motor, scanner, flotation) never fits the budget, and a straight-driving robot loses.
- Course 7: 7 new guided + Field Certificate (the existing Trials scene, no mission) + Proving Finals (existing), 10 practice. Each supplies a "version 1" that wins <=60% and a robust repair that wins 80 to 100% within budget; target 8 of 10. The repair's win rate covers the target; the three weakest repairs (95%) were replaced after the first calibration.
- Limits: designs are drawn from a fixed menu (my sweep), so cleverer programs or part mixes may do better or break the budgets; budgets were calibrated with 12 maps and verified with 20, not on any learner. Skyline Run, Vault Run, Proving Finals and the certificates were not re-calibrated. The statement that a heavy hull with a large motor is a strong all-rounder is for these hazards and these budgets only.

## Course 8: Teams of Machines (built, DRAFT)

**Built:** 7 new guided challenges plus Scout Ahead, Cargo Run and Lift Lobby (existing), 10 practice challenges, 10 lesson drafts (`src/data/course-seeds-teams.ts`, unpublished; `scripts/seed-teams.mjs` not run). New `Challenge.requires` (extras that must be fitted, enforced in the simulator, with a "Required equipment" box on the mission screen) and a world `align` option.

**Calibration (this simulator only):** reference teams win 14–20 of 20 maps within budget. Given robots (wrong channels, waits-for-news, scout steering the wrong way, wrong hand-off channels, dead radio) win 0–2 of 20; their listed repairs win 16–18, above the target of 7 of 10.

**Finding:** channel reads return the last value sent, so a silent scout leaves an old position. The repair needs a time limit on what the robot trusts as well as a fallback. This is taught in "Lost contact".

**Not built / limits:** reference solutions live only in `tests/fixtures/`. Browser checks of the Course 8 screens, the lesson-page cards and the flag-off build have not been re-run. No phone performance measured. Nothing is seeded or published.

## Courses 9 (From Code to Hardware) and 10 (Thinking Like an Engineer With Your LLM): built, DRAFT

**Built:** 10 guided and 10 practice challenges each, and 20 lesson drafts (`course-seeds-hardware.ts`, `course-seeds-engineer.ts`).

**Honest limits:** the challenges are simulator challenges. They reuse the Course 7 scenarios (the hazard and budget combinations measured to separate designs) with new stories; each supplies a "Version 1" that fails across maps, with a repair proved by tests. The hardware teaching (pins, units, safety, readiness, bench tests, honest reporting) is in the lessons, not the simulator; no new simulator mechanic was added. No board, Arduino toolchain or robot has been used, and the lessons say so. Course 10's capstone is a self-checked write-up the app does not grade.
