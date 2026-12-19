# Component fidelity audit and migration plan (Batch 1)

Date: 2026-12-17. Status: **approved 2026-12-17: the author accepted every recommendation in section 9 (D1 version the model, D2 option (b), D3 1 unit = 0.1 m, D4 the proposed starting set, D5 keep mission instruments, labelled).** Nothing below has been implemented except where marked "exists".

This answers sections 2 and 35 (Batch 1) of the *Real-World Component Dynamics, Sensor Fidelity and Simulation-to-Reality Architecture* directive. It describes what the code actually does today, judged against the directive, and proposes how to get from here to there without breaking the 100 lessons, 20 challenges and the certification trials that were calibrated against today's simulation.

No real-world specification is quoted in this document. Every number for a real part is in the research backlog (section 7) and will be filled in only from a cited datasheet.

## 1. What exists (from the code, not the interface)

| System | Where | What it really does |
| --- | --- | --- |
| Parts catalogue | `src/game/robotics/parts.ts` | One table each for chassis, drives, motors, batteries, computers, sensors and extras. Each part has `cost`, `mass`, and one or two gameplay numbers (`thrust`, `draw`, `capacity`, `cycles`, `hp`). No units, no maker, no revision, no source. |
| Modular build | `src/game/proving-ground/blueprint/graph.ts`, `registry.ts` | Parts placed on a 16×8×15 grid with rotation. **Placement is visual and structural only.** `graphToBlueprint` flattens the build back into the classic slot list, so position and orientation have no effect on the simulation. |
| Simulation | `src/game/robotics/sim.ts` | 2D, fixed step of 0.05 s (20 Hz), seeded RNG (`src/engine/core/rng.ts`). Deterministic for a given seed and build: exists, and tested. |
| Motion | `sim.ts` "move" | Differential drive. Top speed = `4.5 × thrust / mass` capped at 6, times a per-drive factor. Wheel speeds follow the command with a first-order lag. No torque, no traction, no friction coefficient, no slope. Belts and wind add velocity directly. |
| Power | `sim.ts` "power" | A single energy counter. Drain = `throttle × motorDraw + sensorDraw + cpuDraw − solar`. No voltage, current, internal resistance or sag. The robot stops when the counter reaches zero. |
| Computer | `src/game/robotics/script.ts` | Every statement and operation costs one cycle. Budget per tick: 40 or 120. Memory: 16 or 64 cells. A tick that runs out of cycles is cut off. This is a teaching budget, not a model of any processor. |
| Arduino C++ | `src/game/proving-ground/controller/cpp.ts` | A documented subset that is translated to RoboScript and runs on the same budget. No pin I/O, no `delay()`, no `Serial`. It is not compiled with a real toolchain. |
| Sensors | `sim.ts` lines ~229–310 | Read directly from the simulation's true state, with uniform noise added (see section 2). |
| Into the Abyss | `src/game/abyss/` | Already in SI units (kg, m³, W, Wh, atm) with real buoyancy and pressure. Numbers are labelled "plausible, not any manufacturer's specification". |
| Engine core | `src/engine/` | Physics helpers and an orbit module, tested in `tests/engine-physics.test.ts`. |

## 2. Sensor-by-sensor fidelity assessment

Rating scale (proposed, section 30 of the directive): **Conceptual** → Datasheet modelled → Analytically verified → Experimentally calibrated → Physically validated → Hardware-in-the-loop validated. Every part today is **Conceptual**.

| Sensor | Gives the program | Directive issues |
| --- | --- | --- |
| Front rangefinder | `front`: distance along the exact heading, marched in 0.25 steps from 0.4 out to 12, plus uniform noise of ±0.25 | No beam width, so thin targets are missed and wide ones are not seen off-axis. No minimum distance (anything closer than 0.4 reads 0.4). **Out of range returns 12, which looks like a valid reading** (§6). Sees in 2D, so mounting height does not matter (§7). Mount point is the robot's centre whatever the build says (§23). |
| Side rangefinders | `left`, `right` at ±0.7 rad | Same as above. No crosstalk between rangers (§7). |
| Ground scanner | `under`, `ahead`: terrain *codes* (FLOOR, WATER, PIT, BELT…) | Returns semantic labels, not a measurement. Real equivalents measure reflectance or distance to the floor (§1, §12). |
| Goal beacon | bearing and distance to the objective, through walls | Acceptable as an **explicitly authorised mission feature** (§11), but it must be labelled as such, and it currently also works on multi-level maps through floors. |
| Gyroscope | `heading`: absolute heading with ±0.01 noise | A gyroscope measures angular rate; this gives perfect orientation with no drift (§10). |
| Odometer | `speed`, `distance` from true motion | No wheel slip or encoder quantisation (§11). On a belt it reports the belt's push, which a wheel encoder would not. |
| Motion radar | nearest moving hazard within 14, any direction | Omnidirectional, through walls, filters for "moving hazard" (§1). |
| Lidar | `gap_bearing`, `gap_dist`: the widest open direction | Returns a processed answer, not samples (§8: "do not automatically generate a map"). |
| Bump sensor | 1 if hit last tick | Close to a real contact switch. Good candidate for the first validated part. |
| Slip meter | magnitude of external push | Not a physical instrument as described. Could become an optical-flow or IMU-derived reading. |
| Positioning unit | `pos_x`, `pos_y` with ±0.1 noise | Works indoors and on every map (§11). |
| Transit scanner, Cargo and switch scanner | bearings and distances to stairs, lift, buttons, crates, doors, plus their states | Semantic, omniscient object detection (§9: no recognition merely because a sensor is fitted). |
| Anemometer | wind on the robot | Physically meaningful. Needs units. |
| Scout's sensors | bearings to the nearest pit and rock | Omniscient. |

Noise is uniform (`(rand − 0.5) × 2 × sd`), not Gaussian, and there is no bias, quantisation, latency, warm-up or failure state. It is seeded, so it is reproducible (§29: exists).

**Summary:** of 15 sensors, one (bump) is close to real behaviour, two (front and side rangers) are the right idea with the wrong limits, and the rest are mission features or omniscient helpers. That is reasonable for a teaching game, but it does not meet §1 ("sensors measure physical phenomena rather than reveal hidden game state").

## 3. Actuation, power, computing and structure

- **Motors** have `thrust` and `draw`. There is no torque–speed curve, stall, gear ratio or heat (§14). Maximum speed and maximum pull are available together.
- **Drives** are multipliers (wheels 1.0, treads 0.75, legs 0.8, hover 1.0) plus special abilities (legs step over rocks, hover crosses pits). There are no friction coefficients or surfaces (§15).
- **Batteries** are an energy counter in unnamed units (60, 120, 220). There is no voltage, so mAh versus Wh cannot be taught (§18).
- **Computers** are a cycle count per tick and a memory-cell count. These are good teaching budgets, but they are not tied to any board (§19).
- **Wiring** does not exist. Every fitted part is connected and powered (§17, §20).
- **Mass** affects top speed, acceleration, crash damage and wind push. **Centre of mass** is drawn in the arena overlay but does not affect tipping, because there is no tipping (§16).
- **Cargo** adds 1 mass unit's worth of slowdown. The grabber always lifts it (§16).

## 4. Units (§5)

The Proving Ground uses unnamed "units". The arena is 48 × 24, the robot's wheelbase is 1.4, rangers reach 12 and top speed is about 6 per second.

**Proposal:** declare **1 unit = 0.1 m**. The arena becomes 4.8 m × 2.4 m (a classroom floor), the wheelbase 14 cm, ranger reach 1.2 m and top speed 0.6 m/s. All of these are plausible for a small Arduino robot, so **no map or challenge has to change**. Display in cm and m. Into the Abyss is already SI.

Mass and energy cannot simply be relabelled:
- A sum of about 25 "mass" for a robot does not map cleanly to kilograms.
- A real 2-cell lithium pack holds tens of watt-hours, which would last hours. The challenges are 70 seconds long and use the battery as a constraint.

That is decision **D2** below.

## 5. The central risk: calibration

Every lesson, challenge, practice mission and certification trial was tuned against today's simulation, and the reference solutions in `tests/fixtures/` prove they can be passed. Changing how rangers, motors or batteries behave changes which robots pass. Doing that silently would break lessons that students are working through.

**Proposal: version the simulation model.**
- `sim-v1` is today's model, frozen. All existing content keeps running on it, labelled "Classic (conceptual parts)".
- `sim-v2` is the new physical model. It uses a new registry and new parts, introduced challenge by challenge, each re-calibrated with its own reference solution before it ships.
- Every run, saved blueprint and certificate records the model version and fidelity profile (§28, §29). The blueprint envelope already has a version field (`roboscript_version`), so this extends naturally.

## 6. Proposed registry shape (§3)

One entry per part, data only, shared by the workshop, simulation, inspector, renderer and export tools:

```ts
interface ComponentSpec {
  id: string; name: string; category: Category;
  identity: { manufacturer?: string; model?: string; hardwareRevision?: string; real: boolean; simModelRevision: number };
  validation: "conceptual" | "datasheet" | "analytic" | "calibrated" | "physical" | "hil";
  sources: { title: string; revision?: string; section?: string; url?: string }[];
  mechanical: { size_m: Spec<[number, number, number]>; mass_kg: Spec<number>; mounts?: MountPoint[] };
  electrical?: { v_nom: Spec<number>; v_min?: Spec<number>; v_max?: Spec<number>; i_idle_a?: Spec<number>; i_typ_a?: Spec<number>; i_peak_a?: Spec<number>; interface: Interface[] };
  environmental?: { t_op_c?: Spec<[number, number]>; ip?: string; max_pressure_pa?: Spec<number> };
  functional: Record<string, Spec<unknown>>; // range, FOV, resolution, update rate, latency, noise model…
}
/** Every value carries where it came from. "unknown" is allowed and shown as such. */
type Spec<T> = { value: T | null; kind: "rated" | "typical" | "max" | "abs_max" | "estimate" | "sim_approx" | "measured" | "unknown"; source?: number };
```

The `kind` field enforces §3 and §4: an absolute maximum cannot be mistaken for an operating value, and an unknown is never filled with a made-up number.

## 7. Research backlog (§4, §34)

None of these values have been looked up yet. Each part stays **Conceptual** until its datasheet values are entered with citations.

| Part | Purpose | Values to source |
| --- | --- | --- |
| HC-SR04 ultrasonic ranger | Reference sensor (Batch 2) | min/max range, beam angle, carrier frequency, trigger width, echo timing, measurement interval, supply voltage and current. Note: several clone variants exist. Pick one documented datasheet and do not mix variants. |
| VL53L0X time-of-flight | Optical ranging | range by mode, field of view, timing budget, I2C address, current |
| MPU-6050 | IMU | accel and gyro ranges, sensitivity, noise density, zero-rate offset, sample rate, DLPF settings |
| Quadrature wheel encoder | Odometry | counts per revolution (depends on the motor chosen) |
| BME280, DS18B20 | Environment | ranges, accuracy, conversion time |
| Arduino Uno R3 (ATmega328P) | Reference board | clock, SRAM, flash, pins, PWM pins, ADC resolution, I/O current limits |
| One ESP32 dev board | Second board | exact module and revision first |
| One DC gear motor, one hobby servo, one stepper, and their drivers | Actuation (Batch 4) | no-load speed, stall torque, stall current, gear ratio; driver current limits |
| One battery pack and regulator | Power (Batch 3) | chemistry, nominal voltage, capacity, internal resistance, discharge limit; regulator dropout and efficiency |

## 8. Proposed Batch 2 (the first code), once approved

The scope is deliberately small, to prove the framework before adding parts.

1. **Sensor framework** in `src/engine/sensors/`. A reading is `{ value, status }`, where status is one of `ok`, `out_of_range`, `timeout`, `too_close`, `obstructed`, `no_power`, `disconnected` or `damaged`. The controller gets the status too, so a failure never looks like a valid zero (§6). Seeded Gaussian noise, bias and quantisation, plus a per-sensor update rate independent of the 20 Hz tick (§33).
2. **HC-SR04 model** on sim-v2. It uses the mount position and facing from the modular build, a beam cone instead of one ray, minimum and maximum range, `echo_time = 2d / c` with c from air temperature, a timeout, and crosstalk when two fire in the same window. In RoboScript it reads as `sense.front_cm` plus `sense.front_status`. In the C++ subset it reads via a `pulseIn`-style call that is clearly marked as simulated.
3. **A sensor bench** in the Laboratory (the start of §27): place a target at a known distance and angle, sweep it, and plot the readings against the truth.
4. **Tests for acceptance criteria 1–4 and 10**: a forward sensor cannot see behind; nothing inside the minimum distance or past the maximum; the same seed gives the same noise; the controller cannot read the true distance.

Classic challenges stay on sim-v1 and are untouched. The first sim-v2 challenge would be a new practice mission built around the ultrasonic ranger.

## 9. Decisions for the author

- **D1 (versioning).** Freeze today's model as sim-v1 and build the physical model as sim-v2 alongside it, or convert everything in place and re-calibrate all content? *Recommendation:* version it. Converting in place means re-tuning all 100 lessons and 20 challenges at once.
- **D2 (energy and time).** Real batteries outlast a 70-second mission by hours. The options are:
  - (a) real capacities, so batteries stop being a constraint in short missions;
  - (b) real chemistry and voltage behaviour, with capacity scaled down by a stated factor in the Foundation profile only;
  - (c) longer missions.
  
  *Recommendation:* (b), disclosed in the inspector, with Engineering and Research profiles using real capacity on longer missions.
- **D3 (units).** Accept 1 unit = 0.1 m for The Proving Ground? *Recommendation:* yes. No map needs to change.
- **D4 (reference hardware).** Confirm the starting set: HC-SR04, MPU-6050 and Arduino Uno R3 first. Then pick the specific gear motor and battery pack to model. Physical validation later needs real parts on a bench, so choosing parts you own or can buy matters.
- **D5 (mission helpers).** Keep the goal beacon, transit scanner and cargo scanner as labelled "mission instruments" (§11 allows this), or retire them from sim-v2 challenges? *Recommendation:* keep them, labelled, and reduce reliance on them as the curriculum advances.

## What this document does not claim

No part has been validated against hardware. No firmware has been compiled for a real board. The C++ path is a translated subset that runs in the simulator only.

## Added since approval

- **Charging stations** (classic model, additive): `GenConfig.chargers` places 1 to 3 pads with their own random stream, so maps without them are unchanged (tested). A robot parked on a pad below 0.4 units/s gains 12 energy/s. The **Dock finder** is a labelled mission instrument (`dock_bearing`, `dock_dist`, `charging`). New free-play mission **Pit Stop** (small battery only, 4 checkpoints, 1 wind belt, 2 stations), calibrated in `tests/charging.test.ts`: a reference robot that charges clears most maps; the same robot without charging usually runs flat. Stations are also available in the Challenge Editor.
- **Arduino Uno mode ("Arduino Uno (real hardware)" in the Lab).** This is the first slice of D4. A sketch written for a real Uno runs on a simulated Uno (`src/game/proving-ground/arduino/`). The robot is wired to an L298N and an HC-SR04 (default pins in `board.ts`); a bump switch is optional.
  - **Modelled:**
    - avr-gcc type widths and conversions (16-bit int, 32-bit long, double = float);
    - integer truncation and wrap;
    - real-time `delay`, `millis`, `micros` and `pulseIn`;
    - pins that drive nothing until `pinMode(OUTPUT)`;
    - the L298N direction and enable logic;
    - a motor deadband;
    - the HC-SR04 trigger (10 µs minimum) and echo timing at 343 m/s;
    - `INPUT_PULLUP` for switches;
    - floating inputs that read noise;
    - Serial output that costs time at the baud rate;
    - the Servo library taking Timer1 (no PWM on 9/10);
    - an SRAM estimate.
  - **Errors stricter than hardware:** array overruns and division by zero crash the simulated board. On a real Uno they silently corrupt memory instead.
  - **Simulation only:** `ProvingGround.h` (goal beacon, dock finder) is the only non-portable part. The Lab lists every line that uses it.
  - **Estimates, open to calibration:**
    - per-instruction time costs (`COST` in `board.ts`);
    - echo start delay 450 µs;
    - HC-SR04 range 2–400 cm and a ±15° beam;
    - motor deadband 25% duty;
    - core RAM 184 B.
  - **Not verified:** the compiler has not been compared against avr-gcc output. Downloading arduino-cli for that check was not permitted in this environment. Until it is checked, a real board is the reference.
  - **Not yet supported:** String, pointers, structs, interrupts, Wire (MPU-6050), and servo-driven leg gaits. Legged robots are driven through the L298N as left and right leg pairs for now.
  - **Tests:** `tests/arduino.test.ts`.
- **Four-legged servo walker (Arduino mode with the leg drive).** Eight servos drive the legs: hips on D3–D6 and knees on D7–D10 (`arduino/legs.ts`).
  - **Body motion from the feet:** planted feet stay fixed in the world. Each 10 ms the body motion is the least-squares fit that keeps them still, so feet that disagree slip. A foot touches the ground at knee ≥ 80°.
  - **Support:**
    - three or four feet down, or a diagonal pair: normal;
    - two feet on one side or one end: the body tips and keeps 35% of the push;
    - fewer than two feet: the body rests on its belly and gets no push.
  - **Mounting:** all hip servos are mounted the same way up, so right legs mirror left legs, and code must handle that (tested). The 3D legs follow the recorded servo angles.
  - **Estimates:**
    - servo slew 600°/s (SG90 class, no load);
    - pulse-to-angle 544–2400 µs for 0–180°;
    - body 12 × 12 cm with a 10 cm reach;
    - holding and moving power draw.
  - **Disclosed scaling** (same spirit as D2(b)): a servo walker manages about 4 cm/s, against roughly 30 cm/s for the wheeled robot. Legged Arduino runs therefore get `LEGGED_TIME_FACTOR` = 3× the time limit, with battery drain and flood damage per second divided by 3. Moving hazards keep their real speed. Crash damage and docking use speed smoothed over 0.3 s, because a walker's body lurches within each step.
  - **Not modelled:** servo stall under load, brown-out resets from servo current, foot friction differences, dynamic (trot) balance beyond the diagonal-pair rule, and terrain under individual feet.
  - **Starter gait results over 20 maps each:** Gale Ridge 13 wins, Stair Climb 7, Tidal Crossing 6. Shifting Vault 0, because the belts outrun the walker.

## Real-hardware 3D models (parts kit)

The Proving Ground draws **every wheeled build** from models of a real Arduino Uno R3 robot kit: light chassis plate set, four 65 mm traction wheels on four TT gear motors, an HC-SR04 on the front bulkhead, an Uno R3 on the electronics deck and a 4 × AA holder between the plates. Treads, legs and hover pads still use the voxel robot until models exist for them. There is one chassis model, so the Standard, Heavy, Sealed and Armored hulls show the same plates tinted (stats differ, geometry does not).

- **Files:** `public/models/proving-ground/*.glb` (served to the browser). The originals and the Blender sources are in `src/game/proving-ground/`. The Uno and the battery holder are joined by material (Uno: 635 meshes to 16) with `scripts/optimize-models.mjs`; triangle counts barely change (Uno about 117k, battery about 65k), so they are loaded only at the higher render qualities. Lower qualities draw plain boxes at the real size in their place.
- **Orientation** differs per file (the chassis is a Z-up CAD export; the rest are Y-up Blender exports) and is recorded in `src/game/proving-ground/models.ts`. Parts are mounted using the named nodes in the files (`MOUNT_WHEEL`, `WHEEL_CENTER`, `SENSOR_ACOUSTIC_ORIGIN`). Chosen by me, not in the files: wheel axle position (80 mm fore and aft), wheel axle height (mid-rail, giving 17.5 mm under-plate clearance), side-rail motor mounting, and the battery and Uno placement. Check them against the real kit.
- **Scale:** drawn at 55% of true size (`KIT_SCALE`) so the whole robot fits the simulator's 0.8-unit collision circle. Proportions are exact. The parts viewer (Laboratory, side panel, "Hardware bench") shows every part at true size with measured dimensions.
- **Not validated:** frame rate on phones and low-end GPUs has not been measured. Only headless desktop rendering was checked.
- **Missing:** the TB6612FNG motor driver exists only as a `.blend` and needs a `.glb` export. Gyro, beacon, ground scanner and extras still draw as voxel parts.
- **Datasheet values** in the viewer (Uno, HC-SR04, TT motor, AA cells) are typical published figures for the part family and are labelled as such. Dimensions labelled "model" are measured from the files.

### Added later: sensors, servo, encoder, lidar, camera, pan-tilt and the room

- **In the robot:** the MPU-6050 sits on the deck beside the Uno when the Gyroscope is fitted. The workshop room (`TPG_Robotics_Workshop_Optimized.glb`) is the Workshop's background, scaled 2.4 times so its platform matches the workbench platform (a choice of mine: the room is about 13 units across at that scale, not at true size). Low quality keeps the old procedural room.
- **Viewer only:** SG90 servo, QE20 encoder, LR360 lidar, FPV camera and the pan-tilt mount. The simulator has no encoder, lidar, camera or pan-tilt head, and the viewer says so. The pan-tilt file is joined by material (346 meshes to 40) and lost its clearcoat and transmission extensions in that step, so its plastics look plainer than in Blender.
- **Specs shown:** only for parts where I know typical published figures (MPU-6050, SG90). The camera, lidar and encoder show only what is visible on the models (pins, ports, mounting holes), because I do not know their exact part numbers.

### Every uploaded model is now registered

- **Chassis:** the Light plates (Light hull), the Medium frame (Standard and Sealed) and the Heavy frame (Heavy and Armored) each carry their own mount points, read from the named nodes in the files. The Medium frame's motor and wheel anchors match the TT motor and wheel geometry (the wheel mount lands 1 mm from the file's own wheel anchor). The Heavy frame is built for tracks, so wheels are placed on its drive-module points: that is my choice. Sealed and Armored are the same frames, tinted.
- **Display scale** differs per hull (`HULL_SCALE`: Light 55%, Medium 46%, Heavy 34%) so every hull stays near the simulator's one collision circle. Hulls are therefore not in true proportion to each other.
- **Compression:** the models are joined by material and meshopt-compressed (24 MB in total, from 66 MB). No triangles were removed. The loader needs the meshopt decoder, which ships with three.js. Re-run with `scripts/optimize-models.mjs`.
- **Placed by me, not in the files:** position of the Uno, IMU, encoder and lidar on each deck, the arm on the Light plates, and the heavy frame's wheels. The lidar sits above the Uno on the Light plates without visible standoffs.
- **Not validated:** frame rate on phones and low-end GPUs; the heaviest build (Heavy frame, Uno, battery, lidar, arm) is about 700,000 triangles.
