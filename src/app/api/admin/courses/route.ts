import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { supabaseServer } from "@/lib/supabase/server";
import { COURSE_ADMIN_COLUMNS, isUniqueViolation, parseCourse } from "@/lib/admin-courses";

/** All courses (published or not) with lesson and enrolment counts. */
export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;
  const supabase = supabaseServer();

  const [courses, lessons, enrollments] = await Promise.all([
    supabase.from("courses").select(COURSE_ADMIN_COLUMNS).order("created_at", { ascending: true }),
    supabase.from("lessons").select("course_id, published"),
    supabase.from("enrollments").select("course_id, status"),
  ]);
  if (courses.error || lessons.error || enrollments.error) {
    console.error("Admin courses error:", courses.error ?? lessons.error ?? enrollments.error);
    return NextResponse.json({ error: "Failed to load courses" }, { status: 500 });
  }

  const count = <T extends { course_id: string }>(rows: T[] | null, keep: (r: T) => boolean) => {
    const m = new Map<string, number>();
    for (const r of rows ?? []) if (keep(r)) m.set(r.course_id, (m.get(r.course_id) ?? 0) + 1);
    return m;
  };
  const total = count(lessons.data, () => true);
  const live = count(lessons.data, (l) => l.published === true);
  const students = count(enrollments.data, (e) => e.status === "active");

  return NextResponse.json(
    (courses.data ?? []).map((c) => ({
      ...c,
      lesson_count: total.get(c.id) ?? 0,
      published_lesson_count: live.get(c.id) ?? 0,
      student_count: students.get(c.id) ?? 0,
    }))
  );
}

/** Creates a draft (unpublished) course. */
export async function POST(request: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  if (typeof body.title !== "string" || typeof body.slug !== "string") {
    return NextResponse.json({ error: "A title and slug are required" }, { status: 400 });
  }
  const parsed = parseCourse({ title: body.title, slug: body.slug, price_usd: body.price_usd ?? 0 });
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });

  const { data, error } = await supabaseServer()
    .from("courses").insert({ ...parsed.update, published: false, wing: "spiritual", level: "beginner" })
    .select(COURSE_ADMIN_COLUMNS).single();
  if (isUniqueViolation(error)) return NextResponse.json({ error: "Another course already uses that slug" }, { status: 409 });
  if (error || !data) {
    console.error("Admin course create error:", error);
    return NextResponse.json({ error: "Could not create the course" }, { status: 500 });
  }
  return NextResponse.json({ ...data, lesson_count: 0, published_lesson_count: 0, student_count: 0 }, { status: 201 });
}
