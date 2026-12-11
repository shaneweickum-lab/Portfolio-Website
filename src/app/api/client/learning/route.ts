import { NextResponse } from "next/server";
import { WORKSHOP_ENABLED } from "@/lib/features";
import { requireClient } from "@/lib/auth/client";
import { supabaseServer } from "@/lib/supabase/server";
import { cashAppUrl } from "@/lib/payments";

// My enrolments with progress. Only ever the signed-in client's own rows.
export async function GET() {
  const { session, error } = await requireClient();
  if (error) return error;
  const supabase = supabaseServer();
  const { data: enrollments, error: dbError } = await supabase
    .from("enrollments")
    .select("id, status, amount_usd, enrolled_at, completed_at, progress_percent, course:courses(id, title, slug, description, level, duration_weeks, published, wing)")
    .eq("client_id", session.clientId).order("enrolled_at", { ascending: false });
  if (dbError) return NextResponse.json({ error: "Could not load your courses" }, { status: 500 });

  const rows = (enrollments ?? []).flatMap((e) => {
    const course = Array.isArray(e.course) ? e.course[0] : e.course;
    return course && course.published && (WORKSHOP_ENABLED || course.wing !== "tech") ? [{ ...e, course }] : [];
  });
  const counts = new Map<string, number>();
  const ids = rows.map((r) => r.course.id);
  if (ids.length) {
    const { data: lessons } = await supabase
      .from("lessons").select("course_id").in("course_id", ids).eq("published", true);
    for (const l of lessons ?? []) counts.set(l.course_id, (counts.get(l.course_id) ?? 0) + 1);
  }
  return NextResponse.json({
    enrollments: rows.map((r) => ({
      status: r.status as "active" | "pending_payment",
      amount_usd: r.status === "pending_payment" ? Number(r.amount_usd ?? 0) : null,
      payment_url: r.status === "pending_payment" ? cashAppUrl(r.amount_usd ?? 0) : null,
      enrolled_at: r.enrolled_at,
      completed_at: r.completed_at,
      progress_percent: r.progress_percent ?? 0,
      course: { title: r.course.title, slug: r.course.slug, description: r.course.description, level: r.course.level, duration_weeks: r.course.duration_weeks, wing: r.course.wing, lesson_count: counts.get(r.course.id) ?? 0 },
    })),
  });
}
