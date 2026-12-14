import { before, describe, it } from "node:test";
import assert from "node:assert/strict";
import Stripe from "stripe";
import { BASE, call, db, onCleanup, registerCleanup } from "./helpers";

registerCleanup();

// The runner starts the site with STRIPE_ENABLED=true, a fake key and this signing secret.
const SECRET = process.env.STRIPE_WEBHOOK_SECRET || "whsec_testsecret";
const stripe = new Stripe("sk_test_fake");

const send = async (evt: object, sig?: string) => {
  const payload = JSON.stringify(evt);
  const header = sig ?? stripe.webhooks.generateTestHeaderString({ payload, secret: SECRET });
  const r = await fetch(BASE + "/api/stripe/webhook", { method: "POST", headers: { "stripe-signature": header, "content-type": "application/json" }, body: payload });
  return { status: r.status, body: await r.json() };
};
const session = (id: string, apptId: string, cents: number, extra: object = {}) => ({
  id: "evt_e2e_" + Math.random().toString(36).slice(2), object: "event", type: "checkout.session.completed",
  data: { object: { id: "cs_test_" + id, object: "checkout.session", payment_status: "paid", currency: "usd", amount_total: cents, payment_intent: "pi_test_" + id, client_reference_id: apptId, metadata: { appointment_id: apptId }, ...extra } },
});

describe("Stripe webhook and payments", () => {
  let a1 = "", a2 = "", a3 = "", cents = 0;
  const get = async (id: string) => (await db.from("appointments").select("status, payment_method, stripe_payment_intent_id, payment_received_at").eq("id", id).single()).data!;

  before(async () => {
    const { data: svc } = await db.from("services").select("id, price_usd, duration_minutes").eq("active", true).limit(1).single();
    const { data: cl } = await db.from("clients").insert({ name: "Stripe Test", email: `e2e-stripe-${Date.now()}@example.invalid`, timezone: "UTC" }).select("id").single();
    onCleanup(async () => { await db.from("clients").delete().eq("id", cl!.id); });
    const mk = async (days: number, status: string) => {
      const { data } = await db.from("appointments").insert({ client_id: cl!.id, service_id: svc!.id, scheduled_at: new Date(Date.now() + days * 864e5).toISOString(), duration_minutes: svc!.duration_minutes, timezone: "UTC", amount_usd: svc!.price_usd, status, source: "online" }).select("id").single();
      onCleanup(async () => { await db.from("appointments").delete().eq("id", data!.id); });
      return data!.id as string;
    };
    [a1, a2, a3] = [await mk(40, "pending_payment"), await mk(42, "pending_payment"), await mk(44, "cancelled")];
    cents = Math.round(Number(svc!.price_usd) * 100);
    onCleanup(async () => { await db.from("stripe_events").delete().like("id", "evt_e2e_%"); });
  });

  it("offers card payment alongside Cash App", async () => {
    const cfg = (await call("/api/payments/config")).json; assert.equal(cfg.card, true); assert.equal(cfg.cashApp, true);
  });
  it("rejects a bad signature and changes nothing", async () => {
    assert.equal((await send(session("x", a1, cents), "t=1,v1=deadbeef")).status, 400);
    assert.equal((await get(a1)).status, "pending_payment");
  });
  it("confirms on payment, and treats a redelivery as a duplicate", async () => {
    const e1 = session("a1", a1, cents);
    assert.equal((await send(e1)).body.outcome, "confirmed");
    const g = await get(a1); assert.equal(g.status, "confirmed"); assert.equal(g.payment_method, "stripe"); assert.equal(g.stripe_payment_intent_id, "pi_test_a1"); assert.ok(g.payment_received_at);
    assert.equal((await send(e1)).body.outcome, "duplicate");
  });
  it("holds an amount mismatch and restores an expired hold", async () => {
    assert.equal((await send(session("a2", a2, cents + 100))).body.outcome, "mismatch"); assert.equal((await get(a2)).status, "pending_payment");
    assert.equal((await send(session("a3", a3, cents))).body.outcome, "restored"); assert.equal((await get(a3)).status, "confirmed");
  });
  it("ignores unpaid sessions and unknown events", async () => {
    assert.equal((await send(session("u", a2, cents, { payment_status: "unpaid" }))).body.outcome, "ignored");
    assert.equal((await send({ id: "evt_e2e_" + Date.now(), object: "event", type: "customer.created", data: { object: {} } })).body.outcome, "ignored");
  });
  it("refuses checkout for a non-pending or malformed appointment and shows the thanks page", async () => {
    assert.equal((await call(`/api/appointments/${a1}/checkout`, { method: "POST" })).status, 409);
    assert.equal((await call(`/api/appointments/nope/checkout`, { method: "POST" })).status, 400);
    assert.match((await call(`/appointments/thanks?ref=${a1}`)).text, /Your session is confirmed/);
  });
});
