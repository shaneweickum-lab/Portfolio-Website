import { describe, it } from "node:test";
import assert from "node:assert/strict";
import bcrypt from "bcryptjs";
import { call, clientCookie, db, onCleanup, registerCleanup } from "./helpers";

registerCleanup();

describe("Account deletion", () => {
  it("anonymises the client and scrubs what they wrote on their bookings", async () => {
    const pw = "correct horse battery";
    const email = `e2e-del-${Date.now()}@example.invalid`;
    const { data: c } = await db.from("clients").insert({ name: "Delete Me", email, timezone: "UTC" }).select("id, email").single();
    onCleanup(async () => { await db.from("clients").delete().eq("id", c!.id); });
    await db.from("auth_users").insert({ client_id: c!.id, email, password_hash: await bcrypt.hash(pw, 4), verified: true });
    const { data: svc } = await db.from("services").select("id").eq("active", true).limit(1).single();
    const { data: ap, error } = await db.from("appointments").insert({
      client_id: c!.id, service_id: svc!.id, scheduled_at: new Date(Date.now() + 9e8).toISOString(), duration_minutes: 20, amount_usd: 40,
      status: "pending_payment", client_notes: "private words", numerology: { name: "X Y", dob: "1990-01-01" }, reading_summary: "a summary", admin_notes: "my note", timezone: "UTC",
    }).select("id").single();
    assert.ifError(error);
    onCleanup(async () => { await db.from("appointments").delete().eq("id", ap!.id); });

    assert.equal((await call("/api/client/account", { cookie: clientCookie(c!), method: "DELETE", body: { password: "wrong password" } })).status, 403);
    assert.equal((await call("/api/client/account", { cookie: clientCookie(c!), method: "DELETE", body: { password: pw } })).status, 200);

    const a = (await db.from("appointments").select("client_notes, numerology, reading_summary, admin_notes, service_id").eq("id", ap!.id).single()).data!;
    assert.equal(a.client_notes, null); assert.equal(a.numerology, null); assert.equal(a.reading_summary, null);
    assert.equal(a.service_id, svc!.id); assert.equal(a.admin_notes, "my note");
    const cl = (await db.from("clients").select("name, email").eq("id", c!.id).single()).data!;
    assert.equal(cl.name, "Deleted account"); assert.ok(cl.email.startsWith("deleted+"));
    assert.equal((await db.from("auth_users").select("client_id").eq("client_id", c!.id)).data!.length, 0);
  });
});
