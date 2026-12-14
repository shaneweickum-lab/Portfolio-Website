import { after, NextRequest, NextResponse } from "next/server";
import { requireClient } from "@/lib/auth/client";
import { rateLimit } from "@/lib/rate-limit";
import { supabaseServer } from "@/lib/supabase/server";
import { findPublishedCourse, isSlug } from "@/lib/learning";
import { cashAppUrl } from "@/lib/payments";
import { pendingCount, sendAdminPush } from "@/lib/push";

// Free courses: enrol straight away. Paid courses: record a request (pending_payment), return the Cash App link, and
// tell the admin; the course unlocks when the payment is confirmed in the admin app. Idempotent either way.
export async function POST(request: NextRequest, ctx: { params: Promise<{ slug: string }> }) {
  const { session, error } = await requireClient();
  if (error) return error;
  const limited = await rateLimit(request, "enroll", 20, 10 * 60_000);
  if (limited) return limited;

  const { slug } = await ctx.params;
  if (!isSlug(slug)) return NextResponse.json({ error: "Course not found" }, { status: 404 });
  const course = await findPublishedCourse(slug);
  if (!course) return NextResponse.json({ error: "Course not found" }, { status: 404 });

  const supabase = supabaseServer();
  const price = Number(course.price_usd ?? 0);
  const paid = price > 0;
  const courseInfo = { slug: course.slug, title: course.title };

  const { data: existing } = await supabase
    .from("enrollments").select("id, status, enrolled_at, completed_at, progress_percent, amount_usd")
    .eq("client_id", session.clientId).eq("course_id", course.id).maybeSingle();

  if (existing) {
    if (existing.status === "active") {
      return NextResponse.json({ enrolled: true, course: courseInfo, enrollment: existing });
    }
    const amount = Number(existing.amount_usd ?? price);
    return NextResponse.json(
      { enrolled: false, pending: true, course: courseInfo, amount_usd: amount, payment_url: cashAppUrl(amount) },
      { status: 202 }
    );
  }

  const { error: insertError } = await supabase.from("enrollments").insert({
    client_id: session.clientId,
    course_id: course.id,
    status: paid ? "pending_payment" : "active",
    amount_usd: paid ? price : null,
  });
  if (insertError && insertError.code !== "23505") {
    console.error("Enroll error:", insertError);
    return NextResponse.json({ error: "Could not enrol you right now" }, { status: 500 });
  }

  if (paid) {
    after(async () => {
      await sendAdminPush("bookings", {
        title: "Course purchase requested ✦",
        body: `${course.title} · $${price.toFixed(2)}`,
        url: "/admin/courses",
        tag: `course-${course.id}`,
        badge: await pendingCount(),
      });
    });
    return NextResponse.json(
      { enrolled: false, pending: true, course: courseInfo, amount_usd: price, payment_url: cashAppUrl(price) },
      { status: 202 }
    );
  }

  const { data: enrollment } = await supabase
    .from("enrollments").select("id, enrolled_at, completed_at, progress_percent")
    .eq("client_id", session.clientId).eq("course_id", course.id).single();
  return NextResponse.json({ enrolled: true, course: courseInfo, enrollment });
}
