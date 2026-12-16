import { before, describe, it } from "node:test";
import assert from "node:assert/strict";
import Stripe from "stripe";
import { BASE, call, clientCookie, db, makeClient, onCleanup, registerCleanup } from "./helpers";

registerCleanup();

// The runner starts the site with STRIPE_ENABLED=true, a fake key and this signing secret.
const SECRET = process.env.STRIPE_WEBHOOK_SECRET || "whsec_testsecret";
const stripe = new Stripe("sk_test_fake");

const send = async (evt: object) => {
  const payload = JSON.stringify(evt);
  const header = stripe.webhooks.generateTestHeaderString({ payload, secret: SECRET });
  const r = await fetch(BASE + "/api/stripe/webhook", { method: "POST", headers: { "stripe-signature": header, "content-type": "application/json" }, body: payload });
  return { status: r.status, body: await r.json() };
};
const paid = (tag: string, enrollmentId: string, cents: number, extra: object = {}) => ({
  id: "evt_e2e_" + Math.random().toString(36).slice(2), object: "event", type: "checkout.session.completed",
  data: { object: { id: "cs_test_" + tag, object: "checkout.session", payment_status: "paid", currency: "usd", amount_total: cents, payment_intent: "pi_test_" + tag, client_reference_id: enrollmentId, metadata: { kind: "enrollment", enrollment_id: enrollmentId }, ...extra } },
});

describe("Course card payments", () => {
  let slug = "", cents = 0;
  let e1 = "", e2 = "", e3 = "", cookie1 = "", cookieOpen = "";
  const get = async (id: string) => (await db.from("enrollments").select("status, payment_method, stripe_payment_intent_id, paid_at").eq("id", id).maybeSingle()).data;

  before(async () => {
    const { data: course } = await db.from("courses").select("id, slug, price_usd").eq("published", true).gt("price_usd", 1).limit(1).single();
    slug = course!.slug; cents = Math.round(Number(course!.price_usd) * 100);
    onCleanup(async () => { await db.from("stripe_events").delete().like("id", "evt_e2e_%"); });
    const mk = async (tag: string, status: "pending_payment" | "active") => {
      const c = await makeClient(tag);
      const { data } = await db.from("enrollments").insert({ client_id: c.id, course_id: course!.id, status, amount_usd: course!.price_usd }).select("id").single();
      return { c, id: data!.id as string };
    };
    const a = await mk("crs-a", "pending_payment"), b = await mk("crs-b", "pending_payment"), d = await mk("crs-c", "pending_payment"), open = await mk("crs-open", "active");
    [e1, e2, e3] = [a.id, b.id, d.id];
    cookie1 = clientCookie(a.c); cookieOpen = clientCookie(open.c);
  });

  it("needs a signed-in student with a reservation, and does not charge twice", async () => {
    const url = `/api/client/courses/${slug}/checkout`;
    assert.equal((await call(url, { method: "POST" })).status, 401);
    assert.equal((await call(`/api/client/courses/no-such-course/checkout`, { cookie: cookie1, method: "POST" })).status, 404);
    const stranger = clientCookie(await makeClient("crs-none"));
    assert.equal((await call(url, { cookie: stranger, method: "POST" })).status, 404);
    assert.equal((await call(url, { cookie: cookieOpen, method: "POST" })).status, 409);
  });

  it("opens the course on payment, and treats a redelivery as a duplicate", async () => {
    const ev = paid("c1", e1, cents);
    assert.equal((await send(ev)).body.outcome, "confirmed");
    const g = await get(e1);
    assert.equal(g?.status, "active"); assert.equal(g?.payment_method, "stripe"); assert.equal(g?.stripe_payment_intent_id, "pi_test_c1"); assert.ok(g?.paid_at);
    assert.equal((await send(ev)).body.outcome, "duplicate");
  });

  it("refunds a second payment for a course that is already open", async () => {
    assert.equal((await send(paid("c1b", e1, cents))).body.outcome, "refunded");
    assert.equal((await get(e1))?.stripe_payment_intent_id, "pi_test_c1");
  });

  it("holds a payment of the wrong amount and ignores unpaid sessions", async () => {
    assert.equal((await send(paid("c2", e2, cents + 100))).body.outcome, "mismatch");
    assert.equal((await get(e2))?.status, "pending_payment");
    assert.equal((await send(paid("c2u", e2, cents, { payment_status: "unpaid" }))).body.outcome, "ignored");
    assert.equal((await get(e2))?.status, "pending_payment");
  });

  it("under Managed Payments, matches the price before tax (tax is added on top)", async () => {
    const mp = { managed_payments: { enabled: true }, amount_subtotal: cents };
    assert.equal((await send(paid("c2m", e2, cents + 175, { ...mp, amount_subtotal: cents + 100 }))).body.outcome, "mismatch");
    assert.equal((await get(e2))?.status, "pending_payment");
    assert.equal((await send(paid("c2ok", e2, cents + 175, mp))).body.outcome, "confirmed");
    assert.equal((await get(e2))?.status, "active");
  });

  it("refunds a payment that arrives after the reservation was removed", async () => {
    await db.from("enrollments").delete().eq("id", e3);
    assert.equal((await send(paid("c3", e3, cents))).body.outcome, "refunded");
  });
});
