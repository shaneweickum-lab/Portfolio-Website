/**
 * Briefing text generated from a map recipe. It names kinds and counts only, never positions, so the player knows what to
 * prepare for but not where it is. Used by the curriculum ladder and by player-made challenges.
 */
import type { GenConfig, Range } from "./world";

export interface Intel { hazards: string[]; terrain: string[]; objects: string[] }

const count = (r: Range) => (r[0] === r[1] ? `${r[0]}` : `${r[0]} to ${r[1]}`);
const plural = (r: Range, one: string, many: string) => (r[1] === 1 ? one : many);
const has = (r: Range | undefined): r is Range => !!r && r[1] > 0;

export function intelFor(g: GenConfig): Intel {
  const levels = g.levels ?? 1;
  const per = levels > 1 ? " per floor" : "";
  const hazards: string[] = [], terrain: string[] = [], objects: string[] = [];
  if (has(g.pits)) hazards.push(`${count(g.pits)} bottomless ${plural(g.pits, "pit", "pits")}${per}, positions unknown`);
  if (has(g.rocks)) hazards.push(`${count(g.rocks)} ${plural(g.rocks, "boulder", "boulders")}${per}, layout unknown`);
  if (has(g.floods)) terrain.push(`${count(g.floods)} tide ${plural(g.floods, "channel", "channels")} that run top to bottom of the map and fill and drain on a cycle. Water slows you and damages you unless you have flotation.`);
  if (has(g.shutters)) terrain.push(`${count(g.shutters)} sliding ${plural(g.shutters, "shutter", "shutters")}: full-height walls with a gap that slides up and down every few seconds.`);
  if (has(g.belts)) terrain.push(`${count(g.belts)} conveyor ${plural(g.belts, "belt", "belts")}${per} that push sideways (up or down the map) and reverse direction every few seconds.`);
  if (has(g.winds)) terrain.push(`${count(g.winds)} wind ${plural(g.winds, "belt", "belts")} running top to bottom of the map, with gusts that swing north then south. Light robots and hover pads are pushed hardest.`);
  if (has(g.crushers)) objects.push(`${count(g.crushers)} ${plural(g.crushers, "crusher", "crushers")} stamping in from the top or bottom of the map on a cycle. Contact costs 35 damage.`);
  if (has(g.sweepers)) objects.push(`${count(g.sweepers)} sweeper ${plural(g.sweepers, "arm", "arms")} turning on solid posts. A hit costs 30 damage.`);
  if (has(g.rollers)) objects.push(`${count(g.rollers)} rolling ${plural(g.rollers, "boulder", "boulders")} moving back and forth along straight lanes. A hit costs 20 damage and shoves you.`);
  if (has(g.drones)) objects.push(`${count(g.drones)} patrol ${plural(g.drones, "drone", "drones")}${per} sweeping back and forth along a line. A hit costs 25 damage.`);
  if (levels > 1) {
    const ways = [g.stairs ? "a staircase (only treads and legs can climb it)" : "", g.elevator ? "an elevator with a call button on each floor and a ride button inside" : ""].filter(Boolean);
    terrain.push(`${levels} floors joined by ${ways.join(" and ") || "connectors"}, positions unknown. The goal is on the top floor.`);
  }
  if (g.gate) terrain.push("A wall across the arena with one doorway, shut until something drives onto a floor button on the start side, position unknown. It stays open for 14 seconds.");
  if (g.cargo) terrain.push("A crate on the start side. Fit a grabber, grab() it and carry it: the goal only counts with the crate inside the goal zone.");
  if (g.checkpoints) terrain.push(`${g.checkpoints} checkpoint zones, spread west to east in the order you must visit them. The goal only counts after all of them.`);
  if (g.chargers) terrain.push(`${g.chargers} charging ${g.chargers === 1 ? "station" : "stations"}, positions unknown. Park on one, nearly still, and it refills your battery at about 12 energy a second. A dock finder points to the nearest.`);
  if (g.align) terrain.push("The beacon is straight ahead of you, due east.");
  if (!hazards.length && !terrain.length && !objects.length) hazards.push("Nothing in the way: open ground.");
  return { hazards, terrain, objects };
}
