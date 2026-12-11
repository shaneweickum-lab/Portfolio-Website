import { cache } from "react";
import { supabaseServer } from "@/lib/supabase/server";

export interface GlossarySummary {
  slug: string;
  term: string;
  category: string;
  short_definition: string;
  aliases: string[];
  featured: boolean;
}

export interface GlossaryFull extends GlossarySummary {
  explanation: string;
  example: string | null;
  related: string[];
}

/** First letter used for the A–Z grouping ("#" for anything that isn't A–Z). */
export function termLetter(term: string): string {
  const c = term.trim().charAt(0).toUpperCase();
  return /[A-Z]/.test(c) ? c : "#";
}

const byTerm = (a: { term: string }, b: { term: string }) =>
  a.term.localeCompare(b.term, "en", { sensitivity: "base" });

/** Every term (without long explanations), alphabetical. Returns null if the query failed. */
export const getAllTerms = cache(async (): Promise<GlossarySummary[] | null> => {
  const { data, error } = await supabaseServer()
    .from("glossary_terms")
    .select("slug, term, category, short_definition, aliases, featured")
    .limit(1000);
  if (error || !data) {
    console.error("Glossary query failed:", error);
    return null;
  }
  return (data as GlossarySummary[])
    .map((r) => ({ ...r, aliases: r.aliases ?? [], featured: Boolean(r.featured) }))
    .sort(byTerm);
});

/** One term with its full explanation, or null when missing. */
export const getTermBySlug = cache(async (slug: string): Promise<GlossaryFull | null> => {
  if (!/^[a-z0-9-]{1,120}$/.test(slug)) return null;
  const { data, error } = await supabaseServer()
    .from("glossary_terms")
    .select("slug, term, category, short_definition, explanation, example, aliases, related, featured")
    .eq("slug", slug)
    .maybeSingle();
  if (error) console.error("Glossary term query failed:", error);
  if (!data) return null;
  const r = data as GlossaryFull;
  return { ...r, aliases: r.aliases ?? [], related: r.related ?? [], featured: Boolean(r.featured) };
});
