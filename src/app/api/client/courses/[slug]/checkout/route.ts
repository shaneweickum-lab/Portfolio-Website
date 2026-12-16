import { NextRequest, NextResponse } from "next/server";
import { requireClient } from "@/lib/auth/client";
import { findPublishedCourse, isSlug } from "@/lib/learning";
import { rateLimit } from "@/lib/rate-limit";
import type Stripe from "stripe";
import { managedPaymentsEnabled, managedPaymentsTaxCode, siteUrl, stripe, stripeEnabled, toCents } from "@/lib/stripe";
import { supabaseServer } from "@/lib/supabase/server";

// Starts a card payment for a course the signed-in student has reserved. The price is the amount stored on their
// reservation (list price, or the price after a code), never anything sent by the browser.
export async function POST(request: NextRequest, ctx: { params: Promise<{ slug: string }> }) {
  if (!stripeEnabled()) return NextResponse.json({ error: "Card payments are not available yet" }, { status: 503 });
  const { session, error } = await requireClient();
  if (error) return error;
  const limited = await rateLimit(request, "course-checkout", 10, 10 * 60_000);
  if (limited) return limited;

  const { slug } = await ctx.params;
  if (!isSlug(slug)) return NextResponse.json({ error: "Course not found" }, { status: 404 });
  const course = await findPublishedCourse(slug);
  if (!course) return NextResponse.json({ error: "Course not found" }, { status: 404 });

  const db = supabaseServer();
  const { data: e } = await db.from("enrollments")
    .select("id, status, amount_usd, stripe_checkout_session_id").eq("client_id", session.clientId).eq("course_id", course.id).maybeSingle();
  if (!e) return NextResponse.json({ error: "Reserve the course first" }, { status: 404 });
  if (e.status !== "pending_payment") return NextResponse.json({ error: "This course is already yours" }, { status: 409 });
  const cents = toCents(e.amount_usd ?? 0);
  if (!(cents >= 50)) return NextResponse.json({ error: "Nothing to pay for this course" }, { status: 409 });

  const s = stripe();
  if (e.stripe_checkout_session_id) {
    try {
      const prev = await s.checkout.sessions.retrieve(e.stripe_checkout_session_id);
      // Reuse an open page only while its price still matches the reservation (a code may have changed it).
      if (prev.status === "open" && prev.url && (prev.amount_subtotal ?? prev.amount_total) === cents) return NextResponse.json({ url: prev.url });
      if (prev.status === "complete" && prev.payment_status === "paid") return NextResponse.json({ error: "This course has already been paid for. It will unlock in a moment." }, { status: 409 });
    } catch { /* fall through and start a fresh session */ }
  }

  const base = siteUrl(request.nextUrl.origin);
  let checkout: Awaited<ReturnType<typeof s.checkout.sessions.create>>;
  try {
  const managed = managedPaymentsEnabled();
  const params = {
    mode: "payment",
    client_reference_id: e.id,
    customer_email: session.email || undefined,
    line_items: [{ quantity: 1, price_data: { currency: "usd", unit_amount: cents, product_data: { name: course.title, ...(managed ? { tax_code: managedPaymentsTaxCode() } : {}) } } }],
    metadata: { kind: "enrollment", enrollment_id: e.id },
    payment_intent_data: { metadata: { kind: "enrollment", enrollment_id: e.id } },
    success_url: `${base}/client/learning?paid=${course.slug}`,
    cancel_url: `${base}/client/learning?canceled=${course.slug}`,
    ...(managed ? { managed_payments: { enabled: true } } : {}),
  } as Stripe.Checkout.SessionCreateParams;
  // Managed Payments needs API version 2025-03-31.basil or later; an optional override pins the preview version.
  const version = process.env.STRIPE_MANAGED_PAYMENTS_API_VERSION?.trim();
  checkout = await s.checkout.sessions.create(params, {
    idempotencyKey: `checkout-enr-${e.id}-${cents}-${managed ? "mp" : "std"}-${e.stripe_checkout_session_id ?? "first"}`,
    ...(managed && version ? { apiVersion: version } : {}),
  });
  } catch (e) {
    console.error("Stripe checkout error:", e);
    return NextResponse.json({ error: "Card payment is unavailable right now. You can pay with Cash App instead." }, { status: 502 });
  }

  await db.from("enrollments").update({ stripe_checkout_session_id: checkout.id }).eq("id", e.id).eq("status", "pending_payment");
  return NextResponse.json({ url: checkout.url });
}
