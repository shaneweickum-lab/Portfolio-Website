import type { MetadataRoute } from "next";
import { getPublishedEntries } from "@/app/(marketing)/grimoire/entries/data";
import { WORKSHOP_ENABLED } from "@/lib/features";
import { NUMBERS } from "@/data/numerology";

export const revalidate = 3600;

const SITE = (process.env.NEXT_PUBLIC_SITE_URL || "https://shaneweickum.com").replace(/\/$/, "");

/** Public pages only. Workshop (AI) pages stay out while the Workshop is hidden. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages: [string, number][] = [
    ["/", 1], ["/divination", 0.9], ["/cleansing", 0.9], ["/appointments", 0.9], ["/grimoire", 0.8],
    ["/grimoire/tarot", 0.7], ["/grimoire/runes", 0.7], ["/grimoire/iching", 0.7], ["/grimoire/entries", 0.7],
    ["/grimoire/numerology", 0.8], ["/grimoire/numerology/calculator", 0.8],
    ["/dreamwell", 0.7], ["/academy", 0.7], ["/journey", 0.6], ["/ethics", 0.5], ["/privacy", 0.3], ["/terms", 0.3],
  ];
  if (WORKSHOP_ENABLED) {
    pages.push(["/home", 0.9], ["/workshop", 0.8], ["/workshop/tutoring", 0.7], ["/workshop/courses", 0.7], ["/workshop/glossary", 0.6], ["/workshop/patterns", 0.6], ["/workshop/articles", 0.6], ["/workshop/projects", 0.6]);
  }
  for (const m of NUMBERS) pages.push([`/grimoire/numerology/${m.slug}`, 0.6]);
  const out: MetadataRoute.Sitemap = pages.map(([p, priority]) => ({ url: `${SITE}${p === "/" ? "" : p}`, priority, changeFrequency: "weekly" }));
  const entries = await getPublishedEntries().catch(() => null);
  for (const e of entries ?? []) {
    out.push({ url: `${SITE}/grimoire/entries/${e.slug}`, lastModified: e.published_at, priority: 0.6, changeFrequency: "monthly" });
  }
  return out;
}
