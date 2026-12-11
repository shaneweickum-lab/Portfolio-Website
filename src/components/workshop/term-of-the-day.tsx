import Link from "next/link";
import { ArrowRight, BookOpenText } from "lucide-react";
import { supabaseServer } from "@/lib/supabase/server";
import { glossaryCategoryLabel } from "./glossary/categories";

interface Row {
  slug: string;
  term: string;
  category: string;
  short_definition: string;
}

/** Whole days since the Unix epoch (UTC): the same value all day, so everyone sees the same term. */
function utcDayNumber(): number {
  return Math.floor(Date.now() / 86_400_000);
}

/** A compact "term of the day" card. Picks deterministically by UTC date; renders nothing if the glossary is empty. */
export async function TermOfTheDay() {
  const { data, error } = await supabaseServer()
    .from("glossary_terms")
    .select("slug, term, category, short_definition")
    .order("slug", { ascending: true })
    .limit(1000);
  if (error) console.error("Term of the day query failed:", error);
  const rows = (data ?? []) as Row[];
  if (rows.length === 0) return null;

  const t = rows[utcDayNumber() % rows.length];

  return (
    <Link href={`/workshop/glossary/${t.slug}`} className="arcane-card block p-6">
      <p className="eyebrow mb-3">
        <BookOpenText size={14} /> Term of the day
      </p>
      <div className="mb-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h3 className="break-words font-display text-2xl font-semibold text-foreground">{t.term}</h3>
        <span className="text-xs text-faint">{glossaryCategoryLabel(t.category)}</span>
      </div>
      <p className="leading-relaxed text-muted">{t.short_definition}</p>
      <p className="mt-4 inline-flex items-center gap-1.5 text-sm text-signal">
        Read the full explanation <ArrowRight size={14} />
      </p>
    </Link>
  );
}
