import { NextResponse } from "next/server";
import { requireClient } from "@/lib/auth/client";
import { supabaseServer } from "@/lib/supabase/server";
import { LESSON_LIST_COLUMNS, requireEnrollment } from "@/lib/learning";

// Enrolled only: the lesson list (no content) with completion state.
export async function GET(_req: Request, ctx: { params: Promise<{ slug: string }> }) {
  const { session, error } = await requireClient();
  if (error) return error;
  const { slug } = await ctx.params;
  const check = await requireEnrollment(session.clientId, slug);
  if (!check.ok) return check.response;

  const supabase = supabaseServer();
  const [{ data: lessons }, { data: done }, { data: enrollment }, { data: cert }] = await Promise.all([
    supabase.from("lessons").select(LESSON_LIST_COLUMNS)
      .eq("course_id", check.course.id).eq("published", true).order("order_index", { ascending: true }),
    supabase.from("student_progress").select("lesson_id, completed_at")
      .eq("enrollment_id", check.enrollmentId).not("completed_at", "is", null),
    supabase.from("enrollments").select("progress_percent, completed_at, enrolled_at").eq("id", check.enrollmentId).single(),
    supabase.from("certificates").select("id, issued_at").eq("enrollment_id", check.enrollmentId).maybeSingle(),
  ]);
  const doneIds = new Set((done ?? []).map((d) => d.lesson_id));
  return NextResponse.json({
    course: { title: check.course.title, slug: check.course.slug, description: check.course.description, level: check.course.level, duration_weeks: check.course.duration_weeks, wing: check.course.wing },
    progress_percent: enrollment?.progress_percent ?? 0,
    completed_at: enrollment?.completed_at ?? null,
    certificate: cert ? { id: cert.id, issued_at: cert.issued_at } : null,
    lessons: (lessons ?? []).map((l) => ({ ...l, completed: doneIds.has(l.id) })),
  });
}
