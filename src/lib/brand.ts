import type { WingKey } from "@/lib/wings";

/**
 * The name each wing shows in the header mark. The AI wing is "DreamWell School of Artificial Intelligence";
 * change it here and it updates the header, the aria label and the short mark.
 */
export interface Brand { first: string; second: string; tag: string; short: [string, string]; label: string; home: string }

export const BRANDS: Record<"spiritual" | "workshop", Brand> = {
  spiritual: { first: "Dream", second: "Well", tag: "School of Magick", short: ["D", "W"], label: "DreamWell School of Magick, home", home: "/home" },
  workshop: { first: "Dream", second: "Well", tag: "School of Artificial Intelligence", short: ["D", "W"], label: "DreamWell School of Artificial Intelligence, home", home: "/workshop" },
};

export const brandFor = (wing: WingKey): Brand => (wing === "workshop" ? BRANDS.workshop : BRANDS.spiritual);
