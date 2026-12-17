# A custom engineering-robotics engine, its editions, and a path to Steam

Status: mostly a plan. What exists is marked "exists". The physics core in `src/engine/` was started on 2026-12-17.

## The vision

One engine, built around engineering robotics, that holds the game and every later edition:

| Edition | Medium | What the player engineers | Real physics it needs |
| --- | --- | --- | --- |
| **The Proving Ground** (playable) | Ground | Robots: sensors, programs, budgets, hazard courses | Rigid-body motion, friction, collisions, power |
| **Into the Abyss** (add-on) | Underwater | Submersibles, pressure hulls, ballast, thrusters, sonar, tethers | Hydrostatic pressure, buoyancy, drag, currents, light attenuation, sound in water, temperature |
| **Beyond the Horizon** (edition) | Space and other worlds | Rockets, satellites, landers, rovers; and whole star systems to build challenges in | Rocket equation and staging, orbital mechanics (two-body and n-body), atmospheres and re-entry heating, surface gravity per body, communication delay, solar power by distance |

Each edition is a **pack** on the shared engine: its own parts, hazards, world generators, sensors and physics models, with the same building, programming, testing and debrief loop. Packs can meet: Europa and Titan in the Solar System preset are marked as having oceans, so a Beyond the Horizon mission can end with an Into the Abyss dive.

### Fidelity, honestly

"Everything we experience in the real world" is the direction, not a promise. A game must run in real time on a laptop or phone, so each model is chosen to be **correct for what it teaches** and tested against known results:

- Exact laws where they are cheap: gravity, the rocket equation, hydrostatic pressure, buoyancy, Kepler's laws.
- Standard engineering models where the full physics is too costly: quadratic drag with a drag coefficient, an exponential atmosphere, Beer-Lambert light loss.
- Simplified where the cost is prohibitive, and labelled as such in game: turbulence, real weather, structural finite-element analysis, combustion chemistry.

Every model will be listed in-game with its assumptions, so students learn where the simplification is.

## Built so far (`src/engine/`, tested in `tests/engine-physics.test.ts`)

- `core/units.ts`: SI constants (standard gravity, atmosphere and AU are exact by definition; others are rounded reference values).
- `core/loop.ts`: fixed-step clock, independent of frame rate, with protection against a slow machine spiralling.
- `core/rng.ts`: the seeded generator, moved into the engine; the game re-exports it.
- `math/vec3.ts`: vector helpers.
- `physics/integrators.ts`: semi-implicit Euler, velocity Verlet (symplectic, for orbits) and RK4 (for drag).
- `physics/fluid.ts`: pressure at depth, crush depth, buoyancy, net lift, quadratic drag, terminal speed, exponential atmosphere, light attenuation.
- `physics/rocket.ts`: Tsiolkovsky delta-v, propellant needed, mass flow, thrust-to-weight, multi-stage stacks.
- `space/orbit.ts`: circular and escape speed, period, vis-viva, orbital elements from a state vector, Hohmann transfers, Kepler's equation, n-body Verlet, system energy.
- `space/system.ts`: a simplified Solar System preset (Sun, eight planets, Moon, Europa, Titan; coplanar Keplerian orbits; approximate public values) and a seeded **star-system generator** (star mass, frost line, rocky and giant worlds, moons, atmospheres, oceans).
- `editions.ts`: the three editions and their status.

Tests check these against textbook results: about 2 atm at 10 m of seawater, about 7.67 km/s at 400 km, 11.19 km/s escape speed, about 92 minutes per low orbit, 3.8 to 4.0 km/s for LEO to GEO by Hohmann transfer, one year at 1 AU, a 27.4-day Moon, Earth, Mars and Moon surface gravity, energy conservation over ten orbits and over a simulated year, RK4 reaching the analytic terminal speed, and deterministic, well-spaced generated systems.

### Packs and Into the Abyss (preview)

- `src/engine/pack.ts`: the `EditionPack` interface (slots, challenges, generate, briefing, run, script reference) and a `stress()` helper. `src/game/packs/` holds the Proving Ground adapter and the Into the Abyss pack.
- RoboScript now takes a per-pack set of actuators (`thrust(h, v)`, `ballast(f)`, `drop()` for submersibles) instead of a fixed `drive()`.
- `src/game/abyss/`: parts (four hulls rated 21 to 1,201 atm, thrusters, batteries, ballast tanks, five sensors, foam, tether, drop weight), a seeded seabed generator (shelves, trenches up to 10.8 km, outcrops, current bands), a 2D side-view dive simulation, and ten dives from a first dive to the hadal zone.
- The dive models weight against buoyancy, flooding the ballast tank for free and paying for pumping against outside pressure, quadratic drag relative to moving water, added mass, implosion above the hull rating, impact damage above 1.5 m/s, a tether limit and a drop weight. `tests/abyss.test.ts` checks terminal sinking speed against the formula, implosion depth against the rating, the cost of pumping at depth, the tether, determinism, that briefings never reveal positions, and that reference designs win (and naive ones lose) across ten fresh seabeds per dive.
- Play it at `/proving-ground/abyss` (behind the Workshop flag): briefing, build, program, dive with a replay you can scrub, and a ten-seabed stress test. Designs are saved in the browser only.

Simplified on purpose: the sub is a point with a radius in 2D; water density, temperature and salinity are constant; sonar is a single forward range; no light model or sound propagation yet; no wrecks; no progress saving or lessons tied to it.

Not built: anything playable in Beyond the Horizon, a solar-system editor screen, re-entry heating, communication delay, thermal models, rendering of space.


## Where we start

Most of an engine already exists and is ours: a deterministic fixed-step simulation, a procedural world generator, a scripting language with a metered virtual machine, an Arduino C++ subset translator, procedural mesh and terrain code, a worker-based job system and a scene/session model. The only third-party engine code is **three.js**, used for 3D drawing in two files. React draws the menus and panels.

"Completely custom" has honest limits. A game on Steam still sits on an operating system, a GPU driver and a graphics API (WebGL/WebGPU, Vulkan, Metal or Direct3D), and Steam features (achievements, cloud saves, overlay) need Valve's Steamworks SDK. Everything above those layers can be ours.

## The architecture

```
 Game (Proving Ground rules, missions, curriculum, editor)
 ───────────────────────────────────────────────────────────
 Engine
   core      fixed-step loop, deterministic RNG, events, save/load       (exists in parts)
   world     entities and components, spatial queries, procedural gen    (gen exists)
   sim       physics, hazards, sensors, scoring                          (exists)
   script    RoboScript VM, C++ subset front end                         (exists)
   render    our own renderer: meshes, materials, lights, shadows, UI    (to build; replaces three.js)
   assets    procedural meshes, voxel models, fonts, audio, packing      (mesh code exists)
   input     keyboard, mouse, touch, gamepad, rebinding                  (to build)
   audio     mixer and procedural sound on top of the platform API       (to build)
   ui        in-engine immediate-mode UI for menus and HUD               (to build; replaces React inside the game)
 ───────────────────────────────────────────────────────────
 Platform layer (the only part that differs per target)
   web       browser canvas, Web Audio, IndexedDB, Gamepad API
   desktop   native window, GPU API, file system, Steamworks
```

Rules: the sim never imports the renderer; everything the sim needs is plain data (already true); the same seed and inputs give the same result on every platform (already tested on the web).

## The one big decision: language for the desktop build

| Option | What it means | Pros | Cons |
| --- | --- | --- | --- |
| **A. TypeScript engine, desktop shell** | Keep the engine in TypeScript. Write our own WebGL2 (later WebGPU) renderer. Ship on Steam inside a thin desktop shell that provides a window and Steamworks access. | Reuses all existing code. Web and Steam builds identical. Fastest to Steam. | The shell is third-party (e.g. Electron or Tauri). Performance ceiling lower than native. |
| **B. Native engine (Rust or C++), web via WebAssembly** | Rewrite the engine natively with our own renderer over Vulkan/Metal/Direct3D (or a thin layer). Compile the same code to WebAssembly for the website. | Highest performance and the most "ours". One codebase for both targets once done. | A rewrite of the sim, VM, generator and translator, with determinism re-proved. Months before parity. |
| **C. Hybrid** | Start with A. Move hot spots (sim, VM) to Rust/WebAssembly later if profiling shows the need. | Ships early, keeps the door open. | Two languages for a while. |

**Recommendation: C.** Build the custom renderer and engine layers in TypeScript first (they are needed under every option), ship to Steam in a shell, and move the sim to native code only if measurements say so.

## Phases (engine)

1. **Engine boundary.** Move engine code into `src/engine/` with no React or Next.js imports; the game imports the engine, never the reverse. Add a headless runner (already effectively there for tests).
2. **Custom renderer (WebGL2).** Our own scene graph, mesh upload, PBR-lite materials, one shadowed light, instancing for hazards, render-to-texture for previews. Replace three.js in `voxel-scene.tsx` and `assembly-view.tsx`. Keep a visual-diff test of the arena at fixed seeds.
3. **In-engine UI and input.** An immediate-mode UI for the HUD, menus and editor inside the canvas; gamepad and rebinding. React stays for the website, not inside the game.
4. **Audio.** A small mixer and procedurally generated sound effects.
5. **Save system.** Versioned save files (blueprints, custom challenges, certificates) that work on the web and on disk.
6. **Desktop build.** A desktop shell, window and fullscreen handling, file storage, crash reporting.
7. **Steam.** Steamworks: achievements (certificates map well), cloud saves, Workshop for sharing custom challenges and robots (the editor's recipe format is ready for this), store page, age rating, and Valve's review.
8. **WebGPU and performance.** A WebGPU back end behind the same renderer interface, profiling on low-end laptops and phones.

## Things to decide before Phase 6

- Option A, B or C above.
- Whether the Steam version is paid, and its relationship to the courses on the website.
- A studio or publisher name for Steam, and who owns the Steamworks account (Valve charges an app fee per title).
- Whether shared challenges on the website need accounts, moderation and a database (Steam Workshop handles this on Steam).

## Phases (editions)

1. **Physics core** (done): the formulas above, tested.
2. **Pack interface** (done). Move the Proving Ground's parts, hazards and generator behind a pack interface, so editions plug in the same way.
3. **Into the Abyss vertical slice** (preview playable; wrecks, light and sound still to come). A 2D side-view dive: a submersible with ballast, thrusters and a pressure-rated hull; depth, pressure, darkness and currents; sonar and a tether as sensors; procedurally generated trenches and wrecks; ten challenges.
4. **Beyond the Horizon vertical slice.** A rocket builder (stages, engines, tanks, fairings), launch through an atmosphere to orbit, a Hohmann transfer to the Moon or Mars, and a rover landing on a body using the Proving Ground's ground robots with that body's gravity.
5. **Star-system editor.** Like the Challenge Editor: pick or generate a star system, edit its bodies, and set mission goals (orbit, land, return, relay coverage). The generator above is the starting point.
6. **Higher fidelity** where it teaches something: re-entry heating, communication delay and line of sight, solar power by distance, thermal limits, structural loads.
