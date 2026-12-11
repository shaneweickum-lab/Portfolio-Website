import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { supabaseServer } from "@/lib/supabase/server";
import { UUID_RE } from "@/lib/validate";
import { COURSE_ADMIN_COLUMNS, LESSON_ADMIN_COLUMNS, isUniqueViolation, parseCourse } from "@/lib/admin-courses";

type Ctx = { params: Promise<{ id: string }> };

/** One course with all of its lessons (drafts and full text included). */
export async function GET(_req: NextRequest, { params }: Ctx) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const { id } = await params;
  if (!UUID_RE.test(id)) return NextResponse.json({ error: "Invalid id" }, { status: 400 });

  const supabase = supabaseServer();
  const [course, lessons, students] = await Promise.all([
    supabase.from("courses").select(COURSE_ADMIN_COLUMNS).eq("id", id).maybeSingle(),
    supabase.from("lessons").select(LESSON_ADMIN_COLUMNS).eq("course_id", id).order("order_index", { ascending: true }),
    supabase.from("enrollments").select("id", { count: "exact", head: true }).eq("course_id", id),
  ]);
  if (!course.data) return NextResponse.json({ error: "Course not found" }, { status: 404 });
  if (lessons.error) {
    console.error("Admin course lessons error:", lessons.error);
    return NextResponse.json({ error: "Failed to load the course" }, { status: 500 });
  }
  return NextResponse.json({ course: course.data, lessons: lessons.data ?? [], enrollment_count: students.count ?? 0 });
}

export async function PATCH(request: NextRequest, { params }: Ctx) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const { id } = await params;
  if (!UUID_RE.test(id)) return NextResponse.json({ error: "Invalid id" }, { status: 400 });

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const parsed = parseCourse(body);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
  if (Object.keys(parsed.update).length === 0) return NextResponse.json({ error: "Nothing to update" }, { status: 400 });

  const supabase = supabaseServer();
  // Students can't open a course with no published lessons, so don't let one go on sale empty.
  if (parsed.update.published === true) {
    const { count } = await supabase
      .from("lessons").select("id", { count: "exact", head: true }).eq("course_id", id).eq("published", true);
    if (!count) return NextResponse.json({ error: "Publish at least one lesson before publishing the course" }, { status: 409 });
  }

  const { data, error } = await supabase
    .from("courses").update({ ...parsed.update, updated_at: new Date().toISOString() }).eq("id", id)
    .select(COURSE_ADMIN_COLUMNS).maybeSingle();
  if (isUniqueViolation(error)) return NextResponse.json({ error: "Another course already uses that slug" }, { status: 409 });
  if (error) {
    console.error("Admin course update error:", error);
    return NextResponse.json({ error: "Could not save the course" }, { status: 500 });
  }
  if (!data) return NextResponse.json({ error: "Course not found" }, { status: 404 });
  return NextResponse.json(data);
}

/** Only courses nobody has enrolled in can be deleted; otherwise unpublish instead. */
export async function DELETE(_req: NextRequest, { params }: Ctx) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const { id } = await params;
  if (!UUID_RE.test(id)) return NextResponse.json({ error: "Invalid id" }, { status: 400 });

  const supabase = supabaseServer();
  const { count } = await supabase.from("enrollments").select("id", { count: "exact", head: true }).eq("course_id", id);
  if (count) {
    return NextResponse.json({ error: "This course has students or purchase requests, so it can't be deleted. Unpublish it instead." }, { status: 409 });
  }
  const { error } = await supabase.from("courses").delete().eq("id", id);
  if (error) {
    console.error("Admin course delete error:", error);
    return NextResponse.json({ error: "Could not delete the course" }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
