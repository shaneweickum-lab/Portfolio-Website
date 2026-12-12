import { revalidatePath } from "next/cache";
import { supabaseServer } from "@/lib/supabase/server";

export interface PublicTestimonial {
  id: string;
  name: string;
  detail: string | null;
  quote: string;
  rating: number | null;
}

/** Approved testimonials, featured first. Never throws: the section simply hides when empty. */
export async function getPublicTestimonials(limit = 6): Promise<PublicTestimonial[]> {
  try {
    const { data, error } = await supabaseServer()
      .from("testimonials")
      .select("id, name, detail, quote, rating")
      .eq("status", "approved")
      .order("featured", { ascending: false })
      .order("approved_at", { ascending: false })
      .limit(limit);
    if (error) throw error;
    return data ?? [];
  } catch (e) {
    console.error("Testimonials query failed:", e);
    return [];
  }
}

/** Pages that show testimonials; refreshed whenever one is approved, edited or removed. */
export function revalidateTestimonialPages() {
  for (const p of ["/", "/divination", "/cleansing", "/journey"]) revalidatePath(p);
}

/** "Jordan Smith" -> "Jordan S." so clients aren't named in full publicly by default. */
export function publicName(full: string): string {
  const parts = full.trim().split(/\s+/).filter(Boolean);
  if (parts.length < 2) return parts[0]?.slice(0, 40) ?? "A client";
  return `${parts[0].slice(0, 40)} ${parts[parts.length - 1][0].toUpperCase()}.`;
}
