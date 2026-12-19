# Proving Ground 3D asset checklist

Checked against `main` on 2026-12-19. 26 `.glb` and 5 `.blend` files, all 26 `.glb` now in `public/models/proving-ground/` are in `src/game/proving-ground/`.
Legend: [x] done · [~] in the repo but not used by the game yet · [ ] not uploaded.

## Drawn on the robot (any wheeled build)
- [x] Chassis: Light plates (Light hull), Medium frame (Standard and Sealed), Heavy frame (Heavy and Armored). Sealed and Armored are tinted.
- [x] 65 mm wheel and TT gear motor on all four corners (all three motor sizes)
- [x] HC-SR04 (front and side rangefinders), Uno R3 (both computers), 4 x AA holder (all three batteries)
- [x] MPU-6050 (Gyroscope), LR360 (Lidar scanner), QE20 (Odometer), Manipulator arm (Grabber), Wiring harness (Medium frame builds)
- [x] Workshop room (Workshop background) and the home screen robot

## In the Hardware bench only (no matching part in the game yet)
- [x] SG90 servo, FPV camera, pan-tilt mount, manipulator tool library
- [x] B8 brushless motor (the motor sizes draw the TT motor; large brushless is not simulated)
- [x] Differential (closed and cutaway), modular gearbox (closed and open), suspension axle and corner, forklift attachment

## Catalogue parts with no model yet
- Hulls: [ ] Sealed and [ ] Armored have no frame of their own (they reuse Medium and Heavy)
- Drives: [ ] Treads, [ ] Legs body (servos exist), [ ] Hover pads
- Computers: [ ] Fast computer (it is drawn as the same Uno)
- Batteries: [ ] larger packs for Medium and Large (all draw the 4 x AA holder)
- Sensors: [ ] Ground scanner, [ ] Goal beacon, [ ] Bump sensor, [ ] Motion radar, [ ] Positioning unit, [ ] Transit scanner, [ ] Cargo and switch scanner, [ ] Dock finder, [ ] Anemometer, [ ] Slip meter (these draw nothing on the robot)
- Extras: [ ] Solar panel, [ ] Shield plating, [ ] Flotation skirts, [ ] Crash bumpers, [ ] Repair nanites, [ ] Scout bay, [ ] Ballast
- Electronics: [ ] TB6612FNG as `.glb` (only the `.blend` exists), [ ] L298N driver (the Arduino mode's default wiring), [ ] bump switch, [ ] breadboard or power switch if wanted

## Not uploaded at all
- [ ] Arena scenery (rocks, walls, belts, crushers, gates and the rest are still procedural)
- [ ] Goal beacon, charging pad, crates
