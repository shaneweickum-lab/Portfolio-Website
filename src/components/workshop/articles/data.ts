import { supabaseServer } from "@/lib/supabase/server";

export const ARTICLE_CATEGORY_LABELS: Record<string, string> = {
  explainer: "Explainer",
  "how-to": "How-to",
  opinion: "Opinion",
  "build-log": "Build log",
};

export function articleCategoryLabel(category: string | null): string {
  if (!category) return "Field note";
  return ARTICLE_CATEGORY_LABELS[category] ?? category[0].toUpperCase() + category.slice(1);
}

export interface ArticleSummary {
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

export interface ArticleFull extends ArticleSummary {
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

const COLUMNS = "id, title, slug, excerpt, category, tags, featured, published_at, content";

function toFull(r: Row): ArticleFull {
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

/** Published articles (newest first), without bodies. Returns null if the query failed. */
export async function getPublishedArticles(): Promise<ArticleSummary[] | null> {
  const { data, error } = await supabaseServer()
    .from("articles")
    .select(COLUMNS)
    .not("published_at", "is", null)
    .lte("published_at", new Date().toISOString())
    .order("published_at", { ascending: false })
    .limit(200);
  if (error || !data) {
    console.error("Articles query failed:", error);
    return null;
  }
  // The body is fetched only to estimate reading time; it is not sent to the list page.
  return (data as Row[]).map((r) => {
    const { content: _content, ...rest } = toFull(r);
    void _content;
    return rest;
  });
}

/** One published article with its body, or null when missing/unpublished. */
export async function getArticleBySlug(slug: string): Promise<ArticleFull | null> {
  if (!/^[a-z0-9-]{1,120}$/.test(slug)) return null;
  const { data, error } = await supabaseServer()
    .from("articles")
    .select(COLUMNS)
    .eq("slug", slug)
    .not("published_at", "is", null)
    .lte("published_at", new Date().toISOString())
    .maybeSingle();
  if (error) console.error("Article query failed:", error);
  return data ? toFull(data as Row) : null;
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });
}
