import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { supabaseServer } from "@/lib/supabase/server";
import { UUID_RE } from "@/lib/validate";
import { LAST_LESSON_MESSAGE, LESSON_ADMIN_COLUMNS, isUniqueViolation, parseLesson, refreshCourseProgress, wouldEmptyLiveCourse } from "@/lib/admin-courses";

type Ctx = { params: Promise<{ id: string }> };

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
  const parsed = parseLesson(body);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
  if (Object.keys(parsed.update).length === 0) return NextResponse.json({ error: "Nothing to update" }, { status: 400 });

  if (parsed.update.published === false && (await wouldEmptyLiveCourse(id))) {
    return NextResponse.json({ error: LAST_LESSON_MESSAGE }, { status: 409 });
  }

  const supabase = supabaseServer();
  const { data, error } = await supabase
    .from("lessons").update({ ...parsed.update, updated_at: new Date().toISOString() }).eq("id", id)
    .select(LESSON_ADMIN_COLUMNS).maybeSingle();
  if (isUniqueViolation(error)) return NextResponse.json({ error: "Another lesson in this course already uses that slug" }, { status: 409 });
  if (error) {
    console.error("Admin lesson update error:", error);
    return NextResponse.json({ error: "Could not save the lesson" }, { status: 500 });
  }
  if (!data) return NextResponse.json({ error: "Lesson not found" }, { status: 404 });
  if (parsed.update.published !== undefined) refreshCourseProgress(data.course_id as string);
  return NextResponse.json(data);
}

/** Deleting a lesson also removes students' completion records for it. */
export async function DELETE(_req: NextRequest, { params }: Ctx) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const { id } = await params;
  if (!UUID_RE.test(id)) return NextResponse.json({ error: "Invalid id" }, { status: 400 });

  if (await wouldEmptyLiveCourse(id)) return NextResponse.json({ error: LAST_LESSON_MESSAGE }, { status: 409 });

  const supabase = supabaseServer();
  const { data, error } = await supabase.from("lessons").delete().eq("id", id).select("course_id").maybeSingle();
  if (error) {
    console.error("Admin lesson delete error:", error);
    return NextResponse.json({ error: "Could not delete the lesson" }, { status: 500 });
  }
  if (!data) return NextResponse.json({ error: "Lesson not found" }, { status: 404 });
  refreshCourseProgress(data.course_id as string);
  return NextResponse.json({ ok: true });
}
