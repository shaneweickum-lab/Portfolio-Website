import { after, NextRequest, NextResponse } from "next/server";
import { requireClient } from "@/lib/auth/client";
import { supabaseServer } from "@/lib/supabase/server";
import { UUID_RE } from "@/lib/validate";
import { loadSchedule } from "@/lib/schedule";
import { SLOT_MESSAGES, slotProblem } from "@/lib/slots";
import { clientChangeBlocked } from "@/lib/client-booking";
import { formatBusinessTime } from "@/lib/agenda";
import { sendAdminPush } from "@/lib/push";

/** A signed-in client moves their own upcoming session to another open time, inside the policy. */
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { session, error } = await requireClient();
  if (error) return error;
  const { id } = await params;
  if (!UUID_RE.test(id)) return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  let body: { scheduled_at?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  const when = typeof body.scheduled_at === "string" ? new Date(body.scheduled_at) : null;
  if (!when || Number.isNaN(when.getTime())) return NextResponse.json({ error: "Choose a new time" }, { status: 400 });

  const db = supabaseServer();
  const { data: auth } = await db.from("auth_users").select("verified").eq("client_id", session.clientId).single();
  if (!auth?.verified) return NextResponse.json({ error: "Please verify your account first" }, { status: 403 });

  const { data: appt } = await db
    .from("appointments").select("id, status, scheduled_at, duration_minutes, reschedule_count, service:services(name)")
    .eq("id", id).eq("client_id", session.clientId).maybeSingle();
  if (!appt) return NextResponse.json({ error: "Appointment not found" }, { status: 404 });

  const schedule = await loadSchedule(when.getTime() - 86_400_000, when.getTime() + 86_400_000, db);
  const blocked = clientChangeBlocked(appt, schedule.rules, "reschedule");
  if (blocked) return NextResponse.json({ error: blocked }, { status: 409 });
  if (when.getTime() === new Date(appt.scheduled_at).getTime()) return NextResponse.json({ error: "That's already your session time" }, { status: 400 });
  const problem = slotProblem(when.getTime(), appt.duration_minutes, schedule, Date.now(), appt.id);
  if (problem) return NextResponse.json({ error: SLOT_MESSAGES[problem] }, { status: problem === "taken" || problem === "day_full" ? 409 : 400 });

  const { data, error: dbError } = await db
    .from("appointments")
    .update({
      scheduled_at: when.toISOString(), rescheduled_from: appt.scheduled_at,
      reschedule_count: appt.reschedule_count + 1, updated_at: new Date().toISOString(), reminder_sent_at: null,
    })
    .eq("id", id).eq("client_id", session.clientId).eq("scheduled_at", appt.scheduled_at)
    .select("id, scheduled_at").maybeSingle();
  if (dbError) {
    if (dbError.code === "23P01" || dbError.code === "23505") return NextResponse.json({ error: SLOT_MESSAGES.taken }, { status: 409 });
    console.error("Client reschedule error:", dbError);
    return NextResponse.json({ error: "Could not move the session" }, { status: 500 });
  }
  if (!data) return NextResponse.json({ error: "The session changed meanwhile. Please reload." }, { status: 409 });

  const service = Array.isArray(appt.service) ? appt.service[0] : appt.service;
  after(async () => {
    await sendAdminPush("bookings", {
      title: "Session rescheduled",
      body: `${service?.name ?? "Session"} moved from ${formatBusinessTime(appt.scheduled_at, true)} to ${formatBusinessTime(data.scheduled_at, true)}`,
      url: `/admin/appointments/${id}`,
      tag: `resched-${id}`,
    });
  });
  return NextResponse.json(data);
}
