# The Proving Ground: audit and proposed plan

Status: **approved.** Decisions: spike Rapier in Phase 2; Batch 1 as scoped below; free mission feed for the goal vector. **Batch 1 delivered** (see the bottom of this file).

## 1. Audit of what exists today

About 2,800 lines in total: engine `src/game/robotics/` (~1,800), UI `src/components/robotics/` (~750), tests (230, 71 passing).

| Area | Today | Verdict |
|---|---|---|
| Determinism | `rng.ts` (mulberry32), fixed `DT = 0.05`, seeded `generate()`, BFS solvability check, `runChallenge`/`stressTest` run headless | **Keep.** This is the right foundation for replay, certification and automated tests. |
| Robot model | A `Blueprint` with seven fixed slots (chassis, drive, motor, battery, cpu, sensors[], extras[]). Stats come from `statsOf`. Part behaviour is hard-coded per id in `DRIVE_PHYS` and `sim.ts` | **Replace** with a component graph. This is the biggest gap against the directive. |
| Physics | One 2D point-mass with differential drive: mass-based acceleration, battery drain, collision damage, belts, wind, water, stairs. No inertia, joints, tipping, buoyancy, lift, cargo | **Extend, then partly replace.** See the physics decision in section 4. |
| RoboScript | `script.ts`: lexer, parser, checker, interpreter. Variables, `if/else`, `mem.x`, built-in functions. **No loops, functions, arrays or vectors.** Cycle budget set by CPU (40 or 120). Sense names are gated by installed sensors, which is a good base | **Evolve.** The sandbox is already safe: it is an interpreter with no `eval` and no host access. |
| Hidden information | The controller only sees named `sense.*` values computed by the sim. The seed is not exposed to it. The briefing shows hazard kinds, never positions | **Keep the principle.** Strengthen it with an automated leak test. |
| World | Procedural 48x24 arenas: rocks, pits, floods, belts, shutters, drones, rollers, crushers, sweepers, wind, multi-floor stairs and elevator. Contract (`GenConfig`) is separate from generation, and generation from the time-based hazard functions | **Keep the layering.** The directive's three layers already exist in embryo. |
| Rendering | three.js nano-voxel scenes (`voxel.ts`, `voxel-scene.tsx`): workbench plus 3D replay (floors, stairs, elevator). Rendering reads simulation output frames, so it does not define state | **Keep.** Needs greedy meshing, LOD and graphics-quality settings. |
| UI shell | One React component inside a normal webpage at `/workshop/play/robotics`, with the site sidebar, header and page scroll. State lives in that one component. Only draft persistence is `localStorage` | **Rebuild as a game shell** (section 3). |
| Runtime | Simulation runs synchronously on the main thread. No Web Worker. Replay is precomputed frames | **Move to a worker** before the sim gets heavier. |
| PWA | `app.webmanifest` and `sw.js` exist for the site | **Reuse.** The game can be installable as part of it. |
| Library or economy | None. No blueprint library, no saved controllers, no progress | **New**, local-first. |

Existing constraints I will keep: copy-and-paste only (no built-in LLM), the "Copy the rules for your AI" text holds only general rules and language structure, maps are never shown before a run, workshop features stay behind `NEXT_PUBLIC_WORKSHOP_ENABLED`, and Cash App / Stripe settings are untouched.

## 2. What the directive adds that the engine cannot do today

1. A component graph with mounts, joints and electrical/data wiring (today: 7 fixed slots).
2. Rigid-body dynamics in 3D: inertia, tipping, joints, buoyancy, lift/thrust, cargo coupling.
3. Manipulation and cargo as physical objects, verified by state rather than by entering a zone.
4. Multiple robots: nested blueprints, docking, communication with range/latency/bandwidth.
5. Perception that can be mapped: per-sensor fields of view, memory hardware, Blind Mode.
6. RoboScript with loops (bounded), functions, arrays, vectors, component addressing, and APIs derived from installed hardware.
7. Certification trials with frozen blueprints and independently measured results.
8. A fullscreen game shell, scene flow, debrief, replay and telemetry export.
9. A future MCP server with approval gates enforced server-side.

Honest size estimate: this is several months of focused work for a team, not one pass. The phases below are sized to be shippable and testable one at a time, and the existing game keeps working throughout.

## 3. Proposed architecture

```
src/game/proving-ground/
  core/        session store (one authoritative state), event bus, persistence (IndexedDB, local-first)
  components/  data-driven registry: component definitions + reusable behaviours
               (mechanical, electrical, perception, comms, manipulation, buoyancy, lift)
  blueprint/   graph model (parts, mounts, joints, wires), validation, import/export text format,
               adapter from today's 7-slot blueprint so existing designs and tests still load
  sim/         fixed-step deterministic engine, runs in a Web Worker; headless in tests and certification
  world/       contract -> generator -> dynamic environment (the existing three layers, formalised)
  script/      RoboScript v2 (compiler + VM), hardware-derived API surface, cycle and memory budgets
  mission/     objectives, staged missions, verification from real state (cargo, delivery)
  telemetry/   event log, frame recorder, replay, debrief report export
  mcp/         later: server with permission gates
src/components/proving-ground/
  shell/       fullscreen game shell, scene router, transitions, settings, fullscreen API
  scenes/      MainMenu, MissionControl, Workshop, IntelligenceLab, TestingLab, Launch, Arena, Debrief
  render/      voxel renderer (instanced, greedy-meshed), quality tiers, cameras
```

Rules: rendering reads sim state and never writes it; graphics quality never changes sim results (tested by running the same seed at every quality tier); the controller only receives values produced by sensors it has; one session store feeds all scenes, so the blueprint and controller are entered once.

**Route.** The game moves to a dedicated fullscreen route (for example `/play`) outside the site sidebar frame, installable as a PWA, with no page scroll during play. The existing `/workshop/play/robotics` page stays as is until the new shell can do everything it does, then redirects.

## 4. Decisions I need from you

1. **Physics engine.** The directive needs tipping, joints, buoyancy, flight and cargo. A hand-written engine for all of that is the biggest single risk. My recommendation is to spike the Rapier physics library (WebAssembly, deterministic build) in Phase 2 and compare it with extending the current model. Cost: about 1 MB of WASM, one new dependency, careful cross-browser determinism testing. If you prefer zero new dependencies, the alternative is a simplified articulated-vehicle model that I write myself, which is less general.
2. **Goal vector.** The directive says the robot always knows the objective's relative position. Today the beacon is a purchasable sensor. I suggest a free mission feed with bearing/distance to the current objective only, and keeping the beacon as a better, longer-range, noise-free option.
3. **Existing challenges.** I suggest converting all 11 into campaign missions on the new engine only after parity tests pass, not rewriting them in place.
4. **Scope of Batch 1** (below).
5. **Skill and agents.** The "Idea to MVP" skill is not available in this environment. I will do the planning, architecture review and security review myself with general subagents (Explore, Plan, general-purpose) unless you can enable it.

## 5. Roadmap

Follows your phase order, with two changes: the engine move (worker, store, registry) happens first because everything depends on it, and the physics decision gates Phase 3.

- **Phase 1: Unified game experience.** Batch 1 below, then main menu, mission control, launch and debrief scenes on the existing engine.
- **Phase 2: Component registry and graph workshop.** Registry, blueprint graph, mounts and snapping, symmetry, undo/redo, engineering diagnostics (centre of mass, power, clearance). Physics spike and decision.
- **Phase 3: Mechanical and environmental systems.** Joints, manipulation, cargo, trailers, couplers, buttons, doors, elevators as reusable machines.
- **Phase 4: Intelligence and perception.** RoboScript v2 (bounded loops, functions, arrays, vectors), hardware-derived APIs, memory, mapping, Blind Mode.
- **Phase 5: Multi-robot.** Nested blueprints, deployment, docking, comms, shared perception.
- **Phase 6: Advanced challenges.** Aerial, marine, hybrid, multi-stage missions, optional equipment, transfer and certification trials.
- **Phase 7: Advanced intelligence.** MCP server with approval gates, neural controllers, benchmarking.

### Batch 1 (proposed first deliverable)

Goal: the game *feels* like one application, with no change to the physics.

1. Dedicated fullscreen route and shell (no page scroll, fullscreen toggle, back-to-site control, flag-gated).
2. One session store holding blueprint, controller, selected mission, last run; `localStorage` now, IndexedDB later.
3. Scene router: Main Menu, Mission Control, Workshop (existing 3D workbench), Intelligence Lab (existing editor), Arena (existing 3D replay), Debrief (existing results), with transitions and a launch sequence.
4. Arena as a fullscreen viewport with collapsible instrument overlays and camera modes (follow, orbit, top-down, isometric).
5. Simulation moved into a Web Worker behind the same `runChallenge` interface; unit tests unchanged.
6. Graphics quality setting (affects rendering only) plus a test that results are identical across tiers.
7. Touch and mobile layouts for each scene, checked on phone and tablet viewports.
8. Tests: the 71 existing tests stay green; new tests for the session store, scene flow, worker parity and a hidden-information leak check.

Not in Batch 1: new components, new physics, RoboScript changes, multi-robot, MCP.

## 6. Risks

| Risk | Mitigation |
|---|---|
| Scope is far larger than one pass | Ship phase by phase; each batch keeps the current game working |
| Physics determinism across browsers and the WASM option | Fixed step, seeded, spike with cross-browser replay tests before committing |
| Performance on phones with 3D, worker and WASM | Written budgets (frame time, memory, sim steps per second), quality tiers, test on low-end emulation before making compatibility claims |
| Hidden-state leaks into controllers | Controller sees only sensor-derived values; add a test that scans controller inputs for hidden fields; seeds never passed to the VM |
| Sandbox escape through RoboScript v2 | Keep the interpreter (no `eval`, no host objects); hard caps on loops, memory and recursion; fuzz tests |
| UI complexity overwhelming newcomers | Guided "first robot" flow and progressive disclosure of advanced panels |
| Balance regressions when engines change | Keep the win-rate harness and starter-robot tests as a parity gate |
| MCP approval gates bypassed by prompting | Enforce in the server permission layer with a signed approval token from the human UI |

## 7. Dependencies

Likely new: a physics engine (decision 1), IndexedDB wrapper (small), nothing for the shell. `three` is already present. No new paid services or accounts.

## 8. Batch 1 delivery notes

Delivered: fullscreen route `/proving-ground` (flag-gated, no site chrome), one session store shared by all scenes, scene flow (menu, mission, workshop, laboratory, library, launch, arena, debrief), simulation in a Web Worker with main-thread fallback, graphics tiers that cannot reach the simulation (tested), touch/phone layouts with a bottom scene dock, debrief metrics and timeline replay, local blueprint library. 81 tests pass.

Found and fixed along the way: RoboScript resolved names like `constructor` and `toString` through JavaScript's built-in object lookups; those names are now reserved and lookups use own-property checks.

Not yet done from the Batch 1 list: PWA install prompt specific to the game route (the site manifest already applies), measured performance budgets and low-end device testing (needed before any compatibility claim), IndexedDB (localStorage is used for now), a guided first-robot flow. The Sandbox, Engineering Academy, Certification Trials and Research Laboratory tiles are placeholders marked "Opening in time."
