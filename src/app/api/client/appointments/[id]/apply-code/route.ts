import { after, NextRequest, NextResponse } from "next/server";
import { requireClient } from "@/lib/auth/client";
import { rateLimit } from "@/lib/rate-limit";
import { supabaseServer } from "@/lib/supabase/server";
import { UUID_RE } from "@/lib/validate";
import { formatBusinessTime } from "@/lib/agenda";
import { checkCode, describe } from "@/lib/promo";
import { pendingCount, sendAdminPush } from "@/lib/push";

/**
 * Puts a code on a session that is booked but not yet paid for. Reprices it; a code that covers the whole price
 * confirms the session at once. One code per booking.
 */
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { session, error } = await requireClient();
  if (error) return error;
  const limited = await rateLimit(request, "promo-apply-appt", 10, 10 * 60_000);
  if (limited) return limited;
  const { id } = await params;
  if (!UUID_RE.test(id)) return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  let body: { code?: unknown } = {};
  try { body = await request.json(); } catch { /* empty */ }

  const db = supabaseServer();
  const { data: appt } = await db
    .from("appointments").select("id, status, scheduled_at, amount_usd, service:services(id, name, price_usd)")
    .eq("id", id).eq("client_id", session.clientId).maybeSingle();
  if (!appt) return NextResponse.json({ error: "Appointment not found" }, { status: 404 });
  if (appt.status !== "pending_payment") return NextResponse.json({ error: "Only a session that is waiting for payment can take a code" }, { status: 400 });
  const service = (Array.isArray(appt.service) ? appt.service[0] : appt.service) as { id: string; name: string; price_usd: number } | null;
  if (!service) return NextResponse.json({ error: "Appointment not found" }, { status: 404 });

  const { data: already } = await db.from("promo_redemptions").select("id").eq("appointment_id", id).limit(1);
  if (already?.length) return NextResponse.json({ error: "A code has already been applied to this session" }, { status: 400 });

  const check = await checkCode(body.code, { type: "appointment", service }, session.clientId);
  if (!check.ok) return NextResponse.json({ error: check.error }, { status: 400 });

  const { error: rErr } = await db.from("promo_redemptions").insert({
    code_id: check.promo.id, client_id: session.clientId, appointment_id: id, amount_before: Number(service.price_usd), amount_after: check.final,
  });
  if (rErr) return NextResponse.json({ error: rErr.code === "23505" ? "You have already used that code" : "Could not apply that code" }, { status: rErr.code === "23505" ? 400 : 500 });
  const { data: took } = await db.rpc("promo_take_use", { p_id: check.promo.id });
  if (!took) {
    await db.from("promo_redemptions").delete().eq("appointment_id", id);
    return NextResponse.json({ error: "That code has just been fully used" }, { status: 409 });
  }

  const free = check.final <= 0;
  const now = new Date().toISOString();
  const { data: updated, error: uErr } = await db.from("appointments")
    .update(free ? { status: "confirmed", amount_usd: 0, updated_at: now } : { amount_usd: check.final, updated_at: now })
    .eq("id", id).eq("client_id", session.clientId).eq("status", "pending_payment").select("id").maybeSingle();
  if (uErr || !updated) {
    // The booking changed under us (for instance it was released). Give the use back.
    await db.from("promo_redemptions").delete().eq("appointment_id", id);
    return NextResponse.json({ error: "That session can no longer take a code" }, { status: 409 });
  }

  after(async () => {
    await sendAdminPush("bookings", {
      title: free ? "Session confirmed with a code ✦" : "Booking price changed by a code",
      body: `${service.name} · ${formatBusinessTime(appt.scheduled_at, true)} · $${check.final.toFixed(0)} (code)`,
      url: "/admin/appointments",
      tag: `booking-${id}`,
      badge: await pendingCount(),
    });
  });
  return NextResponse.json({ label: describe(check.promo), final: check.final, confirmed: free });
}
