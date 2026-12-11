import { NextResponse } from "next/server";
import { requireClient } from "@/lib/auth/client";
import { supabaseServer } from "@/lib/supabase/server";

export async function GET() {
  const { session, error } = await requireClient();
  if (error) return error;

  const supabase = supabaseServer();
  const { data: auth } = await supabase
    .from("auth_users").select("verified").eq("client_id", session.clientId).single();

  // Unverified accounts (email already had bookings) see nothing until verified.
  if (!auth?.verified) return NextResponse.json({ appointments: [], needsVerification: true });

  const { data, error: dbError } = await supabase
    .from("appointments")
    .select("id, status, scheduled_at, duration_minutes, timezone, amount_usd, reading_summary, service:services(name)")
    .eq("client_id", session.clientId)
    .order("scheduled_at", { ascending: false });

  if (dbError) return NextResponse.json({ error: "Failed to load appointments" }, { status: 500 });
  return NextResponse.json({ appointments: data ?? [], needsVerification: false });
}
