import { NextResponse } from "next/server";
import { requireClient } from "@/lib/auth/client";
import { classroomsOff, isSchool } from "@/lib/classroom";
import { supabaseServer } from "@/lib/supabase/server";

/** The teacher's board for one school. Students with an open course in that school can read it. */
export async function GET(_r: Request, ctx: { params: Promise<{ school: string }> }) {
  const off = classroomsOff(); if (off) return off;
  const { session, error } = await requireClient();
  if (error) return error;
  const { school } = await ctx.params;
  if (!isSchool(school)) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const db = supabaseServer();
  const wing = school === "technology" ? "tech" : "spiritual";
  const { data: mine } = await db.from("enrollments").select("id, course:courses(wing)").eq("client_id", session.clientId).eq("status", "active");
  const inSchool = (mine ?? []).some((e) => { const c = Array.isArray(e.course) ? e.course[0] : e.course; return c?.wing === wing; });
  if (!inSchool) return NextResponse.json([]);
  const { data, error: e } = await db.from("classroom_posts").select("id, kind, title, body, url, pinned, created_at")
    .eq("school", school).eq("published", true).order("pinned", { ascending: false }).order("created_at", { ascending: false }).limit(100);
  if (e) return NextResponse.json({ error: "Could not load the board" }, { status: 500 });
  return NextResponse.json(data ?? []);
}
