import { SPREAD_BY_ID, type Spread } from "@/data/spreads";
import { supabaseServer } from "@/lib/supabase/server";
import { layout } from "@/lib/spread-def";

/** For a built-in spread returns { def: null }; for "custom:<id>" loads the member's own spread as a full layout. */
export async function resolveSpreadFor(clientId: string, spreadId: string): Promise<{ def: Spread | null } | null> {
  if (SPREAD_BY_ID[spreadId]) return { def: null };
  if (spreadId.startsWith("community:")) {
    const { data } = await supabaseServer().from("spread_submissions").select("id, name, blurb, positions").eq("id", spreadId.slice(10)).eq("status", "published").maybeSingle();
    return data ? { def: layout(`community:${data.id}`, data.name, data.blurb, data.positions) } : null;
  }
  if (!spreadId.startsWith("custom:")) return null;
  const { data } = await supabaseServer().from("custom_spreads").select("id, name, blurb, positions").eq("id", spreadId.slice(7)).eq("client_id", clientId).maybeSingle();
  if (!data) return null;
  return { def: layout(`custom:${data.id}`, data.name, data.blurb, data.positions) };
}
