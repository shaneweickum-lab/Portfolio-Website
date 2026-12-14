import { NextRequest, NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";
import { rateLimit } from "@/lib/rate-limit";
import { isValidTimezone, UUID_RE } from "@/lib/validate";
import { getSession } from "@/lib/auth/client";
import { loadSchedule } from "@/lib/schedule";
import { dayWindow, monthAvailability, monthWindow, parseDate, slotsForClientDate } from "@/lib/slots";

/**
 * Open times for a service, in the client's timezone.
 *  { service_id, timezone, month: "YYYY-MM" } → { days: { "YYYY-MM-DD": openSlotCount }, policy }
 *  { service_id, timezone, date: "YYYY-MM-DD" } → { slots: [{ time, display }] }
 * `appointment_id` (signed-in client, own appointment) leaves that booking out, for rescheduling it.
 */
export async function POST(request: NextRequest) {
  const limited = await rateLimit(request, "availability", 90, 60_000);
  if (limited) return limited;

  let body: { service_id?: unknown; date?: unknown; month?: unknown; timezone?: unknown; appointment_id?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  if (typeof body.service_id !== "string" || !UUID_RE.test(body.service_id) || !isValidTimezone(body.timezone)) {
    return NextResponse.json({ error: "Missing or invalid fields" }, { status: 400 });
  }
  const timezone = body.timezone;
  const month = typeof body.month === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(body.month) ? body.month : null;
  const date = month ? null : parseDate(body.date);
  if (!month && !date) return NextResponse.json({ error: "Choose a date or month" }, { status: 400 });

  const supabase = supabaseServer();
  const { data: service } = await supabase
    .from("services").select("duration_minutes, coming_soon").eq("id", body.service_id).eq("active", true).single();
  if (!service) return NextResponse.json({ error: "Service not found" }, { status: 404 });
  if (service.coming_soon) return NextResponse.json({ error: "This service isn't open for booking yet" }, { status: 409 });

  let ignoreId: string | undefined;
  if (body.appointment_id !== undefined) {
    const session = await getSession();
    if (typeof body.appointment_id !== "string" || !UUID_RE.test(body.appointment_id) || !session) {
      return NextResponse.json({ error: "Invalid appointment" }, { status: 400 });
    }
    const { data: own } = await supabase.from("appointments").select("id").eq("id", body.appointment_id).eq("client_id", session.clientId).maybeSingle();
    if (!own) return NextResponse.json({ error: "Invalid appointment" }, { status: 400 });
    ignoreId = own.id;
  }

  try {
    if (month) {
      const [y, m] = month.split("-").map(Number);
      const win = monthWindow(y, m);
      const schedule = await loadSchedule(win.from, win.to, supabase);
      const r = schedule.rules;
      return NextResponse.json({
        days: monthAvailability(y, m, timezone, service.duration_minutes, schedule, Date.now(), ignoreId),
        policy: {
          paused: r.booking_paused, paused_message: r.paused_message, max_days_ahead: r.max_days_ahead,
          min_notice_minutes: r.min_notice_minutes, hold_hours: r.hold_hours, change_notice_hours: r.change_notice_hours,
          allow_client_cancel: r.allow_client_cancel, allow_client_reschedule: r.allow_client_reschedule,
        },
      });
    }
    const win = dayWindow(date!);
    const schedule = await loadSchedule(win.from, win.to, supabase);
    const slots = slotsForClientDate(date!, timezone, service.duration_minutes, schedule, Date.now(), ignoreId).map((ms) => ({
      time: new Date(ms).toISOString(),
      display: new Date(ms).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: timezone }),
    }));
    return NextResponse.json({ slots });
  } catch (error) {
    console.error("Availability error:", error);
    return NextResponse.json({ error: "Failed to check availability" }, { status: 500 });
  }
}
