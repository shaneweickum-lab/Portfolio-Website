import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { supabaseServer } from "@/lib/supabase/server";
import { sessionsBetween } from "@/lib/admin-schedule";

/** Blocks a stretch of time (an errand, a personal appointment). Body: { starts_at, ends_at, note? } as ISO instants. */
export async function POST(request: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;
  let body: { starts_at?: unknown; ends_at?: unknown; note?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const s = typeof body.starts_at === "string" ? Date.parse(body.starts_at) : NaN;
  const e = typeof body.ends_at === "string" ? Date.parse(body.ends_at) : NaN;
  if (!Number.isFinite(s) || !Number.isFinite(e) || e <= s) return NextResponse.json({ error: "The end must be after the start" }, { status: 400 });
  if (e - s > 31 * 86_400_000) return NextResponse.json({ error: "For longer time off, close the dates instead" }, { status: 400 });
  if (e < Date.now()) return NextResponse.json({ error: "That time has already passed" }, { status: 400 });
  const note = typeof body.note === "string" ? body.note.trim().slice(0, 200) || null : null;
  const { data, error } = await supabaseServer()
    .from("busy_blocks").insert({ starts_at: new Date(s).toISOString(), ends_at: new Date(e).toISOString(), note }).select("id, starts_at, ends_at, note").single();
  if (error || !data) {
    console.error("Block save error:", error);
    return NextResponse.json({ error: "Could not save" }, { status: 500 });
  }
  return NextResponse.json({ ...data, conflicts: await sessionsBetween(s, e) }, { status: 201 });
}
