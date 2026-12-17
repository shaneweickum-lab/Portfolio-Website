/**
 * Mechanical animation is a pure function of the recorded run: the replay can scrub to any frame and show the same
 * pose, and animation never feeds back into the simulation.
 */
import { DT } from "../robotics/sim";

/** Wheel angles for every frame: cumulative drive output per side. Pure function of the recorded run, so scrubbing is exact. */
export function wheelAngles(frames: { l: number; r: number; battery: number; integrity: number }[]): { l: Float32Array; r: Float32Array } {
  const l = new Float32Array(frames.length), r = new Float32Array(frames.length);
  const GAIN = 4 / 0.3; // about 4 world units per second at full drive on a 0.3 unit wheel
  for (let i = 1; i < frames.length; i++) {
    const f = frames[i - 1], live = f.battery > 0 && f.integrity > 0;
    l[i] = l[i - 1] + (live ? f.l * GAIN * DT : 0); r[i] = r[i - 1] + (live ? f.r * GAIN * DT : 0);
  }
  return { l, r };
}

