import { before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { call, clientCookie, db, makeAdminCookie, makeClient, registerCleanup, type TestClient } from "./helpers";

registerCleanup();

describe("Codex: saved people and notes", () => {
  let a: TestClient, b: TestClient, ca = "", cb = "", pid = "";
  before(async () => { a = await makeClient("codex-a"); b = await makeClient("codex-b"); ca = clientCookie(a); cb = clientCookie(b); });

  it("needs a signed-in client", async () => assert.equal((await call("/api/client/codex")).status, 401));

  it("creates a profile, only one 'self', and validates input", async () => {
    const r = await call("/api/client/codex", { cookie: ca, method: "POST", body: { label: "Me", birth_name: "Mary Ann Lee", birth_date: "1990-12-25", hebrew_name: "מרי", is_self: true } });
    assert.equal(r.status, 201); assert.equal(r.json.is_self, true); pid = r.json.id;
    const post = (body: object) => call("/api/client/codex", { cookie: ca, method: "POST", body }).then((x) => x.status);
    assert.equal(await post({ label: "Me2", birth_name: "X Y", birth_date: "1991-01-01", is_self: true }), 409);
    assert.equal(await post({ label: "F", birth_name: "X Y", birth_date: "2999-01-01" }), 400);
    assert.equal(await post({ label: "H", birth_name: "X Y", birth_date: "1991-01-01", hebrew_name: "abc" }), 400);
    assert.equal(await post({ label: "N", birth_date: "1991-01-01" }), 400);
  });

  it("keeps people private to their owner", async () => {
    assert.equal((await call("/api/client/codex", { cookie: cb })).json.length, 0);
    assert.equal((await call(`/api/client/codex/${pid}`, { cookie: cb, method: "PATCH", body: { label: "hack" } })).status, 404);
    await call(`/api/client/codex/${pid}`, { cookie: cb, method: "DELETE" });
    assert.equal((await call("/api/client/codex", { cookie: ca })).json.length, 1, "another client's delete must not remove it");
    const r = await call(`/api/client/codex/${pid}`, { cookie: ca, method: "PATCH", body: { label: "Myself" } });
    assert.equal(r.json.label, "Myself");
  });

  it("allows six people at most, and exports them", async () => {
    for (let i = 0; i < 5; i++) await call("/api/client/codex", { cookie: ca, method: "POST", body: { label: "P" + i, birth_name: "Ada Grace", birth_date: "1990-07-14" } });
    assert.equal((await call("/api/client/codex", { cookie: ca, method: "POST", body: { label: "7", birth_name: "A B", birth_date: "1990-07-14" } })).status, 409);
    const exp = await call("/api/client/account/export", { cookie: ca });
    assert.equal(exp.json.codex_profiles.length, 6);
  });

  it("renders the locked report for the owner and 404 for others", async () => {
    const mine = await call(`/client/codex/${pid}`, { cookie: ca });
    assert.equal(mine.status, 200); assert.match(mine.text, /Mary Ann Lee/);
    assert.equal((await call(`/client/codex/${pid}`, { cookie: cb })).status, 404);
  });

  it("serves public notes and lets only an admin edit them", async () => {
    const pub = await call("/api/codex/notes");
    assert.ok(pub.json.length >= 6 && pub.json.every((n: { published: boolean }) => n.published !== false));
    assert.equal((await call("/api/admin/codex/notes")).status, 401);
    const admin = await makeAdminCookie();
    const list = (await call("/api/admin/codex/notes", { cookie: admin })).json;
    const orig = list[0];
    assert.equal((await call(`/api/admin/codex/notes/${orig.id}`, { cookie: admin, method: "PATCH", body: { classification: "nonsense" } })).status, 400);
    const ok = await call(`/api/admin/codex/notes/${orig.id}`, { cookie: admin, method: "PATCH", body: { verified: true, classification: "author-perspective" } });
    assert.equal(ok.json.verified, true);
    await call(`/api/admin/codex/notes/${orig.id}`, { cookie: admin, method: "PATCH", body: { verified: orig.verified, classification: orig.classification } });
  });

  it("leaves nothing behind", async () => { await db.from("codex_profiles").delete().in("client_id", [a.id, b.id]); });
});

describe("Codex: sharing with the practitioner", () => {
  let ca = "", cb = "", admin = "";
  let open: { id: string; shared_at: string | null }, hidden: { id: string };
  before(async () => {
    const a = await makeClient("share-a"), b = await makeClient("share-b");
    ca = clientCookie(a); cb = clientCookie(b); admin = await makeAdminCookie();
    const mk = (label: string, name: string) => call("/api/client/codex", { cookie: ca, method: "POST", body: { label, birth_name: name, birth_date: "1990-12-25" } }).then((r) => r.json);
    open = await mk("Open", "Mary Ann Lee"); hidden = await mk("Hidden", "Private Person");
  });

  it("starts private and cannot be shared by someone else", async () => {
    assert.equal(open.shared_at, null);
    assert.equal((await call(`/api/client/codex/${open.id}`, { cookie: cb, method: "PATCH", body: { shared: true } })).status, 404);
  });
  it("shows the admin only shared profiles, and only while shared", async () => {
    assert.equal((await call(`/api/client/codex/${open.id}`, { cookie: ca, method: "PATCH", body: { shared: true } })).status, 200);
    assert.equal((await call("/api/admin/codex/shared")).status, 401);
    const list = (await call("/api/admin/codex/shared", { cookie: admin })).json;
    assert.ok(list.some((x: { id: string }) => x.id === open.id) && !list.some((x: { id: string }) => x.id === hidden.id));
    assert.equal((await call(`/admin/codex/shared/${open.id}`, { cookie: admin })).status, 200);
    assert.equal((await call(`/admin/codex/shared/${hidden.id}`, { cookie: admin })).status, 404);
    const off = await call(`/api/client/codex/${open.id}`, { cookie: ca, method: "PATCH", body: { shared: false } });
    assert.equal(off.json.shared_at, null);
    assert.equal((await call(`/admin/codex/shared/${open.id}`, { cookie: admin })).status, 404);
  });
});
