import { NextRequest, NextResponse } from "next/server";
import { rateLimit } from "@/lib/rate-limit";
import { loadRules } from "@/lib/schedule";
import { siteUrl, stripe, stripeEnabled, toCents } from "@/lib/stripe";
import { supabaseServer } from "@/lib/supabase/server";
import { UUID_RE } from "@/lib/validate";

// Starts a card payment for a booking that is waiting for payment. The price comes from the booking row.
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!stripeEnabled()) return NextResponse.json({ error: "Card payments are not available yet" }, { status: 503 });
  const limited = await rateLimit(request, "checkout", 10, 10 * 60_000);
  if (limited) return limited;
  const { id } = await params;
  if (!UUID_RE.test(id)) return NextResponse.json({ error: "Invalid reference" }, { status: 400 });

  const db = supabaseServer();
  const { data: a } = await db.from("appointments")
    .select("id, status, amount_usd, created_at, stripe_checkout_session_id, client:clients(email), service:services(name)").eq("id", id).single();
  if (!a) return NextResponse.json({ error: "Booking not found" }, { status: 404 });
  if (a.status !== "pending_payment") return NextResponse.json({ error: "This booking is not waiting for payment" }, { status: 409 });
  const cents = toCents(a.amount_usd);
  if (!(cents >= 50)) return NextResponse.json({ error: "Nothing to pay for this booking" }, { status: 409 });

  const s = stripe();
  if (a.stripe_checkout_session_id) {
    try {
      const prev = await s.checkout.sessions.retrieve(a.stripe_checkout_session_id);
      if (prev.status === "open" && prev.url) return NextResponse.json({ url: prev.url });
      if (prev.status === "complete") return NextResponse.json({ error: "This booking has already been paid" }, { status: 409 });
    } catch { /* fall through and start a fresh session */ }
  }

  const one = <T,>(v: T | T[] | null): T | null => (Array.isArray(v) ? v[0] ?? null : v);
  const email = one(a.client as { email: string } | { email: string }[] | null)?.email;
  const service = one(a.service as { name: string } | { name: string }[] | null)?.name ?? "Session";
  const base = siteUrl(request.nextUrl.origin);

  // Offer the card page until the hold runs out (Stripe allows 30 minutes to 24 hours).
  const rules = await loadRules(db);
  const holdEnds = new Date(a.created_at).getTime() + rules.hold_hours * 3_600_000;
  const expires = Math.floor(Math.min(Math.max(holdEnds, Date.now() + 31 * 60_000), Date.now() + 23.5 * 3_600_000) / 1000);

  let session: Awaited<ReturnType<typeof s.checkout.sessions.create>>;
  try {
  session = await s.checkout.sessions.create({
    mode: "payment",
    client_reference_id: a.id,
    customer_email: email || undefined,
    line_items: [{ quantity: 1, price_data: { currency: "usd", unit_amount: cents, product_data: { name: service } } }],
    metadata: { kind: "appointment", appointment_id: a.id },
    payment_intent_data: { metadata: { kind: "appointment", appointment_id: a.id } },
    expires_at: expires,
    success_url: `${base}/appointments/thanks?ref=${a.id}`,
    cancel_url: `${base}/appointments?canceled=1`,
  }, { idempotencyKey: `checkout-${a.id}-${expires}-${a.stripe_checkout_session_id ?? "first"}` });
  } catch (e) {
    console.error("Stripe checkout error:", e);
    return NextResponse.json({ error: "Card payment is unavailable right now. You can pay with Cash App instead." }, { status: 502 });
  }

  await db.from("appointments").update({ stripe_checkout_session_id: session.id }).eq("id", a.id).eq("status", "pending_payment");
  return NextResponse.json({ url: session.url });
}
