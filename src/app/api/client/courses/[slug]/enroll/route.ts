import { NextRequest, NextResponse } from "next/server";
import { requireClient } from "@/lib/auth/client";
import { rateLimit } from "@/lib/rate-limit";
import { supabaseServer } from "@/lib/supabase/server";
import { findPublishedCourse, isSlug } from "@/lib/learning";

// Idempotent: enrolling twice returns the existing enrollment.
export async function POST(request: NextRequest, ctx: { params: Promise<{ slug: string }> }) {
  const { session, error } = await requireClient();
  if (error) return error;
  const limited = rateLimit(request, "enroll", 20, 10 * 60_000);
  if (limited) return limited;

  const { slug } = await ctx.params;
  if (!isSlug(slug)) return NextResponse.json({ error: "Course not found" }, { status: 404 });
  const course = await findPublishedCourse(slug);
  if (!course) return NextResponse.json({ error: "Course not found" }, { status: 404 });
  if (Number(course.price_usd ?? 0) > 0) {
    // Paid enrolment (manual Cash App confirmation) is not open yet.
    return NextResponse.json({ error: "This course isn't open for self-enrolment" }, { status: 403 });
  }

  const supabase = supabaseServer();
  const { error: upsertError } = await supabase.from("enrollments").upsert(
    { client_id: session.clientId, course_id: course.id },
    { onConflict: "client_id,course_id", ignoreDuplicates: true }
  );
  if (upsertError) {
    console.error("Enroll error:", upsertError);
    return NextResponse.json({ error: "Could not enrol you right now" }, { status: 500 });
  }
  const { data: enrollment } = await supabase
    .from("enrollments").select("id, enrolled_at, completed_at, progress_percent")
    .eq("client_id", session.clientId).eq("course_id", course.id).single();
  return NextResponse.json({ enrolled: true, course: { slug: course.slug, title: course.title }, enrollment });
}
