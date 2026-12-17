# Proving Ground audit (2026-12-17)

## What exists

| Area | Where | Custom or library |
| --- | --- | --- |
| Simulation (physics, hazards, scoring), deterministic per seed | `src/game/robotics/sim.ts` | Custom |
| Procedural world generator (single and multi-floor, machines) | `src/game/robotics/world.ts` | Custom |
| RoboScript language: parser, metered interpreter | `src/game/robotics/script.ts` | Custom |
| Arduino C++ subset translator | `src/game/proving-ground/controller/cpp.ts` | Custom |
| Parts catalogue and stats | `src/game/robotics/parts.ts` | Custom |
| Procedural geometry (meshes, sculpting, terrain, props) | `src/game/geometry/` | Custom |
| 3D drawing of the arena and the workshop | `src/components/robotics/voxel-scene.tsx`, `src/components/proving-ground/assembly-view.tsx` | **three.js** (the only third-party engine code) |
| Simulation worker and protocol | `src/game/proving-ground/{sim-client,sim.worker,protocol}.ts` | Custom |
| Scenes and session store | `src/components/proving-ground/`, `src/game/proving-ground/session.ts` | Custom (React UI) |
| Curriculum: 10 courses, 200 challenges | `src/game/proving-ground/curriculum/` | Custom |
| Challenge Editor (new) | `src/game/robotics/custom.ts`, `src/components/proving-ground/editor-scene.tsx`, `src/game/proving-ground/map-preview.ts` | Custom (canvas 2D) |

## Procedural generation

- **Every mission and every curriculum challenge is already procedurally generated.** A challenge is a recipe (`GenConfig`: hazard kinds and count ranges, floors, machines), and each launch draws a new seed (`game.tsx`, `newSeed`). Briefings list kinds and counts, never positions (tested).
- Fixed seeds are used only where repeatability is the point: Certification Trials (listed, not secret) and the Debrief's "Same map again".
- Player-made challenges now use the same generator (see Challenge Editor below).

## Findings and fixes in this pass

1. **Fixed: wrong briefings on 40+ curriculum challenges.** The curriculum's briefing writer did not know about crushers, sweepers, rolling boulders, wind, doors, crates or multiple floors, so maps containing only crushers or sweepers (Courses 6, 7, 9 and 10) told the player "Nothing in the way: open ground". The writer is now shared (`src/game/robotics/intel.ts`), covers every kind, and a test checks every curriculum challenge.
2. **Generator fallback.** When a recipe is too crowded to guarantee a route after 60 attempts, `generate` shrinks it, and in the end returns an empty map. This is silent in play. The editor now warns when a sample map holds fewer hazards than the recipe's minimum. A future fix could surface it in the run's event log.
3. **Part pickers ignore a challenge's allowed-parts list.** The simulator refuses a banned part at launch with a clear message, and the mission screen lists the allowed parts, but the Workshop still offers every part. Worth filtering there next.
4. **Courses 9 and 10 reuse Course 7's scenarios** (measured hazard and budget mixes) with new stories. Honest, tested, but repetitive. New mechanics (sensor noise you can see, cycle budgets, brown-outs) would make them distinct.
5. **Live but hidden.** All 10 curriculum courses are seeded and published, but the lesson cards and the game stay hidden until `NEXT_PUBLIC_WORKSHOP_ENABLED` is set in Vercel and the branch is merged.
6. **Not measured:** phone performance, the flag-off production build since Phase 1, accessibility of the 3D scenes beyond keyboard focus.

## Challenge Editor (built in this pass)

- Choose floors (1 to 3, stairs and elevator), a door with a button, a crate to deliver, 0 to 4 checkpoints, a least/most count for each of the ten hazard kinds, the clock, the cost and mass budget, which parts are allowed in each slot, required equipment, and Blind Mode.
- A top-down example map is drawn from the recipe with a canvas 2D renderer written for this. "Another example" rolls a new seed. Players never see a map in advance.
- "Test my current robot ×10" runs Stress on fresh maps in the worker.
- The recipe is stored inside the challenge id (`custom~` + base64url JSON), so a custom challenge needs no database: it is saved on the device, works everywhere a challenge id is used (Mission, Arena, Debrief, Stress, lesson-style links) and can be shared as a link. Decoded recipes are untrusted and clamped (tested).
- Not built: a public gallery of shared challenges, ratings, server storage, or moderation. Those need a database table and are a separate decision.
