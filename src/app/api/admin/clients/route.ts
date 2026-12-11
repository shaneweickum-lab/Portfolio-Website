import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { supabaseServer } from "@/lib/supabase/server";

export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;

  const { data, error } = await supabaseServer()
    .from("clients")
    .select("id, name, email, timezone, created_at, appointments(count)")
    .order("created_at", { ascending: false })
    .limit(1000);

  if (error) {
    console.error("Admin clients error:", error);
    return NextResponse.json({ error: "Failed to load clients" }, { status: 500 });
  }
  return NextResponse.json(data);
}
