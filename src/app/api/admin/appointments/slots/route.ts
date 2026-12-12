import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { supabaseServer } from "@/lib/supabase/server";
import { loadSchedule } from "@/lib/schedule";
import { BUSINESS_TIMEZONE, dayWindow, openStartsOnBusinessDate, parseDate } from "@/lib/slots";
import { UUID_RE } from "@/lib/validate";

/** Open start times on a business-clock date (?date=YYYY-MM-DD&duration=60&ignore=<appointment id>), ignoring notice and horizon. */
export async function GET(request: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const sp = request.nextUrl.searchParams;
  const d = parseDate(sp.get("date"));
  const duration = Number(sp.get("duration") ?? 60);
  const ignore = sp.get("ignore");
  if (!d || !Number.isInteger(duration) || duration < 5 || duration > 600 || (ignore && !UUID_RE.test(ignore))) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  const win = dayWindow(d);
  const s = await loadSchedule(win.from, win.to, supabaseServer());
  const relaxed = { ...s, rules: { ...s.rules, min_notice_minutes: 0, max_days_ahead: 730, booking_paused: false, max_per_day: null } };
  const slots = openStartsOnBusinessDate(d.y, d.m, d.d, duration, relaxed, Date.now(), ignore ?? undefined).map((ms) => ({
    time: new Date(ms).toISOString(),
    display: new Date(ms).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: BUSINESS_TIMEZONE }),
  }));
  return NextResponse.json({ slots });
}
