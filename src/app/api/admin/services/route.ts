import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { supabaseServer } from "@/lib/supabase/server";

export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;

  const { data, error } = await supabaseServer()
    .from("services")
    .select("id, name, description, duration_minutes, price_usd, active, coming_soon, category")
    .order("category").order("price_usd");

  if (error) {
    console.error("Admin services error:", error);
    return NextResponse.json({ error: "Failed to load services" }, { status: 500 });
  }
  return NextResponse.json(data);
}
