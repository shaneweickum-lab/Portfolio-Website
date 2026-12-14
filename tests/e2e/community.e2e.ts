import { before, describe, it } from "node:test";
import assert from "node:assert/strict";
import bcrypt from "bcryptjs";
import { call, clientCookie, db, grantFriends, makeAdminCookie, makeClient, onCleanup, registerCleanup } from "./helpers";
import { buildQuiz } from "../../src/lib/studio";

registerCleanup();

const C = "/api/client/community";
const tag = Math.random().toString(36).slice(2, 8);

describe("Friends, chat and shared readings", () => {
  let admin = "";
  const P: Record<string, { id: string; cookie: string; handle: string; email: string }> = {};
  const join = async (name: string) => {
    const c = await makeClient("comm-" + name);
    const handle = `e2e_${name}_${tag}`;
    if (name !== "locked") await grantFriends(c);
    P[name] = { id: c.id, cookie: clientCookie(c), handle, email: c.email };
    return P[name];
  };
  const profile = (name: string, extra: object = {}) => call(`${C}/profile`, { cookie: P[name].cookie, method: "PUT", body: { handle: P[name].handle, display_name: name.toUpperCase(), bio: "hello", agree: true, ...extra } });
  const befriend = async (a: string, b: string) => {
    const r = await call(`${C}/friends`, { cookie: P[a].cookie, method: "POST", body: { handle: P[b].handle } });
    const list = await call(`${C}/friends`, { cookie: P[b].cookie });
    const id = list.json.incoming.find((x: { handle: string }) => x.handle === P[a].handle).id;
    await call(`${C}/friends/${id}`, { cookie: P[b].cookie, method: "PATCH", body: { action: "accept" } });
    return { requestStatus: r.status, friendshipId: id as string };
  };

  before(async () => {
    admin = await makeAdminCookie();
    for (const n of ["ann", "bo", "cy"]) await join(n);
  });

  it("needs a signed-in client, and a profile before anything social", async () => {
    assert.equal((await call(`${C}/friends`)).status, 401);
    const r = await call(`${C}/friends`, { cookie: P.ann.cookie });
    assert.equal(r.status, 403); assert.equal(r.json.code, "no_profile");
    assert.equal((await call(`${C}/people?q=ab`, { cookie: P.ann.cookie })).status, 403);
  });

  it("creates a profile only with agreement and a valid, unique handle", async () => {
    assert.equal((await profile("ann", { agree: false })).status, 400);
    assert.equal((await profile("ann", { handle: "A B" })).status, 400);
    assert.equal((await profile("ann", { display_name: "" })).status, 400);
    assert.equal((await profile("ann")).status, 201);
    assert.equal((await profile("bo", { handle: P.ann.handle.toUpperCase() })).status, 409, "taken, case-insensitively");
    assert.equal((await profile("bo")).status, 201);
    assert.equal((await profile("cy")).status, 201);
    assert.equal((await profile("ann", { bio: "updated", agree: false })).status, 200, "edits need no new agreement");
  });

  it("finds members by handle, never yourself, and shows how you are connected", async () => {
    const r = await call(`${C}/people?q=${P.bo.handle.slice(0, 8)}`, { cookie: P.ann.cookie });
    assert.ok(r.json.some((p: { handle: string; relation: string }) => p.handle === P.bo.handle && p.relation === "none"));
    assert.ok(!r.json.some((p: { handle: string }) => p.handle === P.ann.handle));
    assert.deepEqual((await call(`${C}/people?q=a`, { cookie: P.ann.cookie })).json, [], "too short");
    assert.ok(!r.text.includes("email") && !r.text.includes("client_id"), "nothing private is returned");
  });

  it("makes friends through a request that has to be accepted", async () => {
    const { requestStatus, friendshipId } = await befriend("ann", "bo");
    assert.equal(requestStatus, 201);
    const ann = await call(`${C}/friends`, { cookie: P.ann.cookie });
    assert.equal(ann.json.friends.length, 1); assert.equal(ann.json.friends[0].id, friendshipId);
    assert.equal((await call(`${C}/friends`, { cookie: P.ann.cookie, method: "POST", body: { handle: P.bo.handle } })).status, 409);
    assert.equal((await call(`${C}/friends`, { cookie: P.ann.cookie, method: "POST", body: { handle: P.ann.handle } })).status, 400);
    assert.equal((await call(`${C}/friends`, { cookie: P.ann.cookie, method: "POST", body: { handle: "nobody_here" } })).status, 404);
    // cy asks ann, ann asks back: that is acceptance
    await call(`${C}/friends`, { cookie: P.cy.cookie, method: "POST", body: { handle: P.ann.handle } });
    const back = await call(`${C}/friends`, { cookie: P.ann.cookie, method: "POST", body: { handle: P.cy.handle } });
    assert.equal(back.json.status, "accepted");
  });

  let friendship = "";
  it("chats between friends, privately, with unread counts", async () => {
    friendship = (await call(`${C}/friends`, { cookie: P.ann.cookie })).json.friends.find((f: { handle: string }) => f.handle === P.bo.handle).id;
    const t = `${C}/threads/f/${friendship}/messages`;
    assert.equal((await call(t, { cookie: P.cy.cookie })).status, 404, "a non-participant cannot read");
    assert.equal((await call(t, { cookie: P.cy.cookie, method: "POST", body: { body: "hi" } })).status, 404);
    assert.equal((await call(t, { cookie: P.ann.cookie, method: "POST", body: { body: "   " } })).status, 400);
    assert.equal((await call(t, { cookie: P.ann.cookie, method: "POST", body: { body: "x".repeat(1001) } })).status, 400);
    const sent = await call(t, { cookie: P.ann.cookie, method: "POST", body: { body: "<b>Hello</b> Bo" } });
    assert.equal(sent.status, 201);
    const before = (await call(`${C}/friends`, { cookie: P.bo.cookie })).json.friends[0].unread;
    assert.equal(before, 1);
    assert.equal((await call(`${C}/summary`, { cookie: P.bo.cookie })).json.unread, 1);
    const got = await call(t, { cookie: P.bo.cookie });
    assert.equal(got.json.messages.length, 1); assert.equal(got.json.messages[0].body, "<b>Hello</b> Bo", "stored as plain text");
    assert.equal(got.json.messages[0].mine, false); assert.equal(got.json.with.handle, P.ann.handle);
    assert.equal((await call(`${C}/friends`, { cookie: P.bo.cookie })).json.friends[0].unread, 0, "reading marks it read");
    await call(t, { cookie: P.bo.cookie, method: "POST", body: { body: "Hi Ann" } });
    const poll = await call(`${t}?after=${encodeURIComponent(got.json.messages[0].created_at)}`, { cookie: P.ann.cookie });
    assert.deepEqual(poll.json.messages.map((m: { body: string }) => m.body), ["Hi Ann"]);
  });

  it("reports a message to the admin, who can hide it and pause the sender", async () => {
    const t = `${C}/threads/f/${friendship}/messages`;
    const sent = await call(t, { cookie: P.bo.cookie, method: "POST", body: { body: "rude words" } });
    assert.equal((await call(`${C}/messages/${sent.json.id}/report`, { cookie: P.bo.cookie, method: "POST", body: {} })).status, 404, "cannot report your own");
    assert.equal((await call(`${C}/messages/${sent.json.id}/report`, { cookie: P.cy.cookie, method: "POST", body: {} })).status, 404, "or one you cannot see");
    assert.equal((await call(`${C}/messages/${sent.json.id}/report`, { cookie: P.ann.cookie, method: "POST", body: { reason: "mean" } })).status, 200);
    assert.equal((await call("/api/admin/community/reports")).status, 401);
    const rep = (await call("/api/admin/community/reports", { cookie: admin })).json.find((r: { message: { body: string } }) => r.message?.body === "rude words");
    assert.equal(rep.reason, "mean"); assert.equal(rep.sender.handle, P.bo.handle);
    assert.equal((await call(`/api/admin/community/reports/${rep.id}`, { cookie: admin, method: "PATCH", body: { action: "suspend" } })).status, 200);
    const after = await call(t, { cookie: P.ann.cookie });
    assert.ok(!after.json.messages.some((m: { body: string }) => m.body === "rude words"), "hidden");
    assert.equal((await call(t, { cookie: P.bo.cookie, method: "POST", body: { body: "still here?" } })).status, 403, "suspended sender is paused");
    const members = (await call("/api/admin/community/members", { cookie: admin })).json;
    assert.equal(members.find((m: { handle: string }) => m.handle === P.bo.handle).suspended, true);
    await call(`/api/admin/community/members/${P.bo.id}`, { cookie: admin, method: "PATCH", body: { suspended: false } });
    assert.equal((await call(t, { cookie: P.bo.cookie, method: "POST", body: { body: "sorry, back" } })).status, 201);
  });

  it("blocking ends the friendship and hides both people from each other", async () => {
    assert.equal((await call(`${C}/blocks`, { cookie: P.cy.cookie, method: "POST", body: { handle: P.ann.handle } })).status, 200);
    assert.equal((await call(`${C}/friends`, { cookie: P.ann.cookie })).json.friends.some((f: { handle: string }) => f.handle === P.cy.handle), false);
    const s = await call(`${C}/people?q=${P.cy.handle.slice(0, 8)}`, { cookie: P.ann.cookie });
    assert.ok(!s.json.some((p: { handle: string }) => p.handle === P.cy.handle));
    assert.equal((await call(`${C}/friends`, { cookie: P.ann.cookie, method: "POST", body: { handle: P.cy.handle } })).status, 404);
  });

  it("reads for a friend: invitation, acceptance, the seeker watches, notes appear when finished", async () => {
    const mk = (body: object) => call(`${C}/pairs`, { cookie: P.ann.cookie, method: "POST", body });
    assert.equal((await mk({ mode: "for_friend", handle: P.cy.handle, question: "q", spread: "single" })).status, 403, "not friends (blocked)");
    assert.equal((await mk({ mode: "nope", handle: P.bo.handle, question: "q", spread: "single" })).status, 400);
    assert.equal((await mk({ mode: "for_friend", handle: P.bo.handle, question: "", spread: "single" })).status, 400);
    const made = await mk({ mode: "for_friend", handle: P.bo.handle, question: "What should Bo know?", spread: "past-present-future" });
    assert.equal(made.status, 201);
    const pid = made.json.id;
    const start = (cookie: string) => call("/api/client/studio", { cookie, method: "POST", body: { pair_id: pid } });
    assert.equal((await start(P.ann.cookie)).status, 409, "not accepted yet");
    assert.equal((await call(`${C}/summary`, { cookie: P.bo.cookie })).json.invites, 1);
    assert.equal((await call(`${C}/pairs/${pid}`, { cookie: P.cy.cookie })).status, 404);
    assert.equal((await call(`${C}/pairs/${pid}`, { cookie: P.ann.cookie, method: "PATCH", body: { action: "accept" } })).status, 409, "only the invited friend accepts");
    assert.equal((await call(`${C}/pairs/${pid}`, { cookie: P.bo.cookie, method: "PATCH", body: { action: "accept" } })).status, 200);
    assert.equal((await start(P.bo.cookie)).status, 403, "the seeker does not read");
    const ses = await start(P.ann.cookie);
    assert.equal(ses.status, 201); assert.equal(ses.json.seeker_name, "BO"); assert.equal(ses.json.question, "What should Bo know?"); assert.equal(ses.json.cards.length, 3);
    assert.equal((await start(P.ann.cookie)).status, 409, "one reading per person");

    assert.equal((await call(`${C}/pairs/${pid}`, { cookie: P.bo.cookie })).json.theirs, null, "cards are not shown mid-reveal");
    const url = `/api/client/studio/${ses.json.id}`;
    const quiz = buildQuiz(ses.json.id, "past-present-future", ses.json.cards);
    await call(url, { cookie: P.ann.cookie, method: "PATCH", body: { quiz: { answers: quiz.map((q) => q.answer) } } });
    const seen = await call(`${C}/pairs/${pid}`, { cookie: P.bo.cookie });
    assert.equal(seen.json.theirs.cards.length, 3); assert.equal(seen.json.theirs.journal, null);
    await call(url, { cookie: P.ann.cookie, method: "PATCH", body: { journal: { notes: ["a", "b", "c"], summary: "For Bo" } } });
    assert.equal((await call(`${C}/pairs/${pid}`, { cookie: P.bo.cookie })).json.theirs.journal, null, "not until complete");
    await call(url, { cookie: P.ann.cookie, method: "PATCH", body: { complete: true } });
    assert.equal((await call(`${C}/pairs/${pid}`, { cookie: P.bo.cookie })).json.theirs.journal.summary, "For Bo");

    const t = `${C}/threads/p/${pid}/messages`;
    assert.equal((await call(t, { cookie: P.cy.cookie })).status, 404);
    assert.equal((await call(t, { cookie: P.bo.cookie, method: "POST", body: { body: "Thank you!" } })).status, 201);
    assert.equal((await call(t, { cookie: P.ann.cookie })).json.messages[0].body, "Thank you!");
  });

  it("a shared scenario can be a random practice seeker, and both readers get the same person", async () => {
    const bad = await call(`${C}/pairs`, { cookie: P.ann.cookie, method: "POST", body: { mode: "for_friend", handle: P.bo.handle, question: "q", spread: "single", scenario_id: 5 } });
    assert.equal(bad.status, 400);
    assert.equal((await call(`${C}/pairs`, { cookie: P.ann.cookie, method: "POST", body: { mode: "same_scenario", handle: P.bo.handle, spread: "single", scenario_id: 99999 } })).status, 400);
    const made = await call(`${C}/pairs`, { cookie: P.ann.cookie, method: "POST", body: { mode: "same_scenario", handle: P.bo.handle, seeker_name: "ignored", question: "ignored", spread: "single", scenario_id: 3 } });
    assert.equal(made.status, 201, made.text);
    const pid = made.json.id;
    await call(`${C}/pairs/${pid}`, { cookie: P.bo.cookie, method: "PATCH", body: { action: "accept" } });
    const d = await call(`${C}/pairs/${pid}`, { cookie: P.bo.cookie });
    assert.equal(d.json.pair.scenario_id, 3); assert.equal(d.json.pair.seeker_name, "Imani");
    const s = await call("/api/client/studio", { cookie: P.bo.cookie, method: "POST", body: { pair_id: pid } });
    assert.equal(s.status, 201); assert.equal(s.json.scenario_id, 3); assert.equal(s.json.seeker_name, "Imani");
    await call(`${C}/pairs/${pid}`, { cookie: P.ann.cookie, method: "PATCH", body: { action: "cancel" } });
  });

  it("reads the same scenario separately; nothing is shown until both finish", async () => {
    const made = await call(`${C}/pairs`, { cookie: P.ann.cookie, method: "POST", body: { mode: "same_scenario", handle: P.bo.handle, seeker_name: "Dana", question: "Should Dana move cities?", spread: "single" } });
    const pid = made.json.id;
    await call(`${C}/pairs/${pid}`, { cookie: P.bo.cookie, method: "PATCH", body: { action: "accept" } });
    const finish = async (who: string) => {
      const s = await call("/api/client/studio", { cookie: P[who].cookie, method: "POST", body: { pair_id: pid, question: "ignored", spread: "celtic-cross" } });
      assert.equal(s.status, 201); assert.equal(s.json.spread, "single", "the scenario is fixed"); assert.equal(s.json.question, "Should Dana move cities?");
      const quiz = buildQuiz(s.json.id, "single", s.json.cards);
      const url = `/api/client/studio/${s.json.id}`;
      await call(url, { cookie: P[who].cookie, method: "PATCH", body: { quiz: { answers: quiz.map((q) => q.answer) }, journal: { notes: ["n"], summary: who + " says go" } } });
      return url;
    };
    const aUrl = await finish("ann"), bUrl = await finish("bo");
    await call(aUrl, { cookie: P.ann.cookie, method: "PATCH", body: { complete: true } });
    assert.equal((await call(`${C}/pairs/${pid}`, { cookie: P.bo.cookie })).json.theirs, null, "ann finished, bo has not: no peeking");
    assert.equal((await call(`${C}/pairs/${pid}`, { cookie: P.ann.cookie })).json.theirs, null);
    await call(bUrl, { cookie: P.bo.cookie, method: "PATCH", body: { complete: true } });
    assert.equal((await call(`${C}/pairs/${pid}`, { cookie: P.bo.cookie })).json.theirs.journal.summary, "ann says go");
    assert.equal((await call(`${C}/pairs/${pid}`, { cookie: P.ann.cookie })).json.theirs.journal.summary, "bo says go");
    const list = await call(`${C}/pairs`, { cookie: P.ann.cookie });
    assert.ok(list.json.some((p: { id: string; mine: string; theirs: string }) => p.id === pid && p.mine === "completed" && p.theirs === "completed"));
  });

  it("removes everything about a person when they delete their account", async () => {
    const pw = "correct horse battery";
    await db.from("auth_users").update({ password_hash: await bcrypt.hash(pw, 4) }).eq("client_id", P.bo.id);
    onCleanup(async () => { await db.from("friendships").delete().eq("requester_id", P.bo.id); });
    const del = await call("/api/client/account", { cookie: P.bo.cookie, method: "DELETE", body: { password: pw } });
    assert.equal(del.status, 200);
    for (const [table, col] of [["member_profiles", "client_id"], ["chat_messages", "sender_id"], ["studio_sessions", "client_id"]] as const) {
      const { count } = await db.from(table).select("*", { count: "exact", head: true }).eq(col, P.bo.id);
      assert.equal(count, 0, table);
    }
    const { count: fr } = await db.from("friendships").select("id", { count: "exact", head: true }).or(`requester_id.eq.${P.bo.id},addressee_id.eq.${P.bo.id}`);
    assert.equal(fr, 0);
    assert.equal((await call(`${C}/friends`, { cookie: P.ann.cookie })).json.friends.length, 0);
  });
});
