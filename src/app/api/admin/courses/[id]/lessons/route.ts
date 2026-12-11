import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { supabaseServer } from "@/lib/supabase/server";
import { UUID_RE } from "@/lib/validate";
import { LESSON_ADMIN_COLUMNS, isUniqueViolation, parseLesson, refreshCourseProgress } from "@/lib/admin-courses";

type Ctx = { params: Promise<{ id: string }> };

/** Adds a lesson at the end of the course (as a draft unless told otherwise). */
export async function POST(request: NextRequest, { params }: Ctx) {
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
  if (typeof body.title !== "string" || typeof body.slug !== "string") {
    return NextResponse.json({ error: "A title and slug are required" }, { status: 400 });
  }
  const parsed = parseLesson({ ...body, published: body.published ?? false, content: body.content ?? "" });
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });

  const supabase = supabaseServer();
  const { data: course } = await supabase.from("courses").select("id").eq("id", id).maybeSingle();
  if (!course) return NextResponse.json({ error: "Course not found" }, { status: 404 });

  const { data: last } = await supabase
    .from("lessons").select("order_index").eq("course_id", id).order("order_index", { ascending: false }).limit(1).maybeSingle();
  const order_index = (last?.order_index ?? 0) + 1;

  const { data, error } = await supabase
    .from("lessons").insert({ ...parsed.update, course_id: id, order_index }).select(LESSON_ADMIN_COLUMNS).single();
  if (isUniqueViolation(error)) return NextResponse.json({ error: "Another lesson in this course already uses that slug" }, { status: 409 });
  if (error || !data) {
    console.error("Admin lesson create error:", error);
    return NextResponse.json({ error: "Could not add the lesson" }, { status: 500 });
  }
  if (data.published) refreshCourseProgress(id);
  return NextResponse.json(data, { status: 201 });
}

/** Reorders lessons: body `{ order: [lessonId, ...] }` must list every lesson of the course exactly once. */
export async function PATCH(request: NextRequest, { params }: Ctx) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const { id } = await params;
  if (!UUID_RE.test(id)) return NextResponse.json({ error: "Invalid id" }, { status: 400 });

  let body: { order?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const order = body.order;
  if (!Array.isArray(order) || order.some((v) => typeof v !== "string" || !UUID_RE.test(v)) || new Set(order).size !== order.length) {
    return NextResponse.json({ error: "Invalid order" }, { status: 400 });
  }

  const supabase = supabaseServer();
  const { data: existing } = await supabase.from("lessons").select("id").eq("course_id", id);
  const ids = new Set((existing ?? []).map((l) => l.id as string));
  if (ids.size !== order.length || order.some((v) => !ids.has(v as string))) {
    return NextResponse.json({ error: "The lesson list changed. Reload and try again." }, { status: 409 });
  }

  const results = await Promise.all(
    (order as string[]).map((lessonId, i) =>
      supabase.from("lessons").update({ order_index: i + 1 }).eq("id", lessonId).eq("course_id", id)
    )
  );
  if (results.some((r) => r.error)) {
    console.error("Admin lesson reorder error:", results.find((r) => r.error)?.error);
    return NextResponse.json({ error: "Could not save the new order" }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
