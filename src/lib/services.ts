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
