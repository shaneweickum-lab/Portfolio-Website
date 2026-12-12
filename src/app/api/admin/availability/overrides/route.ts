import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { supabaseServer } from "@/lib/supabase/server";
import { parseRanges } from "@/lib/schedule";
import { sessionsBetween } from "@/lib/admin-schedule";
import { BUSINESS_TIMEZONE, addDays, parseDate, ymdKey, zonedTimeToUtc } from "@/lib/slots";

/**
 * Sets the hours for a date or a run of dates (time off, a holiday, a special late day).
 * Body: { from, to?, closed: true } or { from, to?, ranges: [[start, end], …] }, plus an optional note.
 * Replaces any override already on those dates. Returns sessions already booked inside closed time.
 */
export async function POST(request: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;
  let body: { from?: unknown; to?: unknown; closed?: unknown; ranges?: unknown; note?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const from = parseDate(body.from), to = parseDate(body.to ?? body.from);
  if (!from || !to) return NextResponse.json({ error: "Choose valid dates" }, { status: 400 });
  const fromKey = ymdKey(from.y, from.m, from.d), toKey = ymdKey(to.y, to.m, to.d);
  if (toKey < fromKey) return NextResponse.json({ error: "The end date must be on or after the start date" }, { status: 400 });
  const closed = body.closed === true;
  const ranges = closed ? [] : parseRanges(body.ranges);
  if (!closed && (!ranges || ranges.length === 0)) return NextResponse.json({ error: "Add at least one time range, or mark the day closed" }, { status: 400 });
  const note = typeof body.note === "string" ? body.note.trim().slice(0, 200) || null : null;

  const dates: string[] = [];
  for (let d = from; dates.length < 400; d = addDays(d.y, d.m, d.d, 1)) {
    const k = ymdKey(d.y, d.m, d.d);
    if (k > toKey) break;
    dates.push(k);
  }
  if (dates.length > 366) return NextResponse.json({ error: "Choose a year or less" }, { status: 400 });

  type Row = { date: string; start_minute: number | null; end_minute: number | null; note: string | null };
  const rows: Row[] = dates.flatMap((date): Row[] => closed
    ? [{ date, start_minute: null, end_minute: null, note }]
    : ranges!.map(([a, b]) => ({ date, start_minute: a, end_minute: b, note })));
  const db = supabaseServer();
  const del = await db.from("availability_overrides").delete().in("date", dates);
  if (del.error) return NextResponse.json({ error: "Could not save" }, { status: 500 });
  const ins = await db.from("availability_overrides").insert(rows);
  if (ins.error) {
    console.error("Override save error:", ins.error);
    return NextResponse.json({ error: "Could not save" }, { status: 500 });
  }

  // Sessions already booked on these dates that are now outside the hours.
  const end = addDays(to.y, to.m, to.d, 1);
  const booked = await sessionsBetween(zonedTimeToUtc(from.y, from.m, from.d, 0, BUSINESS_TIMEZONE), zonedTimeToUtc(end.y, end.m, end.d, 0, BUSINESS_TIMEZONE));
  const conflicts = booked.filter((a) => {
    if (closed) return true;
    const p = new Intl.DateTimeFormat("en-US", { timeZone: BUSINESS_TIMEZONE, hourCycle: "h23", hour: "2-digit", minute: "2-digit" }).formatToParts(new Date(a.scheduled_at));
    const s = Number(p.find((x) => x.type === "hour")?.value) * 60 + Number(p.find((x) => x.type === "minute")?.value);
    return !ranges!.some(([x, y]) => s >= x && s + a.duration_minutes <= y);
  });
  return NextResponse.json({ ok: true, dates: dates.length, conflicts }, { status: 201 });
}

/** Removes the override on ?date=YYYY-MM-DD (the weekly hours apply again). */
export async function DELETE(request: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const d = parseDate(request.nextUrl.searchParams.get("date"));
  if (!d) return NextResponse.json({ error: "Invalid date" }, { status: 400 });
  const { error } = await supabaseServer().from("availability_overrides").delete().eq("date", ymdKey(d.y, d.m, d.d));
  if (error) return NextResponse.json({ error: "Could not remove" }, { status: 500 });
  return NextResponse.json({ ok: true });
}
