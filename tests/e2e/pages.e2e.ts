import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { call, registerCleanup } from "./helpers";

registerCleanup();

describe("Public pages", () => {
  const pages: Array<[string, RegExp]> = [
    ["/privacy", /Privacy Policy/], ["/terms", /Terms of Service/], ["/ethics", /Code of Ethics/],
    ["/divination", /Tarot sessions/], ["/appointments", /Tarot sessions/], ["/grimoire/numerology/codex", /Codex/],
  ];
  for (const [path, text] of pages) it(`${path} renders`, async () => { const r = await call(path); assert.equal(r.status, 200); assert.match(r.text, text); });

  it("lists the legal pages in the sitemap and links them from the signup form", async () => {
    const sm = (await call("/sitemap.xml")).text; assert.match(sm, /\/privacy/); assert.match(sm, /\/terms/);
    assert.match((await call("/client/signup")).text, /Privacy Policy/);
  });
  it("keeps signed-in areas and admin APIs closed to anonymous callers", async () => {
    for (const p of ["/api/client/codex", "/api/admin/codex/shared", "/api/admin/codex/notes"]) assert.equal((await call(p)).status, 401, p);
    assert.equal((await call("/api/stripe/webhook", { method: "POST", body: "{}" })).status, 400);
  });
});
