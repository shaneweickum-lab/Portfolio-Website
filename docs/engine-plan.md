# A custom engine for the Proving Ground, and a path to Steam

Status: **plan only.** Nothing in this document has been built yet, except where marked "exists".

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

## Phases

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
