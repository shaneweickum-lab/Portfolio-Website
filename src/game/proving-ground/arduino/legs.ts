/**
 * A four-legged "spider" robot driven by eight hobby servos, the way small quadruped kits are built: each leg has a hip
 * servo that swings the leg forward and back in the horizontal plane, and a knee servo that lifts and lowers the foot.
 *
 * The robot walks only because of what its feet do. Feet that are on the ground stay where they are, so when a hip
 * servo swings a planted foot backward, the body moves forward. Each instant the body velocity is the one that best
 * keeps the planted feet still (least squares); if the feet disagree, they slip. A lifted foot pushes nothing.
 *
 * How this robot is assembled (it matters for the code, as it would on a real one):
 * - Leg order everywhere: 0 front-left, 1 front-right, 2 rear-left, 3 rear-right.
 * - All four hip servos are mounted the same way up, so the same angle change turns every leg the same way round.
 *   Seen from above, a larger angle swings a LEFT leg forward but a RIGHT leg backward (mirror image). Hip 90 points
 *   each leg diagonally out from its corner.
 * - Knee 90 holds the foot on the ground; smaller angles lift it (fully clear by about 50). A foot is in contact at 80
 *   or more.
 *
 * Figures marked ESTIMATE are typical hobby-servo values (SG90 class) and are open to calibration.
 */
export const LEG_NAMES = ["front-left", "front-right", "rear-left", "rear-right"] as const;
/** Servo signal pins: hips on D3–D6, knees on D7–D10 (bump switch D2 and the HC-SR04 on D12/D11 stay as they are). */
export const LEG_WIRING = { hip: [3, 4, 5, 6], knee: [7, 8, 9, 10] } as const;

/** ESTIMATE: an SG90-class servo moves about 60° in 0.1 s at 4.8 V with no load. */
export const SERVO_DEG_PER_S = 600;
/** ESTIMATE: a typical hobby servo travels 0–180° for pulses of about 544–2400 µs (the Servo library's defaults). */
export const PULSE_MIN = 544, PULSE_MAX = 2400;
export const KNEE_CONTACT = 80;
/** Body geometry in centimetres: hips at the corners of a 12 × 12 cm body, foot 10 cm out from the hip. */
const HIP_X = 6, HIP_Y = 6, REACH = 10;
const HIPS: [number, number][] = [[HIP_X, -HIP_Y], [HIP_X, HIP_Y], [-HIP_X, -HIP_Y], [-HIP_X, HIP_Y]];
const BASE_DEG = [-45, 45, -135, 135];

export const pulseToAngle = (us: number) => Math.max(0, Math.min(180, ((us - PULSE_MIN) * 180) / (PULSE_MAX - PULSE_MIN)));

/** Foot position in the body frame (x forward, y right), centimetres. */
function foot(leg: number, hipDeg: number): [number, number] {
  const phi = ((BASE_DEG[leg] + hipDeg - 90) * Math.PI) / 180;
  return [HIPS[leg][0] + Math.cos(phi) * REACH, HIPS[leg][1] + Math.sin(phi) * REACH];
}

export interface LegStep {
  /** Body displacement over the step in the body frame: forward and rightward in centimetres, and turn in radians (+ = right). */
  dx: number; dy: number; dth: number;
  /** Feet on the ground. */
  contacts: number;
  /** "ok", "belly" (fewer than two feet down: the body rests on the ground) or "tipping" (two feet down on one side or one end). */
  support: "ok" | "belly" | "tipping";
  /** How much the servos moved, 0–1 of their top speed, for power draw. */
  effort: number;
}

export class Quadruped {
  /** Actual servo angles, degrees: hips 0–3 then knees 0–3. Servos start where the robot was assembled: standing. */
  readonly angle: number[] = [90, 90, 90, 90, 90, 90, 90, 90];
  /** Advances the servos toward their commanded angles (null = no signal, the servo goes limp and stays put) and returns the body motion. */
  step(dt: number, target: (number | null)[]): LegStep {
    const before = [0, 1, 2, 3].map((i) => foot(i, this.angle[i]));
    let moved = 0;
    const maxMove = SERVO_DEG_PER_S * dt;
    for (let i = 0; i < 8; i++) {
      const tg = target[i];
      if (tg === null) continue;
      const d = Math.max(-maxMove, Math.min(maxMove, tg - this.angle[i]));
      this.angle[i] += d; moved += Math.abs(d);
    }
    const down = [0, 1, 2, 3].filter((i) => this.angle[4 + i] >= KNEE_CONTACT);
    const effort = Math.min(1, moved / (maxMove * 8) * 2);
    let support: LegStep["support"] = "ok";
    if (down.length < 2) support = "belly";
    else if (down.length === 2 && !((down[0] === 0 && down[1] === 3) || (down[0] === 1 && down[1] === 2))) support = "tipping";
    if (support === "belly") return { dx: 0, dy: 0, dth: 0, contacts: down.length, support, effort };
    // Least squares for body motion (dx, dy, dth) that keeps planted feet fixed in the world:
    //   dx - dth*py = -ux,  dy + dth*px = -uy   for each planted foot, u its motion in the body frame.
    const A = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], b = [0, 0, 0];
    const add = (row: number[], rhs: number) => { for (let r = 0; r < 3; r++) { b[r] += row[r] * rhs; for (let c = 0; c < 3; c++) A[r][c] += row[r] * row[c]; } };
    for (const i of down) {
      const [ax, ay] = before[i], [nx, ny] = foot(i, this.angle[i]);
      const px = (ax + nx) / 2, py = (ay + ny) / 2;
      add([1, 0, -py], -(nx - ax));
      add([0, 1, px], -(ny - ay));
    }
    const [dx, dy, dth] = solve3(A, b);
    // Two feet on one side or one end cannot hold the body level: it rocks onto its belly and loses much of the push.
    const k = support === "tipping" ? 0.35 : 1;
    return { dx: dx * k, dy: dy * k, dth: dth * k, contacts: down.length, support, effort };
  }
}

function solve3(A: number[][], b: number[]): [number, number, number] {
  const det = (m: number[][]) => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
  const D = det(A);
  if (Math.abs(D) < 1e-9) return [0, 0, 0];
  const col = (j: number) => A.map((row, r) => row.map((v, c) => (c === j ? b[r] : v)));
  return [det(col(0)) / D, det(col(1)) / D, det(col(2)) / D];
}
