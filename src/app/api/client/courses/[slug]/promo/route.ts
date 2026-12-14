import { NextRequest, NextResponse } from "next/server";
import { requireClient } from "@/lib/auth/client";
import { rateLimit } from "@/lib/rate-limit";
import { findPublishedCourse, isSlug } from "@/lib/learning";
import { checkPromo, describe } from "@/lib/promo";

/** Previews what a code would do to this course's price. Nothing is used up until the student enrols. */
export async function POST(request: NextRequest, ctx: { params: Promise<{ slug: string }> }) {
  const { session, error } = await requireClient();
  if (error) return error;
  const limited = await rateLimit(request, "promo-check", 15, 10 * 60_000);
  if (limited) return limited;
  const { slug } = await ctx.params;
  if (!isSlug(slug)) return NextResponse.json({ error: "Course not found" }, { status: 404 });
  const course = await findPublishedCourse(slug);
  if (!course) return NextResponse.json({ error: "Course not found" }, { status: 404 });
  let body: { code?: unknown } = {};
  try { body = await request.json(); } catch { /* empty */ }
  const check = await checkPromo(body.code, course, session.clientId);
  if (!check.ok) return NextResponse.json({ error: check.error }, { status: 400 });
  return NextResponse.json({ label: describe(check.promo), price: Number(course.price_usd), final: check.final });
}
