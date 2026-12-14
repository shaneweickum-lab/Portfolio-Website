import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { supabaseServer } from "@/lib/supabase/server";

export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;
  const { data, error } = await supabaseServer().from("member_profiles").select("client_id, handle, display_name, suspended, created_at, client:clients(email)")
    .order("created_at", { ascending: false }).limit(500);
  if (error) return NextResponse.json({ error: "Failed to load members" }, { status: 500 });
  return NextResponse.json(data ?? []);
}
