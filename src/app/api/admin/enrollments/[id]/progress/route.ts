import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { supabaseServer } from "@/lib/supabase/server";
import { UUID_RE } from "@/lib/validate";

/** Lesson-by-lesson progress for one enrolment, including the best score on each quiz. */
export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const { id } = await params;
  if (!UUID_RE.test(id)) return NextResponse.json({ error: "Invalid id" }, { status: 400 });

  const db = supabaseServer();
  const { data: enr } = await db.from("enrollments").select("id, course_id").eq("id", id).maybeSingle();
  if (!enr) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const [{ data: lessons, error: e1 }, { data: progress, error: e2 }] = await Promise.all([
    db.from("lessons").select("id, title, slug, order_index").eq("course_id", enr.course_id).order("order_index"),
    db.from("student_progress").select("lesson_id, completed_at, score").eq("enrollment_id", id),
  ]);
  if (e1 || e2) {
    console.error("Admin enrolment progress error:", e1 ?? e2);
    return NextResponse.json({ error: "Failed to load progress" }, { status: 500 });
  }
  const byLesson = new Map((progress ?? []).map((p) => [p.lesson_id, p]));
  return NextResponse.json(
    (lessons ?? []).map((l) => ({
      title: l.title,
      slug: l.slug,
      completed_at: byLesson.get(l.id)?.completed_at ?? null,
      score: byLesson.get(l.id)?.score ?? null,
      quiz: l.slug.endsWith("-quiz"),
    }))
  );
}
