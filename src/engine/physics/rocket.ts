/** Rocketry: the rocket equation, staging, thrust and burn time. */
import { G0 } from "../core/units";

/** Tsiolkovsky: delta-v = Isp g0 ln(m0 / mf). Isp in seconds, masses in kg. */
export const deltaV = (isp: number, wetMass: number, dryMass: number) => (dryMass > 0 && wetMass >= dryMass ? isp * G0 * Math.log(wetMass / dryMass) : 0);

/** Propellant needed for a delta-v from a dry mass: m_prop = m_dry (e^(dv / (Isp g0)) - 1). */
export const propellantFor = (dv: number, isp: number, dryMass: number) => dryMass * (Math.exp(dv / (isp * G0)) - 1);

/** Mass flow rate of an engine: mdot = F / (Isp g0). */
export const massFlow = (thrust: number, isp: number) => thrust / (isp * G0);

export const thrustToWeight = (thrust: number, mass: number, g = G0) => thrust / (mass * g);

export interface Stage { dryMass: number; propellant: number; isp: number; thrust: number }

/** Total delta-v of a stack. Stages are listed bottom (fired first) to top; each stage carries everything above it. */
export function stackDeltaV(stages: Stage[], payload: number): { total: number; perStage: number[] } {
  const perStage: number[] = [];
  for (let i = 0; i < stages.length; i++) {
    const above = payload + stages.slice(i + 1).reduce((s, st) => s + st.dryMass + st.propellant, 0);
    const s = stages[i];
    perStage.push(deltaV(s.isp, above + s.dryMass + s.propellant, above + s.dryMass));
  }
  return { total: perStage.reduce((a, b) => a + b, 0), perStage };
}
