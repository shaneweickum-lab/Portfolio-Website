import { supabaseServer } from "@/lib/supabase/server";

/**
 * Which services can be booked right now, by (lower-cased) service name, for the static marketing pages.
 * Anything not in the database, or not clearly bookable, is treated as "coming soon", so a failed lookup
 * never advertises something that can't be booked.
 */
export async function loadBookableNames(): Promise<Set<string>> {
  try {
    const { data, error } = await supabaseServer().from("services").select("name").eq("active", true).eq("coming_soon", false);
    if (error) throw error;
    return new Set((data ?? []).map((s) => String(s.name).toLowerCase()));
  } catch (err) {
    console.error("Service availability lookup failed:", err);
    return new Set();
  }
}

export const isBookable = (names: Set<string>, title: string) => names.has(title.toLowerCase());

/** Current price and length for a set of services, by lower-cased name, so marketing copy never drifts from the admin. */
export async function loadServiceTerms(names: string[]): Promise<Map<string, { price: number; minutes: number }>> {
  const out = new Map<string, { price: number; minutes: number }>();
  try {
    const { data, error } = await supabaseServer().from("services").select("name, price_usd, duration_minutes").eq("active", true);
    if (error) throw error;
    const want = new Set(names.map((n) => n.toLowerCase()));
    for (const s of data ?? []) {
      const k = String(s.name).toLowerCase();
      if (want.has(k)) out.set(k, { price: Number(s.price_usd), minutes: Number(s.duration_minutes) });
    }
  } catch (err) { console.error("Service terms lookup failed:", err); }
  return out;
}
