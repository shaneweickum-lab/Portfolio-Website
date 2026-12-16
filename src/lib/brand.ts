import type { WingKey } from "@/lib/wings";

/**
 * The name each wing shows in the header mark. The AI wing is "DreamWell School of Technology";
 * change it here and it updates the header, the aria label and the short mark.
 */
export interface Brand { first: string; second: string; tag: string; short: [string, string]; label: string; home: string }

export const BRANDS: Record<"knowledge" | "spiritual" | "workshop", Brand> = {
  knowledge: { first: "Dream", second: "Well", tag: "School of Knowledge", short: ["D", "W"], label: "DreamWell School of Knowledge, home", home: "/" },
  spiritual: { first: "Dream", second: "Well", tag: "School of Magick", short: ["D", "W"], label: "DreamWell School of Magick, home", home: "/home" },
  workshop: { first: "Dream", second: "Well", tag: "School of Technology", short: ["D", "W"], label: "DreamWell School of Technology, home", home: "/workshop" },
};

export const brandFor = (wing: WingKey): Brand => (wing === "workshop" ? BRANDS.workshop : wing === "neutral" ? BRANDS.knowledge : BRANDS.spiritual);

/** The schools under the DreamWell School of Knowledge. Add one here and it appears on the front page. */
export interface School { key: string; name: string; href: string | null; blurb: string; live: boolean }
export const SCHOOLS: School[] = [
  { key: "magick", name: "School of Magick", href: "/home", blurb: "Tarot, runes, I Ching, energy cleansing and teaching for reflection and clarity.", live: true },
  { key: "technology", name: "School of Technology", href: "/workshop", blurb: "Tutoring, courses and plain-English guides to AI and the tools that shape our lives.", live: true },
  { key: "philosophy", name: "School of Philosophy", href: null, blurb: "Big questions, old and new, explored plainly.", live: false },
];
