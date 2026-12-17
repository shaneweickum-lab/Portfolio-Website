/** Every edition pack the game can load. Only packs with status "playable" are offered to players outside the preview. */
import { ABYSS_PACK } from "@/game/abyss/pack";
import { PROVING_GROUND_PACK } from "./proving-ground";

export const PACKS = [PROVING_GROUND_PACK, ABYSS_PACK] as const;
