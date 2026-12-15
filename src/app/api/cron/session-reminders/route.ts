import { NextRequest, NextResponse } from "next/server";
import { cronAuthorized } from "@/lib/cron";
import { sendClientPush } from "@/lib/push";
import { supabaseServer } from "@/lib/supabase/server";
import { reminderWhen } from "@/lib/reminders";

const WINDOW_MS = 36 * 60 * 60_000;

/**
 * Daily job (Vercel Cron): one reminder per confirmed session starting in the next 36 hours.
 * Safe to run more often: each booking is reminded once (moving a session resets it).
 */
export async function GET(request: NextRequest) {
  if (!cronAuthorized(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const db = supabaseServer();
  const now = Date.now();
  const { data, error } = await db
    .from("appointments")
    .select("id, client_id, scheduled_at, timezone, client:clients(timezone), service:services(name)")
    .eq("status", "confirmed")
    .is("reminder_sent_at", null)
    .gt("scheduled_at", new Date(now).toISOString())
    .lte("scheduled_at", new Date(now + WINDOW_MS).toISOString())
    .order("scheduled_at", { ascending: true })
    .limit(200);
  if (error) {
    console.error("Reminder query error:", error);
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }

  let reminded = 0, delivered = 0;
  for (const a of data ?? []) {
    // Claim it first so two overlapping runs can't both send.
    const { data: claimed } = await db.from("appointments").update({ reminder_sent_at: new Date().toISOString() })
      .eq("id", a.id).is("reminder_sent_at", null).select("id");
    if (!claimed?.length) continue;
    reminded++;
    const client = (Array.isArray(a.client) ? a.client[0] : a.client) as { timezone: string | null } | null;
    const service = (Array.isArray(a.service) ? a.service[0] : a.service) as { name: string } | null;
    const tz = a.timezone || client?.timezone || "UTC";
    delivered += await sendClientPush(a.client_id, "sessions", {
      title: "Your session is coming up ✦",
      body: `${service?.name ?? "Your session"}, ${reminderWhen(a.scheduled_at, tz, now)}.`,
      url: "/client/appointments",
      tag: `remind-${a.id}`,
    });
  }
  return NextResponse.json({ reminded, delivered });
}
