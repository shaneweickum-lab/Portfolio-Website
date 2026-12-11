import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { supabaseServer } from "@/lib/supabase/server";

export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;

  const { data, error } = await supabaseServer()
    .from("appointments")
    .select(
      `id, status, scheduled_at, duration_minutes, timezone, amount_usd,
       payment_received_at, created_at,
       client:clients(id, name, email),
       service:services(id, name)`
    )
    .order("scheduled_at", { ascending: false })
    .limit(500);

  if (error) {
    console.error("Admin appointments error:", error);
    return NextResponse.json({ error: "Failed to load appointments" }, { status: 500 });
  }
  return NextResponse.json(data);
}
