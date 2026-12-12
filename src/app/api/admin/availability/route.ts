import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { supabaseServer } from "@/lib/supabase/server";
import { loadSchedule } from "@/lib/schedule";
import { addDays, dateInZone, openStartsOnBusinessDate, parseDate, windowsFor } from "@/lib/slots";

/** Weekly hours, date overrides, blocked time, booking rules, and a two-week preview of open times. */
export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const db = supabaseServer();
    const now = Date.now();
    const today = dateInZone(now);
    const [weekly, overrides, blocks] = await Promise.all([
      db.from("availability_rules").select("weekday, start_minute, end_minute").order("weekday").order("start_minute"),
      db.from("availability_overrides").select("id, date, start_minute, end_minute, note").gte("date", today).order("date").order("start_minute"),
      db.from("busy_blocks").select("id, starts_at, ends_at, note").gte("ends_at", new Date(now).toISOString()).order("starts_at"),
    ]);
    const schedule = await loadSchedule(now, now + 15 * 86_400_000, db);
    const t = parseDate(today)!;
    const preview = Array.from({ length: 14 }, (_, i) => {
      const d = addDays(t.y, t.m, t.d, i);
      const key = `${d.y}-${String(d.m).padStart(2, "0")}-${String(d.d).padStart(2, "0")}`;
      const booked = schedule.busy.filter((b) => dateInZone(new Date(b.scheduled_at).getTime()) === key).length;
      return {
        date: key,
        windows: windowsFor(d.y, d.m, d.d, schedule),
        override: schedule.overrides.has(key),
        open_60: openStartsOnBusinessDate(d.y, d.m, d.d, 60, schedule, now).length,
        booked,
      };
    });
    return NextResponse.json({
      rules: schedule.rules,
      weekly: weekly.data ?? [],
      overrides: overrides.data ?? [],
      blocks: blocks.data ?? [],
      preview,
      timezone: process.env.BUSINESS_TIMEZONE || "America/New_York",
    });
  } catch (err) {
    console.error("Admin availability error:", err);
    return NextResponse.json({ error: "Failed to load availability" }, { status: 500 });
  }
}
