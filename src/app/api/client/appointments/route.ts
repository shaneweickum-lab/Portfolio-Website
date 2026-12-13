import { NextResponse } from "next/server";
import { requireClient } from "@/lib/auth/client";
import { supabaseServer } from "@/lib/supabase/server";
import { loadRules } from "@/lib/schedule";
import { clientChangeBlocked } from "@/lib/client-booking";

export async function GET() {
  const { session, error } = await requireClient();
  if (error) return error;

  const supabase = supabaseServer();
  const { data: auth } = await supabase
    .from("auth_users").select("verified").eq("client_id", session.clientId).single();

  // Unverified accounts (email already had bookings) see nothing until verified.
  if (!auth?.verified) return NextResponse.json({ appointments: [], needsVerification: true });

  const [{ data, error: dbError }, rules] = await Promise.all([
    supabase
      .from("appointments")
      .select("id, status, scheduled_at, duration_minutes, timezone, amount_usd, reading_summary, numerology, reschedule_count, cancelled_by, cancel_reason, payment_received_at, service:services(id, name)")
      .eq("client_id", session.clientId)
      .order("scheduled_at", { ascending: false }),
    loadRules(supabase),
  ]);

  if (dbError) return NextResponse.json({ error: "Failed to load appointments" }, { status: 500 });
  const appointments = (data ?? []).map((a) => ({
    ...a,
    can_cancel: clientChangeBlocked(a, rules, "cancel") === null,
    can_reschedule: clientChangeBlocked(a, rules, "reschedule") === null,
  }));
  return NextResponse.json({
    appointments,
    needsVerification: false,
    policy: { change_notice_hours: rules.change_notice_hours, allow_client_cancel: rules.allow_client_cancel, allow_client_reschedule: rules.allow_client_reschedule, max_reschedules: rules.max_reschedules },
  });
}
