import { NextResponse } from "next/server";
import { requireClient } from "@/lib/auth/client";
import { supabaseServer } from "@/lib/supabase/server";
import { isSlug, requireEnrollment } from "@/lib/learning";
import { findQuiz, publicQuestions } from "@/lib/quizzes";

// Enrolled only: the full lesson text plus navigation.
export async function GET(_req: Request, ctx: { params: Promise<{ slug: string; lessonSlug: string }> }) {
  const { session, error } = await requireClient();
  if (error) return error;
  const { slug, lessonSlug } = await ctx.params;
  const check = await requireEnrollment(session.clientId, slug);
  if (!check.ok) return check.response;
  if (!isSlug(lessonSlug)) return NextResponse.json({ error: "Lesson not found" }, { status: 404 });

  const supabase = supabaseServer();
  const { data: lessons } = await supabase
    .from("lessons").select("id, title, slug, description, content, duration_minutes, order_index")
    .eq("course_id", check.course.id).eq("published", true).order("order_index", { ascending: true });
  const list = lessons ?? [];
  const index = list.findIndex((l) => l.slug === lessonSlug);
  if (index === -1) return NextResponse.json({ error: "Lesson not found" }, { status: 404 });
  const lesson = list[index];

  const { data: progress } = await supabase
    .from("student_progress").select("completed_at, score")
    .eq("enrollment_id", check.enrollmentId).eq("lesson_id", lesson.id).maybeSingle();

  const def = findQuiz(slug, lessonSlug);
  return NextResponse.json({
    quiz: def ? { passing_score: def.passing, questions: publicQuestions(def), best_score: progress?.score ?? null } : null,
    course: { title: check.course.title, slug: check.course.slug },
    lesson: { ...lesson, position: index + 1, total: list.length, completed: Boolean(progress?.completed_at) },
    prev: index > 0 ? { slug: list[index - 1].slug, title: list[index - 1].title } : null,
    next: index < list.length - 1 ? { slug: list[index + 1].slug, title: list[index + 1].title } : null,
  });
}
