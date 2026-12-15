import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { call, clientCookie, makeAdminCookie, makeClient, registerCleanup } from "./helpers";

registerCleanup();
const pos = (x: number, y: number, label: string) => ({ label, hint: "", x, y });

describe("Community spread submissions", () => {
  let ca = "", cb = "", admin = "", sid = "", subId = "";
  const S = "/api/client/studio/spreads";
  const body = { name: "Moon Fork", blurb: "Two roads", positions: [pos(0, 0, "Here"), pos(2, 0, "Road A"), pos(4, 0, "Road B")] };

  it("needs sign-in; admin routes need an admin", async () => {
    ca = clientCookie(await makeClient("sub-a")); cb = clientCookie(await makeClient("sub-b")); admin = await makeAdminCookie();
    assert.equal((await call(`${S}/submit`)).status, 401);
    assert.equal((await call(`${S}/community`)).status, 401);
    assert.equal((await call("/api/admin/spreads")).status, 401);
    assert.equal((await call("/api/admin/spreads", { cookie: ca })).status, 401);
  });

  it("submits a copy, only of your own spread, once while waiting", async () => {
    sid = (await call(S, { cookie: ca, method: "POST", body })).json.id;
    assert.equal((await call(`${S}/submit`, { cookie: cb, method: "POST", body: { spread_id: sid } })).status, 404);
    assert.equal((await call(`${S}/submit`, { cookie: ca, method: "POST", body: { spread_id: "nope" } })).status, 400);
    const r = await call(`${S}/submit`, { cookie: ca, method: "POST", body: { spread_id: sid, note: "for friends" } });
    assert.equal(r.status, 201, r.text); subId = r.json.id;
    assert.equal(r.json.status, "pending");
    assert.equal((await call(`${S}/submit`, { cookie: ca, method: "POST", body: { spread_id: sid } })).status, 409);
    // later edits don't change the submitted copy
    await call(`${S}/${sid}`, { cookie: ca, method: "PUT", body: { ...body, name: "Changed" } });
    const mine = await call(`${S}/submit`, { cookie: ca });
    assert.equal(mine.json[0].name, "Moon Fork");
    assert.equal((await call(`${S}/community`, { cookie: cb })).json.some((x: { id: string }) => x.id === subId), false);
  });

  it("the owner can decline only with a note, then publish", async () => {
    const q = await call("/api/admin/spreads", { cookie: admin });
    assert.ok(q.json.some((x: { id: string }) => x.id === subId));
    assert.equal((await call(`/api/admin/spreads/${subId}`, { cookie: admin, method: "PATCH", body: { action: "reject" } })).status, 400);
    assert.equal((await call(`/api/admin/spreads/${subId}`, { cookie: admin, method: "PATCH", body: { action: "bogus" } })).status, 400);
    const p = await call(`/api/admin/spreads/${subId}`, { cookie: admin, method: "PATCH", body: { action: "publish", name: "Moon Fork (tidied)" } });
    assert.equal(p.status, 200, p.text);
    assert.equal((await call(`/api/admin/spreads/${subId}`, { cookie: admin, method: "PATCH", body: { action: "publish" } })).status, 409);
  });

  it("a published spread can be used by anyone and survives unpublishing in readings", async () => {
    const list = await call(`${S}/community`, { cookie: cb });
    const found = list.json.find((x: { id: string }) => x.id === subId);
    assert.ok(found); assert.equal(found.name, "Moon Fork (tidied)");
    const rd = await call("/api/client/studio", { cookie: cb, method: "POST", body: { seeker_name: "Sam", question: "q?", spread: `community:${subId}`, reversals: false } });
    assert.equal(rd.status, 201, rd.text);
    assert.equal(rd.json.cards.length, 3);
    assert.equal((await call(`/api/admin/spreads/${subId}`, { cookie: admin, method: "PATCH", body: { action: "unpublish" } })).status, 200);
    assert.equal((await call(`${S}/community`, { cookie: cb })).json.some((x: { id: string }) => x.id === subId), false);
    assert.equal((await call("/api/client/studio", { cookie: cb, method: "POST", body: { seeker_name: "Sam", question: "q?", spread: `community:${subId}` } })).status, 400);
    const again = await call(`/api/client/studio/${rd.json.id}`, { cookie: cb });
    assert.equal(again.json.spread_def.positions.length, 3);
  });
});
