# Proving Ground 3D asset checklist

Checked against `main` on 2026-12-19. 26 `.glb` and 5 `.blend` files are in `src/game/proving-ground/`.
Legend: [x] done · [~] in the repo but not used by the game yet · [ ] not uploaded.

## Drawn in the game now
- [x] Light chassis (`TPG_Light_Chassis.glb`), used for every wheeled build, tinted per hull
- [x] Traction wheel 65 mm, TT gear motor (all three motor sizes use it)
- [x] HC-SR04 ultrasonic (front and side rangefinders)
- [x] Arduino Uno R3 (both computers), 4 x AA holder (all three batteries)
- [x] MPU-6050 (Gyroscope), robotics workshop room

## In the viewer only (copied to public/, registered, not on the robot)
- [~] SG90 servo (for the walker's legs), FPV camera, pan-tilt mount
- [~] LR360 lidar (matches the Lidar scanner sensor), QE20 encoder (matches the Odometer sensor)

## Uploaded, not yet processed (no public copy, not in the viewer)
Each needs joining by material first (hundreds of meshes, 60k to 205k triangles).
- [~] Medium chassis (Standard hull), Heavy chassis (Heavy hull)
- [~] B8 brushless motor (Large motor?)
- [~] Manipulator arm and tool library (Grabber?)
- [~] Wiring harness
- [~] Forklift assembly, differential (closed and cutaway), modular gearbox (open and closed), suspension axle and corner: no matching part in the catalogue yet. Which parts are these for?

## Catalogue parts with no model yet
- Hulls: [ ] Sealed, [ ] Armored
- Drives: [ ] Treads, [ ] Legs body (servos exist), [ ] Hover pads
- Computers: [ ] Fast computer (it is drawn as the same Uno)
- Batteries: [ ] larger packs for Medium and Large (all draw the 4 x AA holder)
- Sensors: [ ] Ground scanner, [ ] Goal beacon, [ ] Bump sensor, [ ] Motion radar, [ ] Positioning unit, [ ] Transit scanner, [ ] Cargo and switch scanner, [ ] Dock finder, [ ] Anemometer, [ ] Slip meter
- Extras: [ ] Solar panel, [ ] Shield plating, [ ] Flotation skirts, [ ] Crash bumpers, [ ] Repair nanites, [ ] Scout bay, [ ] Ballast
- Electronics: [ ] TB6612FNG as `.glb` (only the `.blend` exists), [ ] L298N driver (the Arduino mode's default wiring), [ ] bump switch, [ ] breadboard or power switch if wanted

## Not uploaded at all
- [ ] Arena scenery (rocks, walls, belts, crushers, gates and the rest are still procedural)
- [ ] Goal beacon, charging pad, crates
