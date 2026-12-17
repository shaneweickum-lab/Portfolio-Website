/**
 * Fixed-step simulation clock. Real time (or any time source) is fed in; the simulation always advances in equal steps, so
 * results do not depend on frame rate. `alpha` is how far between the last two steps the renderer should draw.
 */
export class FixedStep {
  private acc = 0;
  steps = 0;
  constructor(readonly dt: number, private readonly maxStepsPerFrame = 8) {}
  /** Advances by `elapsed` seconds, calling `step(dt)` zero or more times. Returns the interpolation factor 0..1. */
  advance(elapsed: number, step: (dt: number) => void): number {
    this.acc += Math.max(0, elapsed);
    let n = 0;
    while (this.acc >= this.dt && n < this.maxStepsPerFrame) { step(this.dt); this.acc -= this.dt; this.steps++; n++; }
    if (n === this.maxStepsPerFrame) this.acc = Math.min(this.acc, this.dt); // drop time rather than spiral when the machine is too slow
    return this.acc / this.dt;
  }
}
