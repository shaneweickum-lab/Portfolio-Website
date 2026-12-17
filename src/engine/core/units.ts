/**
 * Physical constants in SI units. Exact values are marked exact; the others are standard reference values (CODATA, IAU,
 * NASA fact sheets) rounded for a game. Check against a primary source before quoting them in teaching material.
 */
export const G = 6.6743e-11; // gravitational constant, m^3 kg^-1 s^-2 (CODATA 2018)
export const G0 = 9.80665; // standard gravity, m/s^2 (exact, by definition)
export const ATM = 101325; // standard atmosphere, Pa (exact, by definition)
export const AU = 1.495978707e11; // astronomical unit, m (exact, IAU 2012)
export const DAY = 86400; // s
export const RHO_SEAWATER = 1025; // typical surface seawater density, kg/m^3 (varies with salinity and temperature)
export const RHO_FRESHWATER = 1000; // kg/m^3, approximately, near 4 °C
export const RHO_AIR_SEA_LEVEL = 1.225; // kg/m^3, International Standard Atmosphere at 15 °C

export const toKm = (m: number) => m / 1000;
export const toAtm = (pa: number) => pa / ATM;
export const toDeg = (rad: number) => (rad * 180) / Math.PI;
export const toRad = (deg: number) => (deg * Math.PI) / 180;
