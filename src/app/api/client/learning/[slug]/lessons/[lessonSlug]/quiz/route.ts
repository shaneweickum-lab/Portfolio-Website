import { NextRequest, NextResponse } from "next/server";
import { requireClient } from "@/lib/auth/client";
import { rateLimit } from "@/lib/rate-limit";
import { supabaseServer } from "@/lib/supabase/server";
import { isSlug, recomputeProgress, requireEnrollment } from "@/lib/learning";
import { findQuiz, grade } from "@/lib/quizzes";

// Graded on the server so the answers never ship with the lesson. Unlimited retakes; the best score is kept,
// and the lesson counts as complete once the passing score has been reached.
export async function POST(request: NextRequest, ctx: { params: Promise<{ slug: string; lessonSlug: string }> }) {
  const { session, error } = await requireClient();
  if (error) return error;
  const limited = await rateLimit(request, "lesson-quiz", 30, 10 * 60_000);
  if (limited) return limited;

  const { slug, lessonSlug } = await ctx.params;
  const check = await requireEnrollment(session.clientId, slug);
  if (!check.ok) return check.response;
  if (!isSlug(lessonSlug)) return NextResponse.json({ error: "Quiz not found" }, { status: 404 });
  const quiz = findQuiz(slug, lessonSlug);
  if (!quiz) return NextResponse.json({ error: "Quiz not found" }, { status: 404 });

  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") return NextResponse.json({ error: "Invalid request" }, { status: 400 });

  const supabase = supabaseServer();
  const { data: lesson } = await supabase
    .from("lessons").select("id").eq("course_id", check.course.id).eq("slug", lessonSlug).eq("published", true).maybeSingle();
  if (!lesson) return NextResponse.json({ error: "Quiz not found" }, { status: 404 });

  const graded = grade(quiz, (body as { answers?: unknown }).answers);

  const { data: prior } = await supabase.from("student_progress").select("completed_at, score")
    .eq("enrollment_id", check.enrollmentId).eq("lesson_id", lesson.id).maybeSingle();
  const best = Math.max(prior?.score ?? 0, graded.score);
  const completedAt = prior?.completed_at ?? (graded.passed ? new Date().toISOString() : null);
  const { error: saveError } = await supabase.from("student_progress").upsert(
    { enrollment_id: check.enrollmentId, lesson_id: lesson.id, completed_at: completedAt, score: best },
    { onConflict: "enrollment_id,lesson_id" }
  );
  if (saveError) {
    console.error("Quiz save error:", saveError);
    return NextResponse.json({ error: "Could not save your result" }, { status: 500 });
  }
  const progress = await recomputeProgress(check.enrollmentId, check.course.id);
  return NextResponse.json({
    ...graded,
    passing_score: quiz.passing,
    best_score: best,
    completed: Boolean(completedAt),
    course_finished: progress.finished,
  });
}
