import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { supabaseServer } from "@/lib/supabase/server";
import { parseRanges } from "@/lib/schedule";

/** Replaces the weekly hours. Body: { days: { "0": [[540, 1080]], "1": [], … } } for all seven weekdays. */
export async function PUT(request: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;
  let body: { days?: Record<string, unknown> };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  if (!body.days || typeof body.days !== "object") return NextResponse.json({ error: "Missing days" }, { status: 400 });
  const rows: { weekday: number; start_minute: number; end_minute: number }[] = [];
  for (let wd = 0; wd < 7; wd++) {
    const ranges = parseRanges(body.days[String(wd)] ?? []);
    if (!ranges) return NextResponse.json({ error: "Each day's hours must be in order, on 5-minute marks, and not overlap" }, { status: 400 });
    for (const [a, b] of ranges) rows.push({ weekday: wd, start_minute: a, end_minute: b });
  }
  const db = supabaseServer();
  // Replace in two steps; on an insert failure, put the old hours back.
  const { data: old } = await db.from("availability_rules").select("weekday, start_minute, end_minute");
  const del = await db.from("availability_rules").delete().gte("weekday", 0);
  if (del.error) return NextResponse.json({ error: "Could not save hours" }, { status: 500 });
  if (rows.length) {
    const ins = await db.from("availability_rules").insert(rows);
    if (ins.error) {
      if (old?.length) await db.from("availability_rules").insert(old);
      console.error("Weekly hours save error:", ins.error);
      return NextResponse.json({ error: "Could not save hours" }, { status: 500 });
    }
  }
  return NextResponse.json({ ok: true, ranges: rows.length });
}
