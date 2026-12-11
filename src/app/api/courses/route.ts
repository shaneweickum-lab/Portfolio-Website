import { NextRequest, NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";
import { COURSE_COLUMNS, isWing } from "@/lib/learning";

// Public catalogue: published courses for one wing (default "spiritual"; pass ?wing=tech for the
// Workshop) with a lesson count. Never returns lesson content.
export async function GET(request: NextRequest) {
  const wingParam = request.nextUrl.searchParams.get("wing") ?? "spiritual";
  if (!isWing(wingParam)) return NextResponse.json({ error: "Unknown wing" }, { status: 400 });

  const supabase = supabaseServer();
  const { data: courses, error } = await supabase
    .from("courses").select(COURSE_COLUMNS).eq("published", true).eq("wing", wingParam)
    .order("featured", { ascending: false }).order("created_at", { ascending: true });
  if (error) {
    console.error("Courses error:", error);
    return NextResponse.json({ error: "Could not load courses" }, { status: 500 });
  }
  const ids = (courses ?? []).map((c) => c.id);
  const counts = new Map<string, number>();
  if (ids.length) {
    const { data: lessons } = await supabase
      .from("lessons").select("course_id").in("course_id", ids).eq("published", true);
    for (const l of lessons ?? []) counts.set(l.course_id, (counts.get(l.course_id) ?? 0) + 1);
  }
  return NextResponse.json((courses ?? []).map((c) => ({ ...c, lesson_count: counts.get(c.id) ?? 0 })));
}
