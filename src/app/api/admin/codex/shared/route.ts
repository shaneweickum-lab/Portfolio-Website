import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { supabaseServer } from "@/lib/supabase/server";

/** Profiles clients have chosen to share. Private (unshared) profiles are never returned here. */
export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;
  const { data, error } = await supabaseServer().from("codex_profiles")
    .select("id, label, birth_name, birth_date, hebrew_name, shared_at, client:clients(id, name, email)")
    .not("shared_at", "is", null).order("shared_at", { ascending: false }).limit(200);
  if (error) return NextResponse.json({ error: "Failed to load shared profiles" }, { status: 500 });
  return NextResponse.json(data ?? []);
}
