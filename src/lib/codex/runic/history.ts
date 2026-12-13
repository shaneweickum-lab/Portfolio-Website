import type { HistoricalClass } from "../types";

/**
 * Short notes about runic sources. Each entry says what is documented, what is interpretation, and whom to
 * check. These are written from general knowledge and have NOT yet been checked against the editions listed in
 * docs/codex/BIBLIOGRAPHY.md: the author must verify each before anything is published as scholarship.
 */
export interface HistoryNote {
  id: string;
  title: string;
  classification: HistoricalClass;
  text: string;
  sources: string[];
  verified: boolean;
}

export const RUNE_HISTORY: HistoryNote[] = [
  { id: "kylver", title: "The Kylver stone", classification: "historically-documented", sources: ["barnes2012", "looijenga2003"], verified: false,
    text: "A stone slab from a grave at Kylver on Gotland (about the 4th to 5th century) carries a full Elder Futhark row, one of the few surviving complete rows. Why a complete row was inscribed in a grave is not known, and explanations are interpretation." },
  { id: "ordinal", title: "Rune order is attested; rune numbers are not", classification: "scholarly-interpretation", sources: ["barnes2012", "page2006"], verified: false,
    text: "The fixed order of the rune row is documented. No early source is known to the Codex that assigns a numeric value to each rune and adds them to read a name. The ordinal sum is therefore a modern method of calculation applied to a historical row, and the Codex treats it so." },
  { id: "aett", title: "The three ættir", classification: "historically-documented", sources: ["barnes2012"], verified: false,
    text: "Full-row inscriptions show the Elder Futhark in a stable order, divided in later usage into three groups of eight. The group names come from the first rune of each; the division is documented, readings of the groups are modern." },
  { id: "reduction", title: "Younger Futhark reduction", classification: "historically-documented", sources: ["barnes2012", "page2006"], verified: false,
    text: "Between the Elder and Younger rows the inventory shrank from 24 to 16 runes, so single runes stand for several sounds. This is why Viking Age spellings look so different from modern ones." },
  { id: "futhorc", title: "Anglo-Saxon Futhorc", classification: "historically-documented", sources: ["page2006", "halsall1981"], verified: false,
    text: "English and Frisian inscriptions extended the row with extra runes for sounds in Old English. The number of runes varies by source, which is why the Codex marks the Futhorc inventory as variable." },
  { id: "modern", title: "Modern runic divination", classification: "modern-esoteric", sources: [], verified: false,
    text: "Divinatory use of runes in its present form is a modern development. The Codex presents it as modern practice, not as a surviving ancient tradition." },
];
