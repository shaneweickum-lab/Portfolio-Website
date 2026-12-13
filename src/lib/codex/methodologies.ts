import type { Methodology } from "./types";
import { PYTHAGOREAN_METHOD, PYTHAGOREAN_VERSION } from "./pythagorean";
import { CHALDEAN_METHOD, CHALDEAN_VERSION } from "./chaldean";
import { RUNIC_VERSION } from "./runic/calculate";

export const METHODOLOGIES: Methodology[] = [
  { id: PYTHAGOREAN_METHOD, version: PYTHAGOREAN_VERSION, tradition: "pythagorean", name: "Pythagorean (modern Western)", classification: "modern-esoteric",
    summary: "A = 1 to I = 9, repeating. Name parts reduced separately; Life Path reduced by month, day and year.", masters: "Keeps 11, 22 and 33 by default; configurable.", sources: ["burkert1972", "decoz2001"] },
  { id: CHALDEAN_METHOD, version: CHALDEAN_VERSION, tradition: "chaldean", name: "Chaldean (Cheiro compound)", classification: "modern-esoteric",
    summary: "Letters 1 to 8 (none is 9). The whole name is added and the compound total is read before reduction.", masters: "None; compound numbers carry the meaning.", sources: ["cheiro1926", "robson2008"] },
  { id: "runic.elder.ordinal", version: RUNIC_VERSION, tradition: "runic", name: "Elder Futhark (24), ordinal", classification: "scholarly-interpretation",
    summary: "Position of each rune in the row, summed; frequency and ætt distribution reported.", masters: "None applied.", sources: ["barnes2012", "looijenga2003"] },
  { id: "runic.younger.ordinal", version: RUNIC_VERSION, tradition: "runic", name: "Younger Futhark (16), ordinal", classification: "scholarly-interpretation",
    summary: "As above for the Viking Age row. The three ættir are not applied.", masters: "None applied.", sources: ["barnes2012", "page2006"] },
  { id: "runic.futhorc.ordinal", version: RUNIC_VERSION, tradition: "runic", name: "Anglo-Saxon Futhorc (29), ordinal", classification: "scholarly-interpretation",
    summary: "As above for the Old English Rune Poem row; the inventory varies by source.", masters: "None applied.", sources: ["page2006", "halsall1981"] },
];
