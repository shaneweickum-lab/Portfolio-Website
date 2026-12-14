import { before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { call, clientCookie, makeClient, registerCleanup, type TestClient } from "./helpers";
import { buildQuiz } from "../../src/lib/studio";

registerCleanup();

describe("Divination Studio", () => {
  let a: TestClient, b: TestClient, ca = "", cb = "";
  before(async () => { a = await makeClient("studio-a"); b = await makeClient("studio-b"); ca = clientCookie(a); cb = clientCookie(b); });
  let id = "";
  let cards: { key: string; reversed: boolean }[] = [];

  it("needs a signed-in client", async () => {
    assert.equal((await call("/api/client/studio")).status, 401);
    assert.equal((await call("/api/client/studio", { method: "POST", body: {} })).status, 401);
  });
  it("draws the cards on the server and stores them", async () => {
    assert.equal((await call("/api/client/studio", { cookie: ca, method: "POST", body: { seeker_name: "", question: "q", spread: "single" } })).status, 400);
    assert.equal((await call("/api/client/studio", { cookie: ca, method: "POST", body: { seeker_name: "M", question: "q", spread: "nope" } })).status, 400);
    const r = await call("/api/client/studio", { cookie: ca, method: "POST", body: { seeker_name: "Maya", question: "What now?", spread: "celtic-cross", reversals: false } });
    assert.equal(r.status, 201);
    id = r.json.id; cards = r.json.cards;
    assert.equal(cards.length, 10); assert.equal(new Set(cards.map((c) => c.key)).size, 10); assert.ok(cards.every((c) => !c.reversed));
    const rev = await call("/api/client/studio", { cookie: ca, method: "POST", body: { seeker_name: "R", question: "q", spread: "five-card-cross", reversals: true } });
    assert.equal(rev.json.cards.length, 5);
  });
  it("keeps readings private to their owner", async () => {
    assert.equal((await call(`/api/client/studio/${id}`, { cookie: cb })).status, 404);
    assert.equal((await call(`/api/client/studio/${id}`, { cookie: cb, method: "PATCH", body: { journal: { notes: [], summary: "" } } })).status, 404);
    assert.equal((await call(`/api/client/studio/${id}`, { cookie: cb, method: "DELETE" })).status, 404);
    assert.equal((await call("/api/client/studio", { cookie: cb })).json.length, 0);
    assert.equal((await call(`/api/client/studio/${id}`, { cookie: ca })).status, 200);
  });
  it("grades the quiz on the server and refuses to complete without quiz and journal", async () => {
    const url = `/api/client/studio/${id}`;
    assert.equal((await call(url, { cookie: ca, method: "PATCH", body: { complete: true } })).status, 409);
    assert.equal((await call(url, { cookie: ca, method: "PATCH", body: { quiz: { answers: [1, 2] } } })).status, 400);
    assert.equal((await call(url, { cookie: ca, method: "PATCH", body: { quiz: { answers: Array(10).fill(7) } } })).status, 400);
    const questions = buildQuiz(id, "celtic-cross", cards);
    const q = await call(url, { cookie: ca, method: "PATCH", body: { quiz: { answers: questions.map((x) => x.answer), score: 0 } } });
    assert.equal(q.status, 200); assert.deepEqual([q.json.quiz.score, q.json.quiz.total], [10, 10]);
    assert.equal((await call(url, { cookie: ca, method: "PATCH", body: { complete: true } })).status, 409, "journal still missing");
    assert.equal((await call(url, { cookie: ca, method: "PATCH", body: { journal: { notes: ["x"], summary: "" } } })).status, 400);
    const j = await call(url, { cookie: ca, method: "PATCH", body: { journal: { notes: Array(10).fill("A note"), summary: "Together" }, complete: true } });
    assert.equal(j.status, 200); assert.ok(j.json.completed_at); assert.equal(j.json.journal.summary, "Together");
  });
  it("lists, exports and deletes", async () => {
    const list = await call("/api/client/studio", { cookie: ca });
    assert.equal(list.json.length, 2); assert.ok(!("cards" in list.json[0]));
    const exp = await call("/api/client/account/export", { cookie: ca });
    assert.equal(JSON.parse(exp.text).divination_studio_readings.length, 2);
    assert.equal((await call(`/api/client/studio/${id}`, { cookie: ca, method: "DELETE" })).status, 200);
    assert.equal((await call(`/api/client/studio/${id}`, { cookie: ca })).status, 404);
  });
});

describe("Practice seekers", () => {
  it("fills the seeker from our list, not from what the browser sends", async () => {
    const cookie = clientCookie(await makeClient("scn"));
    const r = await call("/api/client/studio", { cookie, method: "POST", body: { seeker_name: "Hacker", question: "Injected", spread: "single", scenario_id: 2 } });
    assert.equal(r.status, 201, r.text);
    assert.equal(r.json.seeker_name, "Theo"); assert.equal(r.json.scenario_id, 2);
    assert.match(r.json.question, /universe/);
    for (const bad of [0, 99999, "2", 1.5, -1]) {
      assert.equal((await call("/api/client/studio", { cookie, method: "POST", body: { seeker_name: "A", question: "q", spread: "single", scenario_id: bad } })).status, 400, String(bad));
    }
    const plain = await call("/api/client/studio", { cookie, method: "POST", body: { seeker_name: "Own", question: "mine", spread: "single" } });
    assert.equal(plain.json.scenario_id, null);
  });
});
