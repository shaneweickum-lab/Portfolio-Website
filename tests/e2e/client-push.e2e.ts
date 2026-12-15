import { before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { call, clientCookie, db, makeClient, registerCleanup, type TestClient } from "./helpers";

registerCleanup();

// The e2e server runs with push turned off (no private key), so nothing is ever sent to a real
// push service. Subscriptions are written straight to the table to test ownership and preferences.
describe("Client notifications", () => {
  let a: TestClient, b: TestClient, ca = "", cb = "";
  const endpoint = `https://fcm.googleapis.com/fcm/send/e2e-${Date.now()}-${Math.floor(Math.random() * 1e6)}`;

  before(async () => {
    a = await makeClient("push-a");
    b = await makeClient("push-b");
    ca = clientCookie(a);
    cb = clientCookie(b);
    const { error } = await db.from("client_push_subscriptions").insert({ client_id: a.id, endpoint, p256dh: "p256dh-test-key", auth: "auth-test-key" });
    assert.ifError(error);
  });

  it("needs a signed-in client", async () => {
    assert.equal((await call("/api/client/push")).status, 401);
    assert.equal((await call("/api/client/push", { method: "POST", body: {} })).status, 401);
    assert.equal((await call("/api/client/push", { method: "PATCH", body: {} })).status, 401);
    assert.equal((await call("/api/client/push", { method: "DELETE", body: {} })).status, 401);
    assert.equal((await call("/api/client/push/test", { method: "POST", body: {} })).status, 401);
  });

  it("reports when the server has no push keys, and refuses to subscribe", async () => {
    const g = await call("/api/client/push", { cookie: ca });
    assert.equal(g.status, 200);
    assert.equal(g.json.configured, false);
    assert.equal(g.json.publicKey, null);
    const p = await call("/api/client/push", { cookie: ca, method: "POST", body: { subscription: { endpoint, keys: { p256dh: "p256dh-test-key", auth: "auth-test-key" } } } });
    assert.equal(p.status, 503);
  });

  it("only shows a device's subscription to the client who owns it", async () => {
    const mine = await call(`/api/client/push?endpoint=${encodeURIComponent(endpoint)}`, { cookie: ca });
    assert.equal(mine.json.subscribed, true);
    assert.deepEqual(mine.json.prefs, { sessions: true, friends: true });
    const theirs = await call(`/api/client/push?endpoint=${encodeURIComponent(endpoint)}`, { cookie: cb });
    assert.equal(theirs.json.subscribed, false);
    assert.equal(theirs.json.prefs, null);
  });

  it("validates and saves preferences for the owner only", async () => {
    assert.equal((await call("/api/client/push", { cookie: ca, method: "PATCH", body: { endpoint, prefs: { sessions: "yes" } } })).status, 400);
    assert.equal((await call("/api/client/push", { cookie: ca, method: "PATCH", body: { endpoint: "https://evil.example.com/x", prefs: { sessions: true, friends: true } } })).status, 400);
    assert.equal((await call("/api/client/push", { cookie: cb, method: "PATCH", body: { endpoint, prefs: { sessions: false, friends: false } } })).status, 404);
    const ok = await call("/api/client/push", { cookie: ca, method: "PATCH", body: { endpoint, prefs: { sessions: true, friends: false } } });
    assert.equal(ok.status, 200);
    const { data } = await db.from("client_push_subscriptions").select("prefs").eq("endpoint", endpoint).single();
    assert.deepEqual(data!.prefs, { sessions: true, friends: false });
  });

  it("removes a device only for its owner", async () => {
    await call("/api/client/push", { cookie: cb, method: "DELETE", body: { endpoint } });
    assert.equal((await db.from("client_push_subscriptions").select("id").eq("endpoint", endpoint)).data!.length, 1);
    assert.equal((await call("/api/client/push", { cookie: ca, method: "DELETE", body: { endpoint } })).status, 200);
    assert.equal((await db.from("client_push_subscriptions").select("id").eq("endpoint", endpoint)).data!.length, 0);
  });

  it("removes a client's devices when the account is deleted", async () => {
    const c = await makeClient("push-c");
    const ep = endpoint + "-c";
    await db.from("client_push_subscriptions").insert({ client_id: c.id, endpoint: ep, p256dh: "p256dh-test-key", auth: "auth-test-key" });
    await db.from("clients").delete().eq("id", c.id);
    assert.equal((await db.from("client_push_subscriptions").select("id").eq("endpoint", ep)).data!.length, 0);
  });

  it("keeps the reminder job behind the cron secret", async () => {
    assert.equal((await call("/api/cron/session-reminders")).status, 401);
    assert.equal((await call("/api/cron/session-reminders", { headers: { authorization: "Bearer wrong-secret-wrong-secret" } })).status, 401);
  });
});
