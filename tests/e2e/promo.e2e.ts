import { before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { call, clientCookie, db, makeAdminCookie, makeClient, onCleanup, registerCleanup } from "./helpers";
import { priceWith } from "../../src/lib/promo";

registerCleanup();

describe("Promo code arithmetic", () => {
  it("never goes below zero and rounds to cents", () => {
    assert.equal(priceWith("free", 0, 50), 0);
    assert.equal(priceWith("percent", 20, 39.99), 31.99);
    assert.equal(priceWith("percent", 100, 50), 0);
    assert.equal(priceWith("percent", 250, 50), 0);
    assert.equal(priceWith("amount", 10, 39.99), 29.99);
    assert.equal(priceWith("amount", 100, 39.99), 0);
  });
});

describe("Promo codes", () => {
  let admin = "", slug = "", courseId = "", otherCourseId = "";
  const tag = Date.now().toString(36).toUpperCase();
  const mk = async (body: object) => call("/api/admin/codes", { cookie: admin, method: "POST", body });
  const people: Array<{ id: string; cookie: string }> = [];
  const person = async () => { const c = await makeClient("promo"); const p = { id: c.id, cookie: clientCookie(c) }; people.push(p); return p; };
  const enrol = (cookie: string, code?: string, s = slug) => call(`/api/client/courses/${s}/enroll`, { cookie, method: "POST", body: { code } });

  before(async () => {
    admin = await makeAdminCookie();
    slug = "e2e-promo-" + tag.toLowerCase();
    const row = { title: "E2E promo course", slug, published: true, price_usd: 50, wing: "spiritual" };
    const { data, error } = await db.from("courses").insert(row).select("id").single();
    assert.ifError(error);
    courseId = data!.id;
    const o = await db.from("courses").insert({ ...row, title: "E2E other", slug: slug + "-b" }).select("id").single();
    otherCourseId = o.data!.id;
    // Codes that are not tied to a course would survive the course being removed, and these tests run against a real database.
    onCleanup(async () => {
      await db.from("promo_codes").delete().like("code", `%${tag}`);
      await db.from("courses").delete().in("id", [courseId, otherCourseId]);
    });
  });

  it("keeps the admin screens closed to everyone else", async () => {
    assert.equal((await call("/api/admin/codes")).status, 401);
    assert.equal((await call("/api/admin/codes", { method: "POST", body: {} })).status, 401);
    const p = await person();
    assert.equal((await call("/api/admin/codes", { cookie: p.cookie })).status, 401);
  });

  it("validates new codes", async () => {
    assert.equal((await mk({ code: "x", kind: "free" })).status, 400);
    assert.equal((await mk({ code: "OK" + tag, kind: "nope" })).status, 400);
    assert.equal((await mk({ code: "OK" + tag, kind: "percent", value: 150 })).status, 400);
    assert.equal((await mk({ code: "OK" + tag, kind: "percent", value: 0 })).status, 400);
    assert.equal((await mk({ code: "OK" + tag, kind: "free", max_uses: 0 })).status, 400);
    assert.equal((await mk({ code: "OK" + tag, kind: "free", max_uses: 1.5 })).status, 400);
  });

  it("a free code with one use unlocks the course once, and no second person can take it", async () => {
    const r = await mk({ code: "free" + tag, kind: "free", max_uses: 1, course_id: courseId });
    assert.equal(r.status, 201); assert.equal(r.json.code, "FREE" + tag);
    assert.equal((await mk({ code: "FREE" + tag, kind: "free" })).status, 409, "duplicate");
    const a = await person(), b = await person();
    const prev = await call(`/api/client/courses/${slug}/promo`, { cookie: a.cookie, method: "POST", body: { code: "free" + tag } });
    assert.equal(prev.status, 200); assert.equal(prev.json.final, 0);
    assert.equal((await db.from("promo_codes").select("uses").eq("code", "FREE" + tag).single()).data!.uses, 0, "preview uses nothing");
    const e = await enrol(a.cookie, "free" + tag);
    assert.equal(e.json.enrolled, true);
    const { data: en } = await db.from("enrollments").select("status").eq("client_id", a.id).eq("course_id", courseId).single();
    assert.equal(en!.status, "active");
    const second = await enrol(b.cookie, "FREE" + tag);
    assert.equal(second.status, 400); assert.match(second.json.error, /fully used/);
    assert.equal((await db.from("enrollments").select("id").eq("client_id", b.id)).data!.length, 0);
    const list = await call("/api/admin/codes", { cookie: admin });
    assert.equal(list.json.find((c: { code: string }) => c.code === "FREE" + tag).uses, 1);
  });

  it("a percentage lowers the amount asked for, and a declined request gives the use back", async () => {
    await mk({ code: "pct" + tag, kind: "percent", value: 20, max_uses: 2 });
    const a = await person();
    const e = await enrol(a.cookie, "PCT" + tag);
    assert.equal(e.status, 202); assert.equal(e.json.amount_usd, 40);
    const { data: en } = await db.from("enrollments").select("id, status, amount_usd").eq("client_id", a.id).single();
    assert.deepEqual([en!.status, Number(en!.amount_usd)], ["pending_payment", 40]);
    assert.equal((await call(`/api/admin/enrollments/${en!.id}`, { cookie: admin, method: "PATCH", body: { action: "decline" } })).status, 200);
    assert.equal((await db.from("promo_codes").select("uses").eq("code", "PCT" + tag).single()).data!.uses, 0, "use returned");
    const again = await enrol(a.cookie, "PCT" + tag);
    assert.equal(again.json.amount_usd, 40, "can try again after a decline");
  });

  it("refuses unknown, switched-off, expired, wrong-course and repeat use", async () => {
    const a = await person();
    assert.equal((await enrol(a.cookie, "NOPE" + tag)).status, 400);
    const off = (await mk({ code: "off" + tag, kind: "free" })).json;
    await call(`/api/admin/codes/${off.id}`, { cookie: admin, method: "PATCH", body: { active: false } });
    assert.match((await enrol(a.cookie, "OFF" + tag)).json.error, /not valid/);
    await mk({ code: "old" + tag, kind: "free", expires_at: new Date(Date.now() - 864e5).toISOString() });
    assert.match((await enrol(a.cookie, "OLD" + tag)).json.error, /expired/);
    await mk({ code: "oth" + tag, kind: "free", course_id: otherCourseId });
    assert.match((await enrol(a.cookie, "OTH" + tag)).json.error, /different course/);
    assert.equal((await db.from("enrollments").select("id").eq("client_id", a.id)).data!.length, 0, "nothing was created");
  });

  it("an unlimited code works for many people, and only once each", async () => {
    await mk({ code: "many" + tag, kind: "amount", value: 100 }); // covers the whole price
    const ps = await Promise.all([person(), person(), person()]);
    const res = await Promise.all(ps.map((p) => enrol(p.cookie, "MANY" + tag)));
    assert.ok(res.every((r) => r.json.enrolled === true));
    const c = (await call("/api/admin/codes", { cookie: admin })).json.find((x: { code: string }) => x.code === "MANY" + tag);
    assert.equal(c.uses, 3);
    const who = await call(`/api/admin/codes/${c.id}`, { cookie: admin });
    assert.equal(who.json.length, 3);
  });

  it("never lets more people through than the limit, even all at once", async () => {
    await mk({ code: "race" + tag, kind: "free", max_uses: 3 });
    const ps = await Promise.all(Array.from({ length: 8 }, () => person()));
    const res = await Promise.all(ps.map((p) => enrol(p.cookie, "RACE" + tag)));
    assert.equal(res.filter((r) => r.json.enrolled === true).length, 3);
    assert.equal((await db.from("promo_codes").select("uses").eq("code", "RACE" + tag).single()).data!.uses, 3);
    assert.equal((await db.from("enrollments").select("id").eq("course_id", courseId).in("client_id", ps.map((p) => p.id))).data!.length, 3);
  });

  it("can raise a limit, and only an unused code can be removed", async () => {
    const used = (await call("/api/admin/codes", { cookie: admin })).json.find((x: { code: string }) => x.code === "RACE" + tag);
    assert.equal((await call(`/api/admin/codes/${used.id}`, { cookie: admin, method: "PATCH", body: { max_uses: 5 } })).json.max_uses, 5);
    assert.equal((await call(`/api/admin/codes/${used.id}`, { cookie: admin, method: "DELETE" })).status, 409);
    const fresh = (await mk({ code: "del" + tag, kind: "free" })).json;
    assert.equal((await call(`/api/admin/codes/${fresh.id}`, { cookie: admin, method: "DELETE" })).status, 200);
  });

  // Their own address, so the enrolment limiter's count from the tests above does not leak into these.
  const ip = { "x-real-ip": "10.77." + (Date.now() % 250) + ".9" };
  const apply = (cookie: string, code: string) => call(`/api/client/courses/${slug}/apply-code`, { cookie, method: "POST", body: { code }, headers: ip });
  const enrolHere = (cookie: string, code?: string) => call(`/api/client/courses/${slug}/enroll`, { cookie, method: "POST", body: { code }, headers: ip });

  it("adds a code to a reservation that is already waiting for payment", async () => {
    await mk({ code: "late" + tag, kind: "percent", value: 20, course_id: courseId });
    const p = await person();
    assert.equal((await apply(p.cookie, "LATE" + tag)).status, 400, "nothing reserved yet");
    assert.equal((await enrolHere(p.cookie)).json.amount_usd, 50);
    assert.equal((await apply(p.cookie, "nope" + tag)).status, 400, "unknown code");
    const ok = await apply(p.cookie, "late" + tag);
    assert.equal(ok.status, 200, ok.text);
    assert.equal(ok.json.final, 40);
    assert.equal(ok.json.unlocked, false);
    assert.equal(Number((await db.from("enrollments").select("amount_usd").eq("client_id", p.id).eq("course_id", courseId).single()).data!.amount_usd), 40);
    assert.equal((await enrolHere(p.cookie)).json.amount_usd, 40, "the new total is what they are asked to pay");
    assert.equal((await apply(p.cookie, "late" + tag)).status, 400, "one code per reservation");
    assert.equal((await db.from("promo_codes").select("uses").eq("code", "LATE" + tag).single()).data!.uses, 1);
  });

  it("a free code on a waiting reservation unlocks the course", async () => {
    await mk({ code: "latefree" + tag, kind: "free", max_uses: 1, course_id: courseId });
    const p = await person();
    await enrolHere(p.cookie);
    const r = await apply(p.cookie, "latefree" + tag);
    assert.equal(r.status, 200, r.text);
    assert.equal(r.json.unlocked, true);
    assert.equal((await db.from("enrollments").select("status").eq("client_id", p.id).eq("course_id", courseId).single()).data!.status, "active");
    const q = await person();
    await enrolHere(q.cookie);
    assert.equal((await apply(q.cookie, "latefree" + tag)).status, 400, "the single use is gone");
  });

  it("will not touch a course that is already unlocked, or someone else's reservation", async () => {
    await mk({ code: "late2" + tag, kind: "free", course_id: courseId });
    const a = await person(), b = await person();
    await enrolHere(a.cookie, "late2" + tag);
    assert.equal((await apply(a.cookie, "late2" + tag)).status, 400, "already active");
    assert.equal((await apply(b.cookie, "late2" + tag)).status, 400, "b has no reservation");
    assert.equal((await call(`/api/client/courses/${slug}/apply-code`, { method: "POST", body: { code: "x" } })).status, 401);
  });
});
