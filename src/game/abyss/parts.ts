/**
 * Into the Abyss: parts for a small uncrewed submersible. Masses in kg, volumes in m^3, power in watts, energy in watt-hours,
 * pressure ratings in atmospheres (absolute). Numbers are chosen to be plausible for a hobby-to-research ROV and to make the
 * trade-offs teachable; they are not any manufacturer's specification.
 *
 * Buoyancy is the heart of it: the hull displaces water (lift = water density x g x volume) and everything aboard weighs
 * something. Each hull leaves roughly 30 to 40 kg of lift for parts, and the ballast tank floods with water to sink.
 */
import type { PartDef } from "@/engine/pack";

export interface Hull extends PartDef { volume: number; ratingAtm: number; cd: number; area: number; hp: number }
export interface Thruster extends PartDef { thrust: number; power: number }
export interface Battery extends PartDef { wh: number }
export interface Tank extends PartDef { capacity: number }
export interface SubSensor extends PartDef { reads: string[]; power: number }
export interface SubExtra extends PartDef { volume?: number }

export const HULLS: Hull[] = [
  { id: "aluminium", label: "Aluminium cylinder", cost: 20, mass: 175, volume: 0.2, ratingAtm: 21, cd: 0.8, area: 0.28, hp: 100, note: "Light and cheap. Rated to about 21 atm, roughly 200 m of seawater." },
  { id: "steel", label: "Steel cylinder", cost: 35, mass: 314, volume: 0.34, ratingAtm: 61, cd: 0.8, area: 0.4, hp: 160, note: "Rated to about 61 atm, roughly 600 m." },
  { id: "titanium", label: "Titanium sphere", cost: 70, mass: 424, volume: 0.45, ratingAtm: 201, cd: 0.5, area: 0.46, hp: 200, note: "A sphere spreads pressure evenly. Rated to about 201 atm, roughly 2,000 m." },
  { id: "abyssal", label: "Abyssal sphere", cost: 140, mass: 640, volume: 0.66, ratingAtm: 1201, cd: 0.5, area: 0.6, hp: 260, note: "Thick titanium with foam fairing. Rated to about 1,201 atm, deeper than any ocean trench." },
];
export const THRUSTERS: Thruster[] = [
  { id: "small", label: "Small thrusters", cost: 8, mass: 3, thrust: 60, power: 150, note: "60 N each way, 150 W at full power." },
  { id: "medium", label: "Medium thrusters", cost: 14, mass: 5, thrust: 120, power: 320, note: "120 N, 320 W." },
  { id: "large", label: "Large thrusters", cost: 24, mass: 8, thrust: 220, power: 650, note: "220 N, 650 W. Strong and hungry." },
];
export const SUB_BATTERIES: Battery[] = [
  { id: "small", label: "Small battery", cost: 6, mass: 6, wh: 300, note: "300 Wh." },
  { id: "medium", label: "Medium battery", cost: 12, mass: 14, wh: 800, note: "800 Wh." },
  { id: "large", label: "Large battery", cost: 22, mass: 30, wh: 2000, note: "2,000 Wh, and heavy." },
];
export const TANKS: Tank[] = [
  { id: "small", label: "Small ballast tank", cost: 6, mass: 4, capacity: 0.02, note: "Floods 20 litres of water (about 20 kg)." },
  { id: "large", label: "Large ballast tank", cost: 12, mass: 8, capacity: 0.05, note: "Floods 50 litres (about 51 kg)." },
];
export const SUB_SENSORS: SubSensor[] = [
  { id: "depth", label: "Depth gauge", cost: 2, mass: 0.5, power: 1, reads: ["depth", "pressure", "vspeed"], note: "Depth in metres, pressure in atmospheres, vertical speed (up is positive)." },
  { id: "altimeter", label: "Altimeter sonar", cost: 8, mass: 1, power: 5, reads: ["altitude"], note: "Distance to the seabed straight below, up to 80 m (otherwise 80)." },
  { id: "sonar", label: "Forward sonar", cost: 10, mass: 1.5, power: 8, reads: ["front"], note: "Distance to rock or seabed ahead, in the direction you last moved, up to 60 m." },
  { id: "pinger", label: "Pinger receiver", cost: 8, mass: 0.5, power: 2, reads: ["target_dx", "target_dy", "target_dist"], note: "The target's acoustic pinger: how far ahead (dx) and how far below (dy) it is, in metres." },
  { id: "current", label: "Current meter", cost: 5, mass: 0.5, power: 1, reads: ["current"], note: "The water's horizontal speed where you are (m/s, positive pushes you forward)." },
];
export const SUB_EXTRAS: SubExtra[] = [
  { id: "foam", label: "Syntactic foam block", cost: 10, mass: 12, volume: 0.03, note: "Adds 30 litres of buoyancy for 12 kg: about 19 kg of extra lift." },
  { id: "tether", label: "Tether to the ship", cost: 10, mass: 5, note: "Power from the surface (the battery is not used) but you cannot go more than the cable length from the ship." },
  { id: "drop_weight", label: "Drop weight", cost: 3, mass: 25, note: "25 kg of steel. drop() releases it once, for a fast ascent. Real deep submersibles use exactly this." },
];

export const ABYSS_SLOTS = { hull: HULLS, thrusters: THRUSTERS, battery: SUB_BATTERIES, tank: TANKS, sensors: SUB_SENSORS, extras: SUB_EXTRAS };

export interface SubDesign {
  hull: string; thrusters: string; battery: string; tank: string;
  sensors: string[]; extras: string[];
  program: string;
}

export const STARTER_SUB_PROGRAM = `// Runs 10 times a second.
// thrust(forward, up): each from -1 to 1.  ballast(level): 0 = empty (float), 1 = full (sink).
let up = 0;
if (sense.target_dy > 2) {
  ballast(1);
} else {
  ballast(0.5);
  up = clamp(-sense.target_dy * 0.2, -1, 1);
}
thrust(clamp(sense.target_dx * 0.05, -1, 1), up);`;

export const DEFAULT_SUB: SubDesign = { hull: "aluminium", thrusters: "small", battery: "small", tank: "small", sensors: ["depth", "pinger"], extras: [], program: STARTER_SUB_PROGRAM };

const by = <T extends PartDef>(list: T[], id: string) => list.find((p) => p.id === id);
export interface SubStats { cost: number; mass: number; volume: number; hull: Hull; thruster: Thruster; battery: Battery; tank: Tank; sensors: SubSensor[]; extras: SubExtra[]; hotelPower: number }

export function subStats(d: SubDesign): SubStats | null {
  const hull = by(HULLS, d.hull), thruster = by(THRUSTERS, d.thrusters), battery = by(SUB_BATTERIES, d.battery), tank = by(TANKS, d.tank);
  if (!hull || !thruster || !battery || !tank) return null;
  const sensors = SUB_SENSORS.filter((s) => d.sensors.includes(s.id));
  const extras = SUB_EXTRAS.filter((x) => d.extras.includes(x.id));
  const parts: PartDef[] = [hull, thruster, battery, tank, ...sensors, ...extras];
  return {
    cost: parts.reduce((a, p) => a + p.cost, 0),
    mass: parts.reduce((a, p) => a + p.mass, 0),
    volume: hull.volume + extras.reduce((a, x) => a + (x.volume ?? 0), 0),
    hull, thruster, battery, tank, sensors, extras,
    hotelPower: 20 + sensors.reduce((a, s) => a + s.power, 0),
  };
}
