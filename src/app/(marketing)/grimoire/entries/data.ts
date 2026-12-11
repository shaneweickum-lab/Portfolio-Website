import { supabaseServer } from "@/lib/supabase/server";

export const CATEGORY_LABELS: Record<string, string> = {
  wisdom: "Wisdom",
  practice: "Practice",
  history: "History",
  interpretation: "Interpretation",
};

export function categoryLabel(category: string | null): string {
  if (!category) return "Writing";
  return CATEGORY_LABELS[category] ?? category[0].toUpperCase() + category.slice(1);
}

export interface EntrySummary {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  category: string | null;
  tags: string[] | null;
  featured: boolean;
  published_at: string;
  minutes: number;
}

export interface EntryFull extends EntrySummary {
  content: string;
}

export function readingMinutes(content: string | null | undefined): number {
  const words = (content ?? "").trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}

interface Row {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  category: string | null;
  tags: string[] | null;
  featured: boolean | null;
  published_at: string;
  content: string;
}

function toFull(r: Row): EntryFull {
  return {
    id: r.id,
    title: r.title,
    slug: r.slug,
    excerpt: r.excerpt,
    category: r.category,
    tags: r.tags,
    featured: Boolean(r.featured),
    published_at: r.published_at,
    content: r.content,
    minutes: readingMinutes(r.content),
  };
}

/** Published entries (newest first), without bodies. Returns null if the query failed. */
export async function getPublishedEntries(): Promise<EntrySummary[] | null> {
  const { data, error } = await supabaseServer()
    .from("grimoire_entries")
    .select("id, title, slug, excerpt, category, tags, featured, published_at, content")
    .not("published_at", "is", null)
    .lte("published_at", new Date().toISOString())
    .order("published_at", { ascending: false })
    .limit(200);
  if (error || !data) {
    console.error("Grimoire entries query failed:", error);
    return null;
  }
  // The body is only fetched to estimate reading time; it is not sent to the list page.
  return (data as Row[]).map((r) => {
    const { content: _content, ...rest } = toFull(r);
    void _content;
    return rest;
  });
}

/** One published entry with its body, or null when missing/unpublished. */
export async function getEntryBySlug(slug: string): Promise<EntryFull | null> {
  if (!/^[a-z0-9-]{1,120}$/.test(slug)) return null;
  const { data, error } = await supabaseServer()
    .from("grimoire_entries")
    .select("id, title, slug, excerpt, category, tags, featured, published_at, content")
    .eq("slug", slug)
    .not("published_at", "is", null)
    .lte("published_at", new Date().toISOString())
    .maybeSingle();
  if (error) console.error("Grimoire entry query failed:", error);
  return data ? toFull(data as Row) : null;
}
