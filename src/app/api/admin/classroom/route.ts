import { NextRequest, NextResponse, after } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { cleanPost, isSchool } from "@/lib/classroom";
import { sendClientPush } from "@/lib/push";
import { supabaseServer } from "@/lib/supabase/server";

const COLS = "id, school, kind, title, body, url, pinned, published, created_at";

/** ?school=magick|technology. Everything on that school's board, including unpublished drafts. */
export async function GET(request: NextRequest) {
  const denied = await requireAdmin(); if (denied) return denied;
  const school = request.nextUrl.searchParams.get("school");
  if (!isSchool(school)) return NextResponse.json({ error: "Choose a school" }, { status: 400 });
  const { data, error } = await supabaseServer().from("classroom_posts").select(COLS).eq("school", school)
    .order("pinned", { ascending: false }).order("created_at", { ascending: false }).limit(200);
  if (error) return NextResponse.json({ error: "Failed to load the board" }, { status: 500 });
  return NextResponse.json(data ?? []);
}

/** Creates a post. A new announcement also sends a push to that school's students (once, when published). */
export async function POST(request: NextRequest) {
  const denied = await requireAdmin(); if (denied) return denied;
  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request" }, { status: 400 }); }
  const c = cleanPost(body);
  if (!c.ok) return NextResponse.json({ error: c.error }, { status: 400 });
  const db = supabaseServer();
  const { data, error } = await db.from("classroom_posts").insert(c.value).select(COLS).single();
  if (error || !data) return NextResponse.json({ error: "Could not save the post" }, { status: 500 });
  if (data.kind === "announcement" && data.published) {
    const wing = data.school === "technology" ? "tech" : "spiritual";
    after(async () => {
      const { data: rows } = await db.from("enrollments").select("client_id, course:courses(wing)").eq("status", "active");
      const ids = [...new Set((rows ?? []).filter((e) => { const c2 = Array.isArray(e.course) ? e.course[0] : e.course; return c2?.wing === wing; }).map((e) => e.client_id))];
      await Promise.allSettled(ids.map((id) => sendClientPush(id, "sessions", { title: "A note from your teacher", body: data.title, url: `/client/classroom/${data.school}`, tag: `board-${data.id}` })));
    });
  }
  return NextResponse.json(data, { status: 201 });
}
