import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { call, db, makeAdminCookie, onCleanup, registerCleanup } from "./helpers";

registerCleanup();

describe("Health and the error log", () => {
  const marker = "e2e-marker-" + Date.now().toString(36);
  onCleanup(async () => { await db.from("error_log").delete().like("message", `%${marker}%`); });

  it("answers the uptime check", async () => {
    const r = await call("/api/health");
    assert.equal(r.status, 200); assert.equal(r.json.ok, true);
    assert.match(r.headers.get("cache-control") ?? "", /no-store/);
    assert.deepEqual(Object.keys(r.json).sort(), ["ms", "ok"]);
  });

  it("sends the security headers", async () => {
    const r = await call("/");
    assert.equal(r.headers.get("x-content-type-options"), "nosniff");
    assert.equal(r.headers.get("x-frame-options"), "DENY");
    assert.ok(r.headers.get("referrer-policy"));
    assert.equal(r.headers.get("x-powered-by"), null);
  });

  it("keeps browser error reports small and free of query strings, and only the admin can read them", async () => {
    const r = await call("/api/log-error", { method: "POST", body: { message: marker + " " + "x".repeat(900), path: "/client/studio/0b8f5c2a-6f3e-4c1d-9a55-1a2b3c4d5e6f?token=SECRET#frag", digest: "d1" } });
    assert.equal(r.status, 200);
    const { data } = await db.from("error_log").select("*").like("message", `%${marker}%`);
    assert.equal(data!.length, 1);
    assert.equal(data![0].source, "browser");
    assert.ok(data![0].message.length <= 500);
    assert.equal(data![0].path, "/client/studio/:id", "no query string, no ids");
    assert.equal((await call("/api/admin/errors")).status, 401);
    assert.equal((await call("/api/admin/errors", { method: "DELETE" })).status, 401);
    const admin = await makeAdminCookie();
    const list = await call("/api/admin/errors", { cookie: admin });
    assert.equal(list.status, 200);
    assert.ok(list.json.errors.some((e: { message: string }) => e.message.includes(marker)));
    assert.ok(typeof list.json.last24h === "number");
  });

  it("ignores junk without failing", async () => {
    assert.equal((await call("/api/log-error", { method: "POST", body: "not json" as unknown as object })).status, 200);
  });
});
