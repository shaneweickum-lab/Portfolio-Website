import { NextRequest, NextResponse } from "next/server";
import { requireClient } from "@/lib/auth/client";
import { rateLimit } from "@/lib/rate-limit";
import { supabaseServer } from "@/lib/supabase/server";
import { findPublishedCourse, isSlug } from "@/lib/learning";
import { checkPromo, describe } from "@/lib/promo";

/**
 * Puts a code on a course the student has already reserved but not yet paid for. Reprices the reservation; a code
 * that covers the whole price unlocks the course at once. One code per reservation.
 */
export async function POST(request: NextRequest, ctx: { params: Promise<{ slug: string }> }) {
  const { session, error } = await requireClient();
  if (error) return error;
  const limited = await rateLimit(request, "promo-apply", 10, 10 * 60_000);
  if (limited) return limited;
  const { slug } = await ctx.params;
  if (!isSlug(slug)) return NextResponse.json({ error: "Course not found" }, { status: 404 });
  const course = await findPublishedCourse(slug);
  if (!course) return NextResponse.json({ error: "Course not found" }, { status: 404 });
  let body: { code?: unknown } = {};
  try { body = await request.json(); } catch { /* empty */ }

  const supabase = supabaseServer();
  const { data: enrol } = await supabase
    .from("enrollments").select("id, status, amount_usd")
    .eq("client_id", session.clientId).eq("course_id", course.id).maybeSingle();
  if (!enrol || enrol.status !== "pending_payment") {
    return NextResponse.json({ error: "There is no unpaid reservation to apply a code to" }, { status: 400 });
  }
  const { data: already } = await supabase.from("promo_redemptions").select("id").eq("enrollment_id", enrol.id).limit(1);
  if (already?.length) return NextResponse.json({ error: "A code has already been applied to this course" }, { status: 400 });

  const check = await checkPromo(body.code, course, session.clientId);
  if (!check.ok) return NextResponse.json({ error: check.error }, { status: 400 });
  const listPrice = Number(course.price_usd ?? 0);

  const { error: rErr } = await supabase.from("promo_redemptions").insert({
    code_id: check.promo.id, client_id: session.clientId, enrollment_id: enrol.id, amount_before: listPrice, amount_after: check.final,
  });
  if (rErr) return NextResponse.json({ error: rErr.code === "23505" ? "You have already used that code" : "Could not apply that code" }, { status: rErr.code === "23505" ? 400 : 500 });
  const { data: took } = await supabase.rpc("promo_take_use", { p_id: check.promo.id });
  if (!took) {
    await supabase.from("promo_redemptions").delete().eq("enrollment_id", enrol.id);
    return NextResponse.json({ error: "That code has just been fully used" }, { status: 409 });
  }

  const free = check.final <= 0;
  const { error: uErr } = await supabase.from("enrollments")
    .update(free ? { status: "active", amount_usd: null } : { amount_usd: check.final })
    .eq("id", enrol.id).eq("status", "pending_payment");
  if (uErr) {
    console.error("Apply-code update error:", uErr);
    return NextResponse.json({ error: "Could not apply that code right now" }, { status: 500 });
  }
  return NextResponse.json({ label: describe(check.promo), final: check.final, unlocked: free });
}
