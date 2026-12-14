import { NextRequest, NextResponse } from "next/server";
import { requireClient } from "@/lib/auth/client";
import { rateLimit } from "@/lib/rate-limit";
import { supabaseServer } from "@/lib/supabase/server";
import { isSlug, recomputeProgress, requireEnrollment } from "@/lib/learning";
import { findQuiz } from "@/lib/quizzes";

// Idempotent: completing a lesson twice changes nothing and issues one certificate at most.
export async function POST(request: NextRequest, ctx: { params: Promise<{ slug: string; lessonSlug: string }> }) {
  const { session, error } = await requireClient();
  if (error) return error;
  const limited = await rateLimit(request, "lesson-complete", 60, 10 * 60_000);
  if (limited) return limited;

  const { slug, lessonSlug } = await ctx.params;
  const check = await requireEnrollment(session.clientId, slug);
  if (!check.ok) return check.response;
  if (!isSlug(lessonSlug)) return NextResponse.json({ error: "Lesson not found" }, { status: 404 });

  if (findQuiz(slug, lessonSlug)) return NextResponse.json({ error: "Pass the quiz to complete this lesson" }, { status: 400 });

  const supabase = supabaseServer();
  const { data: lesson } = await supabase
    .from("lessons").select("id").eq("course_id", check.course.id).eq("slug", lessonSlug).eq("published", true).maybeSingle();
  if (!lesson) return NextResponse.json({ error: "Lesson not found" }, { status: 404 });

  const { error: upsertError } = await supabase.from("student_progress").upsert(
    { enrollment_id: check.enrollmentId, lesson_id: lesson.id, completed_at: new Date().toISOString() },
    { onConflict: "enrollment_id,lesson_id", ignoreDuplicates: true }
  );
  if (upsertError) {
    console.error("Complete error:", upsertError);
    return NextResponse.json({ error: "Could not save your progress" }, { status: 500 });
  }
  const result = await recomputeProgress(check.enrollmentId, check.course.id);
  return NextResponse.json({
    completed: true,
    progress_percent: result.percent,
    lessons_completed: result.completed,
    lessons_total: result.total,
    course_finished: result.finished,
    certificate_id: result.certificateId,
  });
}
