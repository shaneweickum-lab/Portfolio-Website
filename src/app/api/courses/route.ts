import { NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";
import { COURSE_COLUMNS } from "@/lib/learning";

// Public catalogue: published courses with a lesson count. Never returns lesson content.
export async function GET() {
  const supabase = supabaseServer();
  const { data: courses, error } = await supabase
    .from("courses").select(COURSE_COLUMNS).eq("published", true)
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
