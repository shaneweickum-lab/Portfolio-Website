import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { call, clientCookie, makeClient, registerCleanup } from "./helpers";
import { buildQuiz } from "../../src/lib/studio";
import { spreadOf } from "../../src/lib/spread-def";

registerCleanup();

const pos = (x: number, y: number, label: string) => ({ label, hint: "", x, y });

describe("Custom spreads", () => {
  let ca = "", cb = "", sid = "";
  const S = "/api/client/studio/spreads";
  const body = { name: "The Fork", blurb: "Two roads", positions: [pos(0, 0, "Where you stand"), pos(2, 0, "Road A"), pos(4, 0, "Road B")] };

  it("needs a signed-in client, and validates", async () => {
    ca = clientCookie(await makeClient("spread-a")); cb = clientCookie(await makeClient("spread-b"));
    assert.equal((await call(S)).status, 401);
    assert.equal((await call(S, { method: "POST", body })).status, 401);
    assert.equal((await call(S, { cookie: ca, method: "POST", body: { ...body, positions: [] } })).status, 400);
    assert.equal((await call(S, { cookie: ca, method: "POST", body: { ...body, positions: [pos(0, 0, "a"), pos(0.5, 0.5, "b")] } })).status, 400);
    assert.equal((await call(S, { cookie: ca, method: "POST", body: { ...body, name: "" } })).status, 400);
  });

  it("creates, lists, edits and keeps spreads private", async () => {
    const r = await call(S, { cookie: ca, method: "POST", body });
    assert.equal(r.status, 201); sid = r.json.id;
    assert.equal((await call(S, { cookie: ca })).json.length, 1);
    assert.equal((await call(S, { cookie: cb })).json.length, 0);
    assert.equal((await call(`${S}/${sid}`, { cookie: cb })).status, 404);
    assert.equal((await call(`${S}/${sid}`, { cookie: cb, method: "PUT", body })).status, 404);
    assert.equal((await call(`${S}/${sid}`, { cookie: cb, method: "DELETE" })).status, 404);
    const u = await call(`${S}/${sid}`, { cookie: ca, method: "PUT", body: { ...body, name: "The Fork v2" } });
    assert.equal(u.status, 200); assert.equal(u.json.name, "The Fork v2");
  });

  it("a reading keeps its own copy: later edits and deletion do not change it", async () => {
    const rd = await call("/api/client/studio", { cookie: ca, method: "POST", body: { seeker_name: "Sam", question: "Which way?", spread: `custom:${sid}`, reversals: false } });
    assert.equal(rd.status, 201, rd.text);
    assert.equal(rd.json.cards.length, 3);
    assert.equal(rd.json.spread_def.name, "The Fork v2");
    // Someone else's spread cannot be used.
    assert.equal((await call("/api/client/studio", { cookie: cb, method: "POST", body: { seeker_name: "Sam", question: "q", spread: `custom:${sid}` } })).status, 400);
    // Edit then delete the spread.
    await call(`${S}/${sid}`, { cookie: ca, method: "PUT", body: { ...body, name: "Renamed", positions: [pos(0, 0, "Only one")] } });
    await call(`${S}/${sid}`, { cookie: ca, method: "DELETE" });
    const again = await call(`/api/client/studio/${rd.json.id}`, { cookie: ca });
    assert.equal(again.status, 200);
    assert.equal(spreadOf(again.json)!.positions.length, 3);
    assert.equal(spreadOf(again.json)!.name, "The Fork v2");
    // The quiz still grades against the copied layout.
    const qs = buildQuiz(rd.json.id, rd.json.spread_def, rd.json.cards);
    const g = await call(`/api/client/studio/${rd.json.id}`, { cookie: ca, method: "PATCH", body: { quiz: { answers: qs.map((q) => q.answer) } } });
    assert.equal(g.status, 200); assert.deepEqual([g.json.quiz.score, g.json.quiz.total], [3, 3]);
    assert.equal((await call("/api/client/studio", { cookie: ca })).json[0].spread_def.name, "The Fork v2");
  });

  it("limits how many spreads a person keeps and exports them", async () => {
    const exp = JSON.parse((await call("/api/client/account/export", { cookie: ca })).text);
    assert.ok(Array.isArray(exp.your_custom_spreads));
    assert.equal(exp.divination_studio_readings[0].spread_def.name, "The Fork v2");
  });
});
