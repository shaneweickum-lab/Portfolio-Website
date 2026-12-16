import { describe, it, before } from "node:test";
import assert from "node:assert/strict";
import { call, clientCookie, db, makeAdminCookie, makeClient, onCleanup, registerCleanup } from "./helpers";

registerCleanup();

// The AI school's Sanctuary tools only exist when the build has NEXT_PUBLIC_WORKSHOP_ENABLED=true.
// With it off they must be invisible (404); with it on they must work and stay private to each student.
describe("AI school: Prompt Lab and Build log", () => {
  let a = "", b = "", on = false;
  before(async () => {
    a = clientCookie(await makeClient("ai-a")); b = clientCookie(await makeClient("ai-b"));
    on = (await call("/api/client/lab", { cookie: a })).status === 200;
  });

  it("needs a sign-in", async () => {
    for (const p of ["/api/client/lab", "/api/client/build-log"]) assert.equal((await call(p)).status, on ? 401 : 404);
  });

  it("saves, edits, keeps private and deletes a prompt", async (t) => {
    if (!on) return t.skip("Workshop flag is off in this build");
    const made = await call("/api/client/lab", { cookie: a, method: "POST", body: { title: "Email helper", task: "Draft a polite reminder", role: "Editor", tags: ["email", "  "] } });
    assert.equal(made.status, 201);
    const id = made.json.id;
    assert.deepEqual(made.json.tags, ["email"]);
    assert.equal((await call("/api/client/lab", { cookie: a, method: "POST", body: { title: "", task: "x" } })).status, 400);
    assert.equal((await call(`/api/client/lab/${id}`, { cookie: b })).status, 404);
    assert.equal((await call(`/api/client/lab/${id}`, { cookie: b, method: "DELETE" })).status, 404);
    const up = await call(`/api/client/lab/${id}`, { cookie: a, method: "PUT", body: { title: "Email helper v2", task: "Draft a firm reminder" } });
    assert.equal(up.json.title, "Email helper v2");
    assert.equal(((await call("/api/client/lab", { cookie: b })).json as unknown[]).length, 0);
    assert.equal((await call(`/api/client/lab/${id}`, { cookie: a, method: "DELETE" })).status, 200);
    assert.equal((await call(`/api/client/lab/${id}`, { cookie: a })).status, 404);
  });

  it("keeps build-log entries private and validates the status", async (t) => {
    if (!on) return t.skip("Workshop flag is off in this build");
    const made = await call("/api/client/build-log", { cookie: a, method: "POST", body: { content: "Tried a spreadsheet automation", status: "building", tags: ["sheets"] } });
    assert.equal(made.status, 201); assert.equal(made.json.status, "building");
    const odd = await call("/api/client/build-log", { cookie: a, method: "POST", body: { content: "Odd status", status: "nonsense" } });
    assert.equal(odd.json.status, null);
    assert.equal((await call("/api/client/build-log", { cookie: a, method: "POST", body: { content: "   " } })).status, 400);
    assert.equal((await call(`/api/client/build-log/${made.json.id}`, { cookie: b })).status, 404);
    assert.equal((await call(`/api/client/build-log/${made.json.id}`, { cookie: a, method: "DELETE" })).status, 200);
    await call(`/api/client/build-log/${odd.json.id}`, { cookie: a, method: "DELETE" });
  });

  it("sends a prompt for review, shares only what is public, and publishes on approval", async (t) => {
    if (!on) return t.skip("Workshop flag is off in this build");
    const admin = await makeAdminCookie();
    const mine = await call("/api/client/lab", { cookie: a, method: "POST", body: { title: "Share me", task: "Summarise a meeting", role: "Note taker", notes: "PRIVATE NOTE" } });
    onCleanup(async () => { await db.from("prompt_submissions").delete().eq("title", "Share me"); });
    assert.equal((await call("/api/client/lab/submit", { cookie: a, method: "POST", body: { prompt_id: "nope" } })).status, 400);
    assert.equal((await call("/api/client/lab/submit", { cookie: b, method: "POST", body: { prompt_id: mine.json.id } })).status, 404);
    const sent = await call("/api/client/lab/submit", { cookie: a, method: "POST", body: { prompt_id: mine.json.id, note: "please" } });
    assert.equal(sent.status, 201);
    assert.equal((await call("/api/client/lab/submit", { cookie: a, method: "POST", body: { prompt_id: mine.json.id } })).status, 409);
    const row = (await db.from("prompt_submissions").select("*").eq("id", sent.json.id).single()).data!;
    assert.ok(!JSON.stringify(row).includes("PRIVATE NOTE"));
    assert.equal(((await call("/api/client/lab/community", { cookie: b })).json as { id: string }[]).some((x) => x.id === sent.json.id), false);
    assert.equal((await call("/api/admin/prompts")).status, 401);
    assert.equal((await call(`/api/admin/prompts/${sent.json.id}`, { cookie: admin, method: "PATCH", body: { action: "reject" } })).status, 400);
    assert.equal((await call(`/api/admin/prompts/${sent.json.id}`, { cookie: admin, method: "PATCH", body: { action: "publish", title: "Share me", task: "Summarise a meeting clearly" } })).status, 200);
    const live = (await call("/api/client/lab/community", { cookie: b })).json as { id: string; task: string; author: string }[];
    assert.equal(live.find((x) => x.id === sent.json.id)?.task, "Summarise a meeting clearly");
    assert.equal((await call(`/api/admin/prompts/${sent.json.id}`, { cookie: admin, method: "PATCH", body: { action: "unpublish" } })).status, 200);
    assert.equal(((await call("/api/client/lab/community", { cookie: b })).json as { id: string }[]).some((x) => x.id === sent.json.id), false);
    await call(`/api/client/lab/${mine.json.id}`, { cookie: a, method: "DELETE" });
  });

  it("gives each school its own classroom page (and none while only one school is open)", async () => {
    for (const school of ["magick", "technology"]) assert.equal((await call(`/client/classroom/${school}`, { cookie: a })).status, on ? 200 : 404);
    assert.equal((await call("/client/classroom/philosophy", { cookie: a })).status, 404);
  });

  it("shows each school's teacher's board only to that school's students", async (t) => {
    if (!on) return t.skip("Workshop flag is off in this build");
    const admin = await makeAdminCookie();
    const { data: tech } = await db.from("courses").select("id").eq("wing", "tech").eq("published", true).limit(1).single();
    const student = await makeClient("ai-board-student");
    await db.from("enrollments").insert({ client_id: student.id, course_id: tech!.id, status: "active", amount_usd: 0 });
    const sc = clientCookie(student);
    onCleanup(async () => { await db.from("classroom_posts").delete().like("title", "E2E board%"); });

    assert.equal((await call("/api/admin/classroom?school=technology")).status, 401);
    assert.equal((await call("/api/admin/classroom", { cookie: admin, method: "POST", body: { school: "technology", kind: "resource", title: "E2E board bad link", url: "javascript:alert(1)" } })).status, 400);
    assert.equal((await call("/api/admin/classroom", { cookie: admin, method: "POST", body: { school: "philosophy", kind: "note", title: "E2E board x", body: "x" } })).status, 400);
    const post = await call("/api/admin/classroom", { cookie: admin, method: "POST", body: { school: "technology", kind: "announcement", title: "E2E board hello", body: "Welcome to class", pinned: true } });
    assert.equal(post.status, 201);
    const hidden = await call("/api/admin/classroom", { cookie: admin, method: "POST", body: { school: "technology", kind: "note", title: "E2E board draft", body: "Not yet", published: false } });

    const seen = (await call("/api/client/classroom/technology", { cookie: sc })).json as { title: string }[];
    assert.deepEqual(seen.map((x) => x.title), ["E2E board hello"]);
    assert.deepEqual((await call("/api/client/classroom/magick", { cookie: sc })).json, []);
    assert.deepEqual((await call("/api/client/classroom/technology", { cookie: a })).json, []);
    assert.equal((await call("/api/client/classroom/philosophy", { cookie: sc })).status, 404);
    assert.equal((await call(`/api/admin/classroom/${hidden.json.id}`, { cookie: admin, method: "DELETE" })).status, 200);
    assert.equal((await call(`/api/admin/classroom/${post.json.id}`, { cookie: admin, method: "PUT", body: { school: "technology", kind: "announcement", title: "E2E board hello again", body: "Updated" } })).status, 200);
  });
});
