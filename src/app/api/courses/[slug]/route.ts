import { NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";
import { findPublishedCourse, isSlug, LESSON_LIST_COLUMNS } from "@/lib/learning";

// Public syllabus: titles, summaries and durations only — no lesson content.
export async function GET(_req: Request, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  if (!isSlug(slug)) return NextResponse.json({ error: "Course not found" }, { status: 404 });
  const course = await findPublishedCourse(slug);
  if (!course) return NextResponse.json({ error: "Course not found" }, { status: 404 });
  const { data: lessons, error } = await supabaseServer()
    .from("lessons").select(LESSON_LIST_COLUMNS)
    .eq("course_id", course.id).eq("published", true).order("order_index", { ascending: true });
  if (error) return NextResponse.json({ error: "Could not load course" }, { status: 500 });
  return NextResponse.json({ ...course, lessons: lessons ?? [] });
}
