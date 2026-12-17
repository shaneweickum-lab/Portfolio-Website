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

## Phase 2 delivery notes (modular build workshop and physics spike)

**Built**
- `src/game/proving-ground/blueprint/registry.ts`: a data-driven component registry (frames, structure, drives, motors, batteries, computers, sensors, extras). Every classic catalogue part is generated into it with a footprint, mass, cost, material and behaviour labels; five new structural parts (two beams, armour plate, bracket, cargo platform) have no classic equivalent.
- `blueprint/graph.ts`: the robot graph. Parts sit on a 16×8×15 grid with quarter-turn rotation. Rules: one frame (the root), no overlaps, every part must touch the robot, floating parts are dropped when their support is removed. Operations are immutable (place, remove, move, move-group, rotate, mirror), so undo and redo are just a stack of graphs. A text format (`modular-v1`) copies and pastes.
- Adapters: `graphToBlueprint` turns a valid graph into the classic blueprint (first part of each kind fills its slot; extras such as a second battery, extra motors and armour travel as `Blueprint.mods`, which `statsOf` adds in). `blueprintToGraph` lays a classic robot out as a tidy starting graph. A graph robot runs on the existing simulation unchanged (tested: same outcome, frames and score as its classic twin). Classic builds are untouched (`mods` is absent).
- Workshop UI: a "Modular build" tab beside "Quick build" with a palette, a layer-by-layer placement grid with a ghost preview, a 3D view (centre of mass and centre of drive marked), rotate, mirror, delete, move, shift-click multi-select, undo/redo and keyboard shortcuts, plus a diagnostics panel and copy/paste.
- Launch is blocked, with reasons, while a modular build is not a valid robot.

**Honest limits**
- The simulation still treats the robot as one 2D point mass. Mass, cost, hit points, thrust, battery capacity and drive kind from the graph are all used; centre of mass, balance, frame rating and clearance are **diagnostics only**, labelled so in the panel. Cargo is not simulated.
- Mixed drive kinds are rejected. Wiring, joints, snapping to named mount points and sensor field-of-view are not built (Phase 3).
- Library saves hold the classic blueprint only; a modular build is kept in the session and copied through its own text box.
- Undo history is per visit to the workshop.

**Rapier spike (physics decision)**
- `@dimforge/rapier3d-compat` 0.21.0 installs through the proxy. The package is about 15 MB unpacked on disk; the WASM is 3.1 MB raw and 1.17 MB gzipped. It was **not** added to the app: it lives only in the scratch test.
- Test: 40 randomly placed boxes dropped onto a plane, 600 fixed steps at 60 Hz, state hashed (FNV over the raw float bits) every 30 steps. Same seed five times in Node: identical. Different seed: different. The same hashes came out of Node (V8) and headless Chromium 158 on the same machine. Speed: roughly 60 ms per 600-step, 40-body run.
- **Not tested:** Firefox, Safari and mobile browsers (only Chromium is available in this environment), other CPU architectures (ARM), and joints, motors or wheels, which is what the game would really use. WASM floating point is specified to be deterministic apart from NaN payloads, and Rapier ships an enhanced-determinism build, but the claim cannot be made for Safari or ARM until it has run there.
- **Recommendation:** adopt Rapier for Phase 3 behind the existing worker protocol, and add a cross-browser determinism check (hash of a fixed scenario) to a manual QA step on Safari, Firefox and an Android phone before relying on seeded replays being identical everywhere. Until then every replay stores its recorded frames, so a mismatch cannot corrupt a debrief. Ship the WASM only in the game route (it is lazy-loaded in the worker), keeping the rest of the site free of it.

## Phase 3 delivery notes (machines and cargo)

**Decision: Rapier is not adopted yet.** The Phase 2 spike showed Rapier is deterministic where it was tested, but swapping the engine would rewrite the 13 tuned challenges and weaken the guarantee that the same blueprint and seed replay identically on every browser. Phase 3 therefore adds machines to the existing deterministic engine. Rapier stays the plan for true rigid-body mechanics (joints, trailers, tipping) once it has been run on Safari, Firefox and a phone.

**Built**
- **Button-and-door machine** (`Gate`): a wall across the arena with one doorway. A floor button opens the door for 14 s (pressing again restarts the timer); the door never closes on a robot standing in the doorway. The world generator clears boulders and pits from the button and doorway, keeps the wall out of hazard columns, and keeps start and goal on opposite sides.
- **Cargo**: a crate near the start. New **Grabber** extra, and RobotScript `grab()` and `release()` (no arguments; the last call in a tick wins). A grab works only with a grabber fitted and a crate within 2.2 units ahead; carrying adds 5 mass (slower acceleration and top speed); a crate put down in a pit is lost. On cargo maps the goal only counts with the crate inside the zone.
- **Cargo and switch scanner** sensor: bearing and distance to the crate, the button and the door, whether you are carrying, and whether the door is open.
- Two challenges: **Vault Run** (gate) and **Cargo Run** (cargo plus gate, one drone). Both render in 2D and 3D (door lowers when open, crate rides on the robot) and the Arena banner says "Deliver the crate".
- Tests: generation invariants over 80 maps, determinism, a scripted bot that wins both challenges (and proves the shut door cannot be bypassed: every win presses the button first), no win without the crate, grab() without a grabber does nothing.

**Not built (still in the plan)**
- Joints, arms and articulated manipulators; trailers and couplers; doors or elevators wired from the workshop; wiring and mount points; cargo as physical bodies (the crate is a carried point, not a rigid body); stacking or multiple crates; a button held down by a crate.
- The Modular workshop can place the grabber and scanner (they come from the registry) but centre of mass still does not affect the simulation.

## Phase 4 delivery notes (RoboScript v2 and Blind Mode)

**Built**
- **Bounded loops:** `for i in 0..8 { ... }`. Start and end must be whole numbers written out, at most 16 passes, nested at most 2 deep. There is still no `while`. The per-tick cycle budget still cuts off a program that does too much, so every tick finishes.
- **Functions:** `function name(a, b) { ... return x; }` at the top level. Up to 8 functions, 4 parameters each, private variables, and no recursion (direct or through other functions) is checked before the run.
- **Arrays:** `array name[8];` (1 to 32 numbers). Read `name[i]`, write `name[i] = v;`. They persist between ticks like `mem`. Out-of-range reads give 0 and writes do nothing.
- **Memory limit by hardware:** named `mem` values plus array cells must fit the computer: basic 16, fast 64. A program over the limit fails at compile time with the count.
- **Hardware-derived API:** `grab()` and `release()` are compile errors without a grabber, as `sense.*` already is without the sensor. The in-game reference and the editor's hint list update accordingly.
- **Blind Mode:** a Mission Control switch (saved with the session). The Arena hides the map while the robot runs and shows the instruments and event log; the map can be revealed once the run ends. It does not change the simulation or the score.
- The sandbox rules are unchanged: reserved JavaScript names are rejected for variables, functions and arrays, and lookups use own-property checks.
- v1 programs run exactly as before (tested).

**Not built**
- Vectors and local arrays, strings, `while`, early `break`, and user-defined sensor fusion helpers beyond what the language can express.
- Mapping and SLAM-style primitives; perception beyond the existing sensors (no field-of-view or occlusion model yet).
- Blind Mode as a separate mode with its own score or a harder generator; today it only hides the replay.
- Memory limits are per computer type, not per chip in a modular build.

## Phase 5 delivery notes (scout, comms and shared perception)

**Built (a deliberately small multi-robot step)**
- **Scout bay** extra (cost 18, mass 5). `deploy()` launches a small flying scout from the robot's position; `dock()` recovers and recharges it when it is within 2.5 units. The scout flies over everything (no terrain or hazard can hurt it), moves 4 units per second, and has 45 energy: it stops and is marked lost when that runs out, and can still be docked later.
- **A second program.** The scout runs its own RoboScript (own memory of 8 cells, 40 cycles a tick) with `drive`, `send`, `recv`, and its own readings: `x`, `y`, `heading`, `goal_bearing`, `goal_dist`, `pit_*`, `rock_*` (nearest within 12 units), `home_bearing`, `home_dist`, `t`, `battery`. It appears as a "Scout program" box in the Laboratory, is compiled and checked separately (errors are labelled "Scout, line N"), and travels in the copy-and-paste blueprint text under a `scout program:` heading.
- **Comms.** Four numeric channels each way via `send(channel, value)` and `recv(channel)`. Messages arrive one tick later and only while the scout is flying within 25 units; out of range, `recv` reads 0. Tests cover the latency and the range cutoff.
- **Hardware-derived API:** `deploy`, `dock`, `send` and `recv` are compile errors without a scout bay; the scout cannot call `deploy` or `dock`.
- **Shared perception, proven:** a robot with no beacon (GPS, gyro and a rangefinder only) follows its scout, which does have the goal bearing, and reaches the goal; the same robot with a silent scout does markedly worse. This is checked in a test.
- Replays show the scout (2D marker and link line; a small quad-rotor in 3D). Robots without a bay produce identical runs and frames to before.
- New challenge **Scout Ahead** (bigger budget, more pits) so a scout build fits the budget. Tidal Crossing's budget is too small for one.

**Not built**
- True nested blueprints (the scout is a fixed small flyer, not a design from the workshop), several scouts, ground sub-robots, docking as a physical coupling, a shared map or memory, signal strength, jamming, relays, and coordination between more than two robots.
- Scout collisions, damage and weight (it is weightless once launched; its bay mass always counts).
- Multi-robot scoring: the mission is still won only by the main robot reaching the goal.

## Phase 6 delivery notes (multi-stage missions and certification trials)

**Built**
- **Multi-stage missions (checkpoints).** Maps can carry up to four ordered checkpoint zones (west to east, each 4 units across, cleared of boulders and pits, every leg checked reachable). The goal counts only after every checkpoint, visited in order. The goal beacon (and the scout's goal readings) point at the *current objective*, and `sense.goal_stage` says how many checkpoints are done. Replays draw numbered rings in 2D and 3D (done ones turn green), the Arena banner states the objective, and failed-run progress is scored per leg. New mission **Waypoint Run**.
- **Certification trials** (new menu tile and scene): **Field Certificate** (Tidal Crossing, 5 maps, win 4), **Survey Certificate** (Waypoint Run, 4 maps, win 3), **Transfer Certificate** (five different missions, win 4, each under its own budget). A trial runs the current robot and program in the simulation worker; a map the robot cannot start (over budget, program error) counts as lost with the reason shown. Certificates record wins, date and a short fingerprint of the design, keep the better result per trial, and live on this device only.
- The starter robot, as a calibration check: fails Field (2 of 5), passes Survey (4 of 4), and falls short on Transfer (3 of 5).
- Tests: generation invariants over 40 maps, stage ordering, no win by ignoring the stages, trial determinism, budget handling, worker-protocol equivalence, certificate persistence.

**Honest limits**
- The trial maps are fixed and public (they are in the source), so a trial proves a design is robust across those layouts, not that it survived a hidden test. Certificates are stored locally and are not tamper-proof or verifiable by anyone else.
- Not built: aerial and marine vehicle classes, hybrid missions that combine machines and stages (checkpoints are single-floor and not combined with gates or cargo), campaigns with progression and unlocks, a "hidden seed" transfer test that needs a server, and a cross-device certificate record.

---

## Directives 30–52 (visual evolution) and RoboScript/Arduino migration: approved, phased

The owner approved both directives and continuous work through every phase. Standing rule: every batch is committed, tested and honestly marked built / not built.

### Audit findings (from the repo, not assumptions)
- **Rendering**: robots were hand-listed coloured boxes (`voxel.ts` → instanced cubes in `voxel-scene.tsx`). One instanced mesh per slot, picked by slot. Environment (tiles, rocks, drones, rollers) also instanced voxels. No LOD other than pixel ratio / antialias / fog.
- **Physics/collision**: the 2D point-mass sim (`sim.ts`, `world.ts`) is fully separate from rendering. Visual geometry cannot affect outcomes, which is the property directive 47 requires. It stays that way: nothing in `src/game/geometry/` is imported by the sim.
- **Registry**: one component registry already exists (`blueprint/registry.ts`). The geometry layer reuses slots and ids; it does not add a second registry.
- **Control language**: RoboScript v2 is a custom interpreter (`script.ts`), not C++. See the RoboScript section below for what that means for the Arduino migration.

### Graphics Batch 1+2 (this commit) — BUILT
- `src/game/geometry/mesh.ts`: pure, data-driven mesh generator (no three.js). Shapes: rounded/chamfered box (arc segments 1 = chamfer), cylinder / cone / truncated cone / hollow tube, sphere, hemisphere, capsule, torus, wedge. Per-spec cache, three detail levels (`DETAIL`). Verified in tests: valid indices, unit normals, outward winding (signed volume), volumes match parameters. (The tests caught a duplicated-face bug in the first box generator.)
- `materials.ts`: stylised visual materials (look only; carries no mass, friction or strength; a test asserts that). Livery (primary/accent) recolours only shapes tagged `paint`; a test asserts stats are unchanged.
- `sculpt.ts`: sculpted models for all 5 hulls, 4 drives, 3 motors, 3 batteries, 2 computers, 14 sensors and 8 extras, in the same coordinate space as the voxel models. Details gated by detail level: bolts, vents, rails, wheel treads, motor fins, heat-sink fins, indicator lights. One merged mesh per slot = same draw-call count as before.
- `voxel-scene.tsx`: workshop and arena both render the sculpted robot (same model in both, directive 44). `quality.ts` gains `detail` 1/2/3.
- Consistency: a test asserts sculpted and voxel robots have the same pickable parts and bounds within 2.5 voxel units (0.25 m) per side for all 20 hull/drive combinations. The sim never reads either.
- Tests: `tests/geometry.test.ts` (10).

### NOT built yet (visual directive)
- Measured performance budgets on real phones (only desktop swiftshader checked); adaptive resolution; occlusion culling; offscreen suspension.
- Mechanical animation driven by sim state (wheel spin, gripper, track motion): batch 3.
- Environment geometry still voxel cubes (rocks, terrain, buildings): batch 4. Organic terrain, trailers, elevators.
- Engineering overlays (COM, FOV, etc.), workshop environment/exploded views, day/night and soft shadows: batch 5.
- Livery UI, decals, names: only the data path exists.
- Export geometry (STL/3MF/URDF), Asset Studio: only the unit conventions and data-driven schema are in place.

### RoboScript / Arduino migration — phase status
- Phase 1 audit: see below. Phases 2+ follow after the visual batches, in order, each approved as listed in directive 26.

### RoboScript → Arduino-compatible C++: Phase 1 audit and the recommended path (decision recorded, owner approved all plans)

**What exists.** A declarative build text (`chassis:…`, `program:`) parsed by `parts.ts` into one authoritative `Blueprint`; the workshop (quick and modular) edits that same Blueprint; RoboScript v2 (`script.ts`) is a custom interpreter with a tick budget and cycle metering by CPU tier. It is not C++ and does not claim to be.

**Phase 2 (BUILT here): blueprint separation.** `blueprint/envelope.ts` adds the `roboscript_version: 2` envelope: `name`, `target`, a declarative `build:` section and named `controller main:` / `controller scout:` sections each with a `language`. Version 1 text still imports (flagged "migrated", source carried through unchanged). Library import accepts either version; Copy exports v2. Diagnostics are explicit: unknown part, missing main controller, duplicate controller, unsupported version, unknown or planned language, unavailable target. `language: arduino-cpp` is *recognised and refused* with a clear message; it is not executable. Tests: `tests/envelope.test.ts`.

**Compiler / runtime options (summary).**
| Option | Genuine C++? | Mobile/offline | Cost | Verdict |
|---|---|---|---|---|
| Clang→WASM in the browser | yes | tens of MB download, slow on phones, works offline once cached | free to host | possible later as an opt-in "full toolchain" |
| Server-side compile (Arduino CLI) | yes | needs network | per-compile infrastructure and a sandbox | rejected as the default (cost, abuse surface) |
| Arduino-C++ subset compiled to the existing sandboxed VM by our own TypeScript front end | a documented *subset*, same syntax as Arduino sketches | tiny, offline, deterministic, metered | free | **recommended first target** |
| Real Arduino CLI compile in CI / in the export package | yes | n/a | free in CI | used to *verify* that the exported sketch compiles, which is what "Firmware compilation verified" means |

Honest consequence: the browser will run a *subset* of Arduino C++ (setup/loop, functions, arrays, structs, enums, `float`/`int`, `millis()`/`delay()` against simulated time, RoboScript.h component classes). It will not be arbitrary C++ and will say so in its diagnostics. Exact-cycle claims stay "estimated".

**Remaining phases (not built).** 3 portable controller runtime (C++ subset front end, `setup/loop`, simulated time, `Motor`/`DistanceSensor`); 4 simulation binding and processor/memory limits; 5 Arduino hardware backend and export package (needs real hardware choices and Arduino CLI in CI); 6 the physical demonstration (requires a physical robot and measured tests; no physical claim is made until that evidence exists); 7 expanded profiles/BOM/wiring; 8 HIL, digital twin, MCP, neural controllers.
Security stance carried forward: controllers only ever run inside the existing worker VM with budgets; no native binaries; the sim exposes only installed-sensor reads.

### Graphics Batch 3 (partial) — mechanical animation from simulation state — BUILT for wheels and gripper jaws
- `geometry/animate.ts`: wheel angle is the cumulative recorded drive output per side, a pure function of the run, so scrubbing the replay shows the exact pose and animation never affects the sim. Wheels stop when the battery is flat or the robot is destroyed. Gripper jaws close inward when the recorded frame says cargo is held.
- Wheels and jaws are separate small meshes (4 wheels, 2 jaws) pivoting on their own centres; everything else is still one mesh per slot.
- NOT built: track-link scroll, suspension compression, steering articulation, arms/forklift/telescopic parts (those parts do not exist in the sim yet), propellers, trailers, couplers, damage-state visuals beyond wheel stopping. Wheel spin shows drive output, not measured wheel slip.
- Tests: wheel pose purity, opposite-side spin, stop-when-dead, wheel and jaw group counts.

### RoboScript Phase 3 (partial) — Arduino-style C++ controllers (subset) — BUILT, simulation only
- `controller/cpp.ts`: a front end for a documented *subset* of Arduino C++ that translates to RoboScript, which then runs in the existing sandboxed, metered interpreter in the worker. Nothing native, no eval, same budgets and determinism as before. Not a C++ compiler; unsupported constructs are refused with a line number and a reason (while, delay, Serial, strings, classes, pointers, ternary, bit ops, random, pin I/O, non-literal for bounds, casts other than float).
- Supported: `#include <RoboScript.h>`, global int/float/bool and arrays (persist between `loop()` calls), `setup()` once then `loop()` every tick, helper functions, if/else if/else, bounded for, math functions, `millis()` as *simulated* time, component objects `Motor`, `DistanceSensor`, `GoalSensor`, `Gripper`, `Gyro` bound by stable id (`left_motor`, `right_motor`, `ranger_front`, `beacon`, `grabber`, `gyro`) and checked against the installed parts: a part the robot lacks is a line-specific error.
- Known differences from real Arduino (stated in the editor): all numbers are floating point (int division does not truncate); `millis()` is simulated time; `delay()` does not exist. The cycle budget applies to the translated program, so C++ costs a few more cycles than hand-written RoboScript; the starter is sized for the basic computer.
- Wiring: blueprint v2 `language: arduino-cpp` is now accepted; the C++ source is stored in `Blueprint.cpp` and round-trips through save, library and copy/paste. The laboratory has a language selector with line-mapped diagnostics. The AI briefing explains the subset (general rules only).
- NOT built: C++ for the scout; real C++ compilation (WASM clang or Arduino CLI); structs/classes/enums; Arduino pin I/O and a hardware backend; resource accounting by memory/program size beyond the existing cycle and mem-cell limits; syntax highlighting; verifying that a sketch compiles with real Arduino tooling. So "same source on hardware" is NOT yet true: the subset was designed to be valid Arduino-flavoured C++ but no real board or compiler has run it.
- Verified: `tests/cpp.test.ts` compiles the C++ starter and a larger sample with a real compiler (`g++ -std=c++17 -Wall -Werror -fsyntax-only`) against `controller/arduino/RoboScript.h`, a declaration-only header for the component API. This proves the subset is syntactically valid C++ and the API is declared coherently. It is NOT Arduino-toolchain verification (no `arduino-cli`, no board core, no linking, no hardware); "Firmware compilation verified" is still not claimed. The test skips if no `g++` is installed.

### Graphics Batch 4 (partial) — organic rocks — BUILT
- `geometry/terrain.ts`: deterministic low-poly flat-shaded rocks (subdivided icosphere with seeded radius noise and a flattened underside), facet count follows the quality detail level. Rocks replace the voxel-blob rocks in the arena.
- Visual vs collision: the sim still treats a rock as a circle of radius r. The visual rock is guaranteed to stay inside that circle and fill at least 82% of it at its widest (`ROCK_MIN_FILL`; the documented tolerance is 18%). Tests check this for all levels, sizes and 20 seeds each; they also check determinism, outward faces and that detail raises facet count.
- NOT built: rounded/heightfield terrain, shorelines, trees and vegetation, buildings, stairs/elevator/door redesign, trailers, conveyors (belts are still flat stripes), rolling-boulder and drone models still voxel, marine/underwater scenes, day/night and fog beyond the existing setting.

### RoboScript Phase 5 (partial) — "Bring it to life" Arduino project export — BUILT, UNVERIFIED ON HARDWARE
- `export/readiness.ts`: conservative classification. Only three states can be produced: *Simulation only* (RoboScript controller), *Physical hardware configuration incomplete* (e.g. the controller uses a part with no hardware profile, or reads the goal beacon, which a real robot cannot know without a mission provider), *Physically compatible design (not yet compiled or tested on hardware)*. "Firmware compilation verified", "hardware-in-the-loop" and "physically validated" are unreachable by design.
- Hardware profiles exist for exactly three parts: left/right geared DC motor on an L298N-style driver, and an HC-SR04 ultrasonic sensor on an Arduino Uno-compatible board. GoalSensor, Gripper and Gyro have no driver, so they are blockers and the generated library omits them so such a controller fails to compile instead of faking hardware.
- `export/package.ts`: generates `<Name>/` with the sketch (user code unchanged, `setup/loop` wrapped), `RoboScript.h` (Motor, DistanceSensor), `HardwareConfig.h` (pins, `SIM_SCALE` 5, PWM cap, 3 s arming delay, 50 ms pacing, 500 ms watchdog), bill of materials, blueprint, `readiness.json` and a README with wiring, calibration and safety. Safety code: motors off until armed, emergency-stop pin, watchdog, capped PWM.
- Library "Bring it to life" panel downloads the project as a .zip (own minimal zip writer, verified with Python's zipfile).
- Verified: generated sketch + library compile as C++11 with `g++ -Wall -Werror` against a stub Arduino core; a controller needing unprofiled hardware fails to compile. NOT verified: any real Arduino toolchain, a board core, linking, or a physical robot. No simulation-vs-physical comparison exists.
- Known mismatch recorded in every export: the simulated robot is ~1 m long, hobby robots ~20 cm; thresholds need recalibration via `SIM_SCALE`.
- NOT built: wiring-diagram SVG, printable chassis, STL/3MF/URDF, multi-controller firmware, hardware-in-the-loop, digital twin, calibration profiles, support for more parts.

### Graphics Batch 5 (partial) — engineering overlays — BUILT for three overlays
- `geometry/overlays.ts` + `makeOverlays` (voxel-scene): centre-of-mass marker, chassis footprint and sensor fields (front/side rangefinders, lidar, radar), toggled by chips in the workshop and in the arena replay. They move with the robot, are built once and toggled by visibility (no scene rebuild, no camera reset).
- Blind Mode safety: the overlay data function takes only the blueprint (no world, map or run), a test asserts the module imports neither, and the overlays chips are not shown while the map is hidden. They cannot reveal hidden world information by construction.
- Honest labelling: centre of mass is an *estimate* from part masses at each part's visual centre (tooltip says so); it is not simulated, because the sim is a point-mass model. Sensor fields mirror the documented ranges; the workshop shows them shortened (2.5 units) for readability. Fields do not show noise, occlusion or hit results.
- NOT built: centre of thrust/buoyancy, support polygon, load/stress/temperature, joint axes, communication range, collision geometry display, navigation paths, discovered/remembered maps (needs a mapping feature), electrical/data connection lines, exploded or transparent inspection views, workshop environment/lighting.

### Graphics Batch 4/6 (partial) — sculpted machinery props and geometry budgets — BUILT
- `geometry/props.ts`: sculpted cargo crate (slats, corner brackets), sliding gate door with hazard chevrons and rail, concrete wall sections, floor button (pedestal + emissive ring + domed cap that changes colour with the recorded door state), checkpoint pennant, scout quad with rotor discs, elevator cab (deck, posts, glass panels, roof). They replace plain boxes in the arena; state still comes only from recorded frames. Tests: valid meshes; crate and button never exceed the collision half-extent the sim uses.
- Geometry budgets (measured, triangles for a fully loaded armoured wheeled robot): level 1 = 6.7k, level 2 = 15.7k, level 3 = 33.5k; a simple robot is 2.4k / 6k / 13k. Draw calls: 7 slot meshes + 4 wheels + 2 grabber jaws. A test enforces <=8k / 18k / 40k triangles and <=16 draw calls.
- These are GEOMETRY counts on a desktop (software GL). They are not frame times and not measured on any phone or tablet. Real-device budgets (frame time, memory, battery) are still not established; do not read these numbers as proof of mobile performance.
- NOT built: stairs/elevator-door/conveyor/belt redesign, trailers, warehouse/urban/marine/natural scene modules, vegetation, water surfaces, instancing of repeated props, adaptive resolution, offscreen suspension, occlusion culling.

### Graphics Batch 4/6 (continued) — stairs, conveyors and a real submission measurement — BUILT
- `props.ts`: staircase (rounded treads, side stringers via a new `flip` wedge, posts kept below the landing) and conveyor (rounded bed, rails, end rollers) replace the voxel stairs and flat belt slab. Tests check full rise, that the highest tread is toward +x, and that both stay within the sim's footprints.
- Known pre-existing quirk, not changed: in some top-down views the upper floor slab hides the staircase beneath it.
- `?perf` hook + `scripts/pg-perf.cjs`: reports what the arena actually submits to WebGL (draw calls, triangles) and the CPU time spent in `render()`. Measured on Lift Lobby in software GL (swiftshader, desktop Chromium): Low 32 draw calls / 34.9k triangles / 1.4 ms; Medium 31 / 40.0k / 1.6 ms; High 34 / 53.2k / 1.5 ms CPU per render. The arena renders on demand (only when something changes), so steady-state cost between frames is near zero.
- These are NOT phone measurements. Software GL says nothing about real GPU frame time, memory or battery. Budgets for real devices remain unset until the script is run on actual phones/tablets (it works against any reachable URL with the flag on).
- NOT built: elevator door panels, trailers, new scene families, adaptive resolution.

### Graphics Batch 5 (continued) — workshop environment, exploded and x-ray views, contact shadow — BUILT
- `geometry/workshop.ts`: a sculpted service platform (rim, floor-marking rings, heading cross, forward arrow, measuring ticks), a service gantry with lamps and storage crates replace the plain pad. The workbench adds fog and a soft contact-shadow disc under the robot.
- Exploded view: each slot (hull, drive, motor, battery, computer, sensors, extras) eases outward along a per-slot offset (`EXPLODE`) and back. X-ray: every slot except the selected one turns translucent so the chosen part can be inspected in place. Both are chips beside the overlay chips; visual only, no effect on cost, mass or simulation.
- Checked: unit test for the workshop mesh (valid, under 12k triangles, nothing tall inside the platform); desktop and phone screenshots with no console errors; 174 tests pass.
- NOT built: real shadow maps / soft shadows, day-night or lighting presets, wiring and joint visualisation, animated transitions between assembly/wiring/programming views, measured phone performance.
