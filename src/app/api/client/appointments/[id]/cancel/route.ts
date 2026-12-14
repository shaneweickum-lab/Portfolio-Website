import { after, NextRequest, NextResponse } from "next/server";
import { requireClient } from "@/lib/auth/client";
import { supabaseServer } from "@/lib/supabase/server";
import { UUID_RE } from "@/lib/validate";
import { loadRules } from "@/lib/schedule";
import { clientChangeBlocked } from "@/lib/client-booking";
import { formatBusinessTime } from "@/lib/agenda";
import { releaseCancelledAppointmentCodes } from "@/lib/promo";
import { pendingCount, sendAdminPush } from "@/lib/push";

/** A signed-in client cancels their own upcoming session, inside the cancellation policy. */
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { session, error } = await requireClient();
  if (error) return error;
  const { id } = await params;
  if (!UUID_RE.test(id)) return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  let body: { reason?: unknown } = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }
  const reason = typeof body.reason === "string" ? body.reason.trim().slice(0, 500) || null : null;

  const db = supabaseServer();
  const { data: auth } = await db.from("auth_users").select("verified").eq("client_id", session.clientId).single();
  if (!auth?.verified) return NextResponse.json({ error: "Please verify your account first" }, { status: 403 });

  const { data: appt } = await db
    .from("appointments").select("id, status, scheduled_at, reschedule_count, payment_received_at, service:services(name)")
    .eq("id", id).eq("client_id", session.clientId).maybeSingle();
  if (!appt) return NextResponse.json({ error: "Appointment not found" }, { status: 404 });
  const blocked = clientChangeBlocked(appt, await loadRules(db), "cancel");
  if (blocked) return NextResponse.json({ error: blocked }, { status: 409 });

  const now = new Date().toISOString();
  const { data, error: dbError } = await db
    .from("appointments")
    .update({ status: "cancelled", cancelled_at: now, cancelled_by: "client", cancel_reason: reason, updated_at: now })
    .eq("id", id).eq("client_id", session.clientId).in("status", ["pending_payment", "confirmed"])
    .select("id").maybeSingle();
  if (dbError || !data) return NextResponse.json({ error: "Could not cancel the session" }, { status: 500 });

  await releaseCancelledAppointmentCodes();
  const service = Array.isArray(appt.service) ? appt.service[0] : appt.service;
  after(async () => {
    await sendAdminPush("bookings", {
      title: appt.payment_received_at ? "Paid session cancelled: refund due" : "Session cancelled",
      body: `${service?.name ?? "Session"} · ${formatBusinessTime(appt.scheduled_at, true)} was cancelled by the client`,
      url: `/admin/appointments/${id}`,
      tag: `cancel-${id}`,
      badge: await pendingCount(),
    });
  });
  return NextResponse.json({ ok: true, refund_due: !!appt.payment_received_at });
}
