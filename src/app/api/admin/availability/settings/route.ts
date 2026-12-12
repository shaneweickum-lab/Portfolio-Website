import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { supabaseServer } from "@/lib/supabase/server";
import { loadRules } from "@/lib/schedule";

const INTS: [string, number, number][] = [
  ["buffer_minutes", 0, 120], ["min_notice_minutes", 0, 20160], ["max_days_ahead", 1, 365], ["hold_hours", 1, 168],
  ["change_notice_hours", 0, 336], ["max_reschedules", 0, 10],
];
const INTERVALS = [15, 20, 30, 45, 60, 90, 120];
const BOOLS = ["allow_client_cancel", "allow_client_reschedule", "booking_paused"];

/** Booking rules. Send any subset of fields. */
export async function PATCH(request: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const u: Record<string, unknown> = {};
  if (body.slot_interval_minutes !== undefined) {
    const n = Number(body.slot_interval_minutes);
    if (!INTERVALS.includes(n)) return NextResponse.json({ error: "Choose a start-time interval from the list" }, { status: 400 });
    u.slot_interval_minutes = n;
  }
  for (const [k, lo, hi] of INTS) {
    if (body[k] === undefined) continue;
    const n = Number(body[k]);
    if (body[k] === "" || body[k] === null || !Number.isInteger(n) || n < lo || n > hi) return NextResponse.json({ error: `${k.replace(/_/g, " ")} must be a whole number from ${lo} to ${hi}` }, { status: 400 });
    u[k] = n;
  }
  if (body.max_per_day !== undefined) {
    if (body.max_per_day === null || body.max_per_day === "") u.max_per_day = null;
    else {
      const n = Number(body.max_per_day);
      if (!Number.isInteger(n) || n < 1 || n > 50) return NextResponse.json({ error: "Daily limit must be from 1 to 50, or empty for no limit" }, { status: 400 });
      u.max_per_day = n;
    }
  }
  for (const k of BOOLS) {
    if (body[k] === undefined) continue;
    if (typeof body[k] !== "boolean") return NextResponse.json({ error: `Invalid ${k}` }, { status: 400 });
    u[k] = body[k];
  }
  if (body.paused_message !== undefined) {
    if (body.paused_message !== null && typeof body.paused_message !== "string") return NextResponse.json({ error: "Invalid message" }, { status: 400 });
    const m = ((body.paused_message as string | null) ?? "").trim();
    if (m.length > 300) return NextResponse.json({ error: "The message is too long" }, { status: 400 });
    u.paused_message = m || null;
  }
  if (!Object.keys(u).length) return NextResponse.json({ error: "Nothing to change" }, { status: 400 });
  const db = supabaseServer();
  const { error } = await db.from("booking_settings").upsert({ id: true, ...u, updated_at: new Date().toISOString() });
  if (error) {
    console.error("Booking settings error:", error);
    return NextResponse.json({ error: "Could not save" }, { status: 500 });
  }
  return NextResponse.json(await loadRules(db));
}
