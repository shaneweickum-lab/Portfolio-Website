import { before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { call, clientCookie, db, makeAdminCookie, makeClient, onCleanup, registerCleanup } from "./helpers";

registerCleanup();

describe("Promo codes for sessions and Friends access", () => {
  const tag = Date.now().toString(36).toUpperCase();
  let admin = "", serviceId = "", price = 0;
  const slots: string[] = [];
  const emails: string[] = [];
  const mk = (body: object) => call("/api/admin/codes", { cookie: admin, method: "POST", body });
  const book = (code: string | undefined, n: number) => {
    const email = `e2e-appt-${tag.toLowerCase()}-${n}@example.invalid`;
    emails.push(email);
    return call("/api/appointments", { method: "POST", body: { service_id: serviceId, scheduled_at: slots[n], timezone: "UTC", client_name: "E2E Booker", client_email: email, code } });
  };

  before(async () => {
    admin = await makeAdminCookie();
    onCleanup(async () => {
      await db.from("promo_codes").delete().like("code", `%${tag}`);
      const { data: cs } = await db.from("clients").select("id").in("email", emails);
      const ids = (cs ?? []).map((c) => c.id);
      if (ids.length) {
        await db.from("appointments").delete().in("client_id", ids);
        await db.from("clients").delete().in("id", ids);
      }
    });
    const { data: svc } = await db.from("services").select("id, price_usd").eq("active", true).eq("coming_soon", false).gt("price_usd", 1).limit(1).maybeSingle();
    if (!svc) return;
    serviceId = svc.id; price = Number(svc.price_usd);
    const now = new Date();
    for (let m = 0; m < 3 && slots.length < 4; m++) {
      const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + m, 1));
      const month = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
      const r = await call("/api/appointments/availability", { method: "POST", body: { service_id: serviceId, timezone: "UTC", month } });
      for (const day of Object.keys(r.json.days ?? {}).filter((k) => r.json.days[k] > 0)) {
        const s = await call("/api/appointments/availability", { method: "POST", body: { service_id: serviceId, timezone: "UTC", date: day } });
        // Every other slot, so the picked times can never touch each other's buffers.
        for (const slot of (s.json.slots ?? []).filter((_: unknown, i: number) => i % 3 === 0)) { if (slots.length < 4) slots.push(slot.time); }
        if (slots.length >= 4) break;
      }
    }
  });

  const needSlots = (t: { skip: (m: string) => void }) => { if (slots.length < 4) { t.skip("no open session times to book"); return true; } return false; };

  it("lets the admin make codes for sessions and for Friends access", async () => {
    assert.equal((await mk({ code: "ACC" + tag, applies_to: "access", kind: "percent", value: 10 })).status, 400);
    const a = await mk({ code: "ACC" + tag, applies_to: "access", kind: "free", max_uses: 1 });
    assert.equal(a.status, 201); assert.equal(a.json.applies_to, "access");
    assert.equal((await mk({ code: "HALF" + tag, applies_to: "appointment", kind: "percent", value: 50 })).status, 201);
    assert.equal((await mk({ code: "FREE" + tag, applies_to: "appointment", kind: "free", max_uses: 1 })).status, 201);
  });

  it("a percentage code lowers the amount, and cancelling gives the use back", async (t) => {
    if (needSlots(t)) return;
    const prev = await call("/api/appointments/promo", { method: "POST", body: { code: "half" + tag, service_id: serviceId } });
    assert.equal(prev.status, 200);
    assert.equal(prev.json.final, Math.round(price * 50) / 100);
    const r = await book("half" + tag, 0);
    assert.equal(r.status, 201, r.text);
    assert.equal(Number(r.json.appointment.amount_usd), Math.round(price * 50) / 100);
    assert.equal(r.json.appointment.status, "pending_payment");
    assert.match(r.json.payment_url, /cash\.app/);
    const uses = async () => (await db.from("promo_codes").select("uses").eq("code", "HALF" + tag).single()).data!.uses;
    assert.equal(await uses(), 1);
    const c = await call(`/api/admin/appointments/${r.json.appointment.id}`, { cookie: admin, method: "PATCH", body: { action: "cancel" } });
    assert.equal(c.status, 200);
    assert.equal(await uses(), 0);
  });

  it("a free code confirms the session at no cost, once, and wrong-scope codes are refused", async (t) => {
    if (needSlots(t)) return;
    const r = await book("free" + tag, 1);
    assert.equal(r.status, 201, r.text);
    assert.equal(r.json.appointment.status, "confirmed");
    assert.equal(Number(r.json.appointment.amount_usd), 0);
    assert.equal(r.json.payment_url, null);
    const again = await book("free" + tag, 2);
    assert.equal(again.status, 400);
    assert.match(again.json.error, /fully used/);
    assert.equal((await book("acc" + tag, 2)).status, 400); // an access code is not for sessions
    assert.equal((await book("nonsense" + tag, 2)).status, 400);
  });

  it("adds a code to a booking that is already waiting for payment", async (t) => {
    if (needSlots(t)) return;
    assert.equal((await mk({ code: "LATEH" + tag, applies_to: "appointment", kind: "percent", value: 50 })).status, 201);
    assert.equal((await mk({ code: "LATEF" + tag, applies_to: "appointment", kind: "free", max_uses: 1 })).status, 201);
    const c = await makeClient("late"), cookie = clientCookie(c);
    emails.push(c.email);
    const b = await call("/api/appointments", { method: "POST", body: { service_id: serviceId, scheduled_at: slots[2], timezone: "UTC", client_name: "E2E Late", client_email: c.email }, headers: { "x-real-ip": "10.88." + Math.floor(Math.random() * 250) + ".3" } });
    assert.equal(b.status, 201, b.text);
    const id = b.json.appointment.id;
    const apply = (code: string, ck = cookie) => call(`/api/client/appointments/${id}/apply-code`, { cookie: ck, method: "POST", body: { code } });
    assert.equal((await call(`/api/client/appointments/${id}/apply-code`, { method: "POST", body: { code: "x" } })).status, 401);
    assert.equal((await apply("nope" + tag)).status, 400);
    assert.equal((await apply("acc" + tag)).status, 400); // wrong kind of code
    const stranger = clientCookie(await makeClient("late-other"));
    assert.equal((await apply("lateh" + tag, stranger)).status, 404);
    const ok = await apply("lateh" + tag);
    assert.equal(ok.status, 200, ok.text);
    assert.equal(ok.json.final, Math.round(price * 50) / 100);
    assert.equal(ok.json.confirmed, false);
    const row = async () => (await db.from("appointments").select("status, amount_usd").eq("id", id).single()).data!;
    assert.equal(Number((await row()).amount_usd), Math.round(price * 50) / 100);
    assert.equal((await row()).status, "pending_payment");
    assert.equal((await apply("latef" + tag)).status, 400); // one code per booking
    // Cancelling gives the use back.
    assert.equal((await call(`/api/admin/appointments/${id}`, { cookie: admin, method: "PATCH", body: { action: "cancel" } })).status, 200);
    assert.equal((await db.from("promo_codes").select("uses").eq("code", "LATEH" + tag).single()).data!.uses, 0);
    assert.equal((await apply("latef" + tag)).status, 400); // and a cancelled booking takes no code
  });

  it("a free code on a waiting booking confirms it", async (t) => {
    if (needSlots(t)) return;
    const c = await makeClient("latefree"), cookie = clientCookie(c);
    emails.push(c.email);
    const b = await call("/api/appointments", { method: "POST", body: { service_id: serviceId, scheduled_at: slots[3], timezone: "UTC", client_name: "E2E Late", client_email: c.email }, headers: { "x-real-ip": "10.89." + Math.floor(Math.random() * 250) + ".3" } });
    assert.equal(b.status, 201, b.text);
    const id = b.json.appointment.id;
    const r = await call(`/api/client/appointments/${id}/apply-code`, { cookie, method: "POST", body: { code: "LATEF" + tag } });
    assert.equal(r.status, 200, r.text);
    assert.equal(r.json.confirmed, true);
    const row = (await db.from("appointments").select("status, amount_usd").eq("id", id).single()).data!;
    assert.equal(row.status, "confirmed"); assert.equal(Number(row.amount_usd), 0);
  });

  it("Friends is locked until a code (or a purchase) unlocks it", async () => {
    const c = await makeClient("access"), cookie = clientCookie(c);
    const s = await call("/api/client/community/profile", { cookie });
    assert.equal(s.json.access, false);
    const put = await call("/api/client/community/profile", { cookie, method: "PUT", body: { handle: "e2e_x" + tag.toLowerCase(), display_name: "X", agree: true } });
    assert.equal(put.status, 403); assert.equal(put.json.code, "locked");
    assert.equal((await call("/api/client/community/friends", { cookie })).status, 403);
    assert.equal((await call("/api/client/community/access", { cookie, method: "POST", body: { code: "FREE" + tag } })).status, 400);
    assert.equal((await call("/api/client/community/access", { cookie, method: "POST", body: { code: "acc" + tag } })).status, 200);
    assert.equal((await call("/api/client/community/profile", { cookie })).json.access, true);
    const ok = await call("/api/client/community/profile", { cookie, method: "PUT", body: { handle: "e2e_x" + tag.toLowerCase(), display_name: "X", agree: true } });
    assert.equal(ok.status, 201, ok.text);
    // The single use is gone for the next person.
    const other = await makeClient("access2");
    const r = await call("/api/client/community/access", { cookie: clientCookie(other), method: "POST", body: { code: "ACC" + tag } });
    assert.equal(r.status, 400);
    await db.from("member_profiles").delete().eq("client_id", c.id);
  });
});
