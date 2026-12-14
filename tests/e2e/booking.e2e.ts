import { before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { call, clientCookie, db, findBookable, makeClient, onCleanup, registerCleanup } from "./helpers";

registerCleanup();

describe("Booking a session", () => {
  const tag = Date.now().toString(36);
  const emails: string[] = [];
  let svc: { serviceId: string; price: number; slots: string[] } | null = null;
  const book = (n: number, over: Record<string, unknown> = {}, email?: string) => {
    const e = email ?? `e2e-book-${tag}-${emails.length}@example.invalid`;
    if (!emails.includes(e)) emails.push(e);
    return call("/api/appointments", { method: "POST", headers: { "x-real-ip": `10.9.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}` }, body: { service_id: svc!.serviceId, scheduled_at: svc!.slots[n], timezone: "UTC", client_name: "E2E Booker", client_email: e, ...over } });
  };

  before(async () => {
    svc = await findBookable(3);
    onCleanup(async () => {
      const { data: cs } = await db.from("clients").select("id").in("email", emails);
      const ids = (cs ?? []).map((c) => c.id);
      if (ids.length) { await db.from("appointments").delete().in("client_id", ids); await db.from("clients").delete().in("id", ids); }
    });
  });
  const need = (t: { skip: (m: string) => void }) => { if (!svc) { t.skip("no open session times to book"); return true; } return false; };

  it("lists services and open times", async () => {
    const r = await call("/api/services");
    assert.equal(r.status, 200); assert.ok(Array.isArray(r.json.services) && r.json.services.length > 0);
    assert.equal((await call("/api/appointments/availability", { method: "POST", body: { service_id: "nope", timezone: "UTC", date: "2030-01-01" } })).status, 400);
    assert.equal((await call("/api/appointments/availability", { method: "POST", body: { service_id: "00000000-0000-4000-8000-000000000000", timezone: "UTC", month: "2030-01" } })).status, 404);
  });

  it("rejects incomplete or invalid requests", async (t) => {
    if (need(t)) return;
    assert.equal((await book(0, { service_id: "x" })).status, 400);
    assert.equal((await book(0, { scheduled_at: "not a date" })).status, 400);
    assert.equal((await book(0, { timezone: "Mars/Olympus" })).status, 400);
    assert.equal((await book(0, { client_name: "" })).status, 400);
    assert.equal((await book(0, { client_email: "nope" })).status, 400);
    assert.equal((await book(0, { scheduled_at: new Date(Date.now() - 86_400_000).toISOString() })).status === 201, false, "the past cannot be booked");
    assert.equal((await book(0, { scheduled_at: "2031-01-01T03:07:00.000Z" })).status === 201, false, "times off the offered grid are refused");
    assert.equal((await book(0, { numerology: { birth_name: "A", birth_date: "2999-01-01" } })).status, 400);
  });

  it("holds a time pending payment, refuses a second booking of it, and lets the hold lapse", async (t) => {
    if (need(t)) return;
    const a = await book(0);
    assert.equal(a.status, 201, a.text);
    assert.equal(a.json.appointment.status, "pending_payment");
    assert.equal(Number(a.json.appointment.amount_usd), svc!.price);
    assert.match(a.json.payment_url, new RegExp(`cash\\.app/.*/${svc!.price}$`));
    const second = await book(0);
    assert.equal(second.status, 409, "the same time cannot be held twice");
    // Not offered any more while held.
    const day = svc!.slots[0].slice(0, 10);
    const open = await call("/api/appointments/availability", { method: "POST", body: { service_id: svc!.serviceId, timezone: "UTC", date: day } });
    assert.ok(!(open.json.slots ?? []).some((s: { time: string }) => s.time === svc!.slots[0]));
    // Age the hold past its limit: the next availability check releases the time.
    await db.from("appointments").update({ created_at: new Date(Date.now() - 10 * 86_400_000).toISOString() }).eq("id", a.json.appointment.id);
    const again = await book(0);
    assert.equal(again.status, 201, "a lapsed hold frees the time: " + again.text);
    const old = await db.from("appointments").select("status").eq("id", a.json.appointment.id).single();
    assert.equal(old.data!.status, "cancelled");
  });

  it("a signed-in client sees their booking and can cancel it", async (t) => {
    if (need(t)) return;
    const c = await makeClient("book-owner");
    const r = await book(1, {}, c.email);
    assert.equal(r.status, 201, r.text);
    const cookie = clientCookie(c);
    const mine = await call("/api/client/appointments", { cookie });
    assert.equal(mine.status, 200);
    assert.ok(JSON.stringify(mine.json).includes(r.json.appointment.id));
    const other = await makeClient("book-other");
    assert.equal((await call(`/api/client/appointments/${r.json.appointment.id}/cancel`, { cookie: clientCookie(other), method: "POST", body: {} })).status, 404);
    const cancel = await call(`/api/client/appointments/${r.json.appointment.id}/cancel`, { cookie, method: "POST", body: { reason: "test" } });
    assert.ok([200, 409].includes(cancel.status), cancel.text); // 409 only if the cancellation window has closed
    if (cancel.status === 200) assert.equal((await db.from("appointments").select("status").eq("id", r.json.appointment.id).single()).data!.status, "cancelled");
  });
});
