import { NextRequest, NextResponse, after } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { supabaseServer } from "@/lib/supabase/server";
import { releaseCancelledAppointmentCodes } from "@/lib/promo";
import { adminSlotCheck } from "@/lib/admin-schedule";
import { clientWhen, sendClientPush, type ClientPushPayload } from "@/lib/push";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const SELECT = `id, status, scheduled_at, duration_minutes, timezone, amount_usd,
  payment_received_at, payment_method, reading_summary, client_notes, numerology, created_at, updated_at,
  admin_notes, cancelled_at, cancelled_by, cancel_reason, reschedule_count, rescheduled_from, source,
  client:clients(id, name, email, timezone),
  service:services(id, name, description)`;

// action -> [allowed current statuses, new status]
const TRANSITIONS: Record<string, [string[], string]> = {
  confirm: [["pending_payment"], "confirmed"],
  complete: [["confirmed"], "completed"],
  cancel: [["pending_payment", "confirmed"], "cancelled"],
  no_show: [["confirmed", "pending_payment"], "no_show"],
  // Undo a mistaken no-show / completion back to confirmed.
  reopen: [["no_show", "completed"], "confirmed"],
};

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const { id } = await params;
  if (!UUID.test(id)) return NextResponse.json({ error: "Invalid id" }, { status: 400 });

  const { data, error } = await supabaseServer().from("appointments").select(SELECT).eq("id", id).single();
  if (error || !data) return NextResponse.json({ error: "Appointment not found" }, { status: 404 });
  return NextResponse.json(data);
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const { id } = await params;
  if (!UUID.test(id)) return NextResponse.json({ error: "Invalid id" }, { status: 400 });

  let body: { action?: string; reading_summary?: string; admin_notes?: unknown; reason?: unknown; scheduled_at?: unknown; force?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const supabase = supabaseServer();
  const update: Record<string, unknown> = { updated_at: new Date().toISOString() };

  if (body.action !== undefined) {
    const rule = TRANSITIONS[body.action];
    if (!rule) return NextResponse.json({ error: "Unknown action" }, { status: 400 });
    const { data: current } = await supabase.from("appointments").select("status, scheduled_at, payment_received_at").eq("id", id).single();
    if (!current) return NextResponse.json({ error: "Appointment not found" }, { status: 404 });
    if (!rule[0].includes(current.status)) {
      return NextResponse.json(
        { error: `Cannot ${body.action} an appointment that is ${current.status.replace("_", " ")}` },
        { status: 409 }
      );
    }
    if (body.action === "no_show" && new Date(current.scheduled_at).getTime() > Date.now()) {
      return NextResponse.json({ error: "A session can only be marked a no-show once its start time has passed" }, { status: 409 });
    }
    update.status = rule[1];
    if (body.action === "confirm") update.payment_received_at = new Date().toISOString();
    if (body.action === "cancel") {
      update.cancelled_at = new Date().toISOString();
      update.cancelled_by = "admin";
      update.cancel_reason = typeof body.reason === "string" ? body.reason.trim().slice(0, 500) || null : null;
    }
  }

  if (body.scheduled_at !== undefined) {
    const when = typeof body.scheduled_at === "string" ? Date.parse(body.scheduled_at) : NaN;
    if (!Number.isFinite(when)) return NextResponse.json({ error: "Choose a new time" }, { status: 400 });
    const { data: cur } = await supabase.from("appointments").select("status, scheduled_at, duration_minutes, reschedule_count").eq("id", id).single();
    if (!cur) return NextResponse.json({ error: "Appointment not found" }, { status: 404 });
    if (!["pending_payment", "confirmed"].includes(cur.status)) return NextResponse.json({ error: "Only upcoming sessions can be moved" }, { status: 409 });
    if (when !== new Date(cur.scheduled_at).getTime()) {
      const check = await adminSlotCheck(when, cur.duration_minutes, body.force === true, id);
      if (check.problem) return NextResponse.json({ error: check.message, code: check.problem === "overlap" ? "overlap" : "outside_rules" }, { status: 409 });
      update.scheduled_at = new Date(when).toISOString();
      update.rescheduled_from = cur.scheduled_at;
      update.reschedule_count = cur.reschedule_count + 1;
      update.reminder_sent_at = null; // remind again for the new time
    }
  }

  if (body.admin_notes !== undefined) {
    if (body.admin_notes !== null && (typeof body.admin_notes !== "string" || body.admin_notes.length > 5000)) {
      return NextResponse.json({ error: "Notes are too long" }, { status: 400 });
    }
    update.admin_notes = (body.admin_notes as string | null)?.trim() || null;
  }

  let hadReading = true;
  if (body.reading_summary !== undefined) {
    if (typeof body.reading_summary !== "string" || body.reading_summary.length > 20000) {
      return NextResponse.json({ error: "Invalid reading summary" }, { status: 400 });
    }
    update.reading_summary = body.reading_summary;
    const { data: prev } = await supabase.from("appointments").select("reading_summary").eq("id", id).single();
    hadReading = Boolean(prev?.reading_summary?.trim());
  }

  if (Object.keys(update).length === 1) {
    return NextResponse.json({ error: "Nothing to update" }, { status: 400 });
  }

  const { data, error } = await supabase.from("appointments").update(update).eq("id", id).select(SELECT).single();
  if (error?.code === "23P01" || error?.code === "23505") {
    return NextResponse.json({ error: "Another session is already booked at that time.", code: "overlap" }, { status: 409 });
  }
  if (error || !data) {
    console.error("Admin appointment update error:", error);
    return NextResponse.json({ error: "Failed to update appointment" }, { status: 500 });
  }
  if (body.action === "cancel") await releaseCancelledAppointmentCodes();

  // Let the client know on their phone (never blocks or fails the admin's change).
  const one = <T,>(v: T | T[] | null | undefined) => (Array.isArray(v) ? v[0] : v) ?? null;
  const client = one(data.client as { id: string; timezone: string | null } | { id: string; timezone: string | null }[] | null);
  const service = one(data.service as { name: string } | { name: string }[] | null)?.name ?? "Your session";
  const when = clientWhen(data.scheduled_at, data.timezone || client?.timezone);
  const notes: ClientPushPayload[] = [];
  if (body.action === "confirm") notes.push({ title: "Your session is confirmed ✦", body: `${service} · ${when}`, url: "/client/appointments", tag: `appt-${id}` });
  if (body.action === "cancel") notes.push({ title: "A session was cancelled", body: `${service} on ${when} has been cancelled. Open Sessions for details.`, url: "/client/appointments", tag: `appt-${id}` });
  if (update.scheduled_at && body.action !== "cancel") notes.push({ title: "Your session has moved", body: `${service} is now ${when}.`, url: "/client/appointments", tag: `appt-${id}` });
  if (update.reading_summary !== undefined && !hadReading && String(update.reading_summary).trim()) {
    notes.push({ title: "Your reading is ready ✦", body: `Notes from your ${service} are waiting in Readings.`, url: "/client/readings", tag: `reading-${id}` });
  }
  if (client?.id && notes.length) after(async () => { for (const n of notes) await sendClientPush(client.id, "sessions", n); });

  return NextResponse.json(data);
}
