import { after, NextRequest, NextResponse } from "next/server";
import { formatBusinessTime } from "@/lib/agenda";
import { pendingCount, sendAdminPush } from "@/lib/push";
import { supabaseServer } from "@/lib/supabase/server";
import { rateLimit } from "@/lib/rate-limit";
import { isValidTimezone, normalizeEmail, UUID_RE } from "@/lib/validate";
import { loadSchedule } from "@/lib/schedule";
import { SLOT_MESSAGES, slotProblem } from "@/lib/slots";
import { checkCode, normalizeCode } from "@/lib/promo";
import { buildSnapshot, numerologyProblem, type NumerologyInput } from "@/lib/numerology-booking";

interface BookingRequest {
  service_id?: unknown;
  scheduled_at?: unknown;
  timezone?: unknown;
  client_name?: unknown;
  client_email?: unknown;
  client_notes?: unknown;
  /** Optional: { birth_name, birth_date, current_name? } the client wants to discuss in the session. */
  numerology?: unknown;
  /** Optional promo code. */
  code?: unknown;
}

export async function POST(request: NextRequest) {
  const limited = await rateLimit(request, "booking", 10, 10 * 60_000);
  if (limited) return limited;

  let body: BookingRequest;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const email = normalizeEmail(body.client_email);
  const name = typeof body.client_name === "string" ? body.client_name.trim() : "";
  const notes = typeof body.client_notes === "string" ? body.client_notes.trim().slice(0, 2000) : null;
  const when = typeof body.scheduled_at === "string" ? new Date(body.scheduled_at) : null;

  if (typeof body.service_id !== "string" || !UUID_RE.test(body.service_id)) {
    return NextResponse.json({ error: "Please choose a service" }, { status: 400 });
  }
  if (!when || Number.isNaN(when.getTime())) {
    return NextResponse.json({ error: "Please choose a time" }, { status: 400 });
  }
  if (!isValidTimezone(body.timezone)) return NextResponse.json({ error: "Invalid timezone" }, { status: 400 });
  if (!name || name.length > 120) return NextResponse.json({ error: "Please enter your name" }, { status: 400 });
  if (!email) return NextResponse.json({ error: "Please enter a valid email" }, { status: 400 });

  let numInput: NumerologyInput | null = null;
  if (body.numerology != null) {
    const n = body.numerology as Record<string, unknown>;
    if (typeof n !== "object" || typeof n.birth_name !== "string" || typeof n.birth_date !== "string" || (n.current_name != null && typeof n.current_name !== "string")) {
      return NextResponse.json({ error: "Please check the numbers you're bringing to the session" }, { status: 400 });
    }
    numInput = { birth_name: n.birth_name, birth_date: n.birth_date, current_name: (n.current_name as string | undefined) ?? null };
    const now = new Date();
    // A day of slack either way so a client in any time zone can't be told their birthday is "in the future".
    const problem = numerologyProblem(numInput, { y: now.getUTCFullYear(), m: now.getUTCMonth() + 1, d: now.getUTCDate() + 1 });
    if (problem) return NextResponse.json({ error: problem }, { status: 400 });
  }
  const supabase = supabaseServer();

  const { data: service } = await supabase
    .from("services").select("*").eq("id", body.service_id).eq("active", true).single();
  if (!service) return NextResponse.json({ error: "Service not found" }, { status: 404 });
  if (service.coming_soon) return NextResponse.json({ error: "This service isn't open for booking yet" }, { status: 409 });

  // The time must be a slot we actually offer (working hours, on the slot grid, within the booking
  // window) and must not collide with any other booking, buffer or blocked time.
  const schedule = await loadSchedule(when.getTime() - 86_400_000, when.getTime() + 86_400_000, supabase);
  const problem = slotProblem(when.getTime(), service.duration_minutes, schedule);
  if (problem) {
    return NextResponse.json({ error: SLOT_MESSAGES[problem] }, { status: problem === "taken" || problem === "day_full" ? 409 : 400 });
  }

  let { data: client } = await supabase.from("clients").select("id").eq("email", email).maybeSingle();
  if (!client) {
    const { data: created, error } = await supabase
      .from("clients").insert({ name, email, timezone: body.timezone }).select("id").single();
    if (error || !created) {
      console.error("Client creation error:", error);
      return NextResponse.json({ error: "Failed to create client record" }, { status: 500 });
    }
    client = created;
  }

  // A promo code: a discount, or a free session that is confirmed straight away.
  let amount = Number(service.price_usd);
  let promoId: string | null = null;
  if (normalizeCode(body.code)) {
    const check = await checkCode(body.code, { type: "appointment", service }, client.id);
    if (!check.ok) return NextResponse.json({ error: check.error }, { status: 400 });
    amount = check.final;
    promoId = check.promo.id;
  }
  const free = promoId !== null && amount <= 0;

  const { data: appointment, error: appointmentError } = await supabase
    .from("appointments")
    .insert({
      client_id: client.id,
      service_id: service.id,
      scheduled_at: when.toISOString(),
      duration_minutes: service.duration_minutes,
      timezone: body.timezone,
      amount_usd: amount,
      client_notes: notes,
      numerology: numInput ? buildSnapshot(numInput, { at: when.toISOString(), timezone: body.timezone as string }) : null,
      status: free ? "confirmed" : "pending_payment",
      cash_app_qr_sent_at: free ? null : new Date().toISOString(),
    })
    .select("id, scheduled_at, status, amount_usd")
    .single();

  if (appointmentError) {
    // 23505 / 23P01 = unique or exclusion violation from the double-booking guards
    if (appointmentError.code === "23505" || appointmentError.code === "23P01") {
      return NextResponse.json({ error: "This time slot was just taken. Please pick another." }, { status: 409 });
    }
    console.error("Appointment creation error:", appointmentError);
    return NextResponse.json({ error: "Failed to create appointment" }, { status: 500 });
  }

  if (promoId) {
    // Record the use (unique per person), then take it atomically so a last use can't go to two people.
    const { error: redErr } = await supabase.from("promo_redemptions").insert({
      code_id: promoId, client_id: client.id, appointment_id: appointment.id, amount_before: Number(service.price_usd), amount_after: amount,
    });
    const { data: taken } = redErr ? { data: false } : await supabase.rpc("promo_take_use", { p_id: promoId });
    if (redErr || !taken) {
      if (!redErr) await supabase.from("promo_redemptions").delete().eq("code_id", promoId).eq("client_id", client.id);
      await supabase.from("appointments").delete().eq("id", appointment.id);
      return NextResponse.json({ error: "That code has just been used up. Please try again without it." }, { status: 409 });
    }
  }

  // Tell Shane's phone (after the response, so a notification problem never affects the booking). The text
  // leaves out the client's name and notes: it can appear on a lock screen.
  after(async () => {
    await sendAdminPush("bookings", {
      title: "New booking request ✦",
      body: `${service.name} · ${formatBusinessTime(when.toISOString(), true)} · $${amount.toFixed(0)}${promoId ? " (code)" : ""}`,
      url: "/admin/appointments?status=pending_payment",
      tag: `booking-${appointment.id}`,
      badge: await pendingCount(),
    });
  });

  const cashAppTag = process.env.NEXT_PUBLIC_CASH_APP_TAG || "$shane0423";
  return NextResponse.json(
    {
      appointment,
      payment_url: free ? null : `https://cash.app/${cashAppTag}/${amount}`,
      hold_hours: schedule.rules.hold_hours,
      message: free ? "Your session is confirmed." : "Appointment requested. Complete payment to confirm it.",
    },
    { status: 201 }
  );
}
