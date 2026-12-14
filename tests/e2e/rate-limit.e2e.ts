import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { createClient } from "@supabase/supabase-js";
import { call, db, onCleanup, registerCleanup } from "./helpers";

registerCleanup();
onCleanup(async () => { await db.from("rate_limits").delete().or("key.like.e2e-rl-%,key.like.login:%"); });

describe("Shared rate limiter", () => {
  const hit = (key: string, limit: number, ms: number) => db.rpc("rate_limit_hit", { p_key: key, p_limit: limit, p_window_ms: ms }).then((x) => x.data[0].allowed as boolean);

  it("allows up to the limit, then denies, then reopens after the window", async () => {
    const k = "e2e-rl-a-" + Date.now();
    assert.deepEqual([await hit(k, 2, 1500), await hit(k, 2, 1500), await hit(k, 2, 1500)], [true, true, false]);
    await new Promise((r) => setTimeout(r, 1700));
    assert.equal(await hit(k, 2, 1500), true);
  });

  it("counts atomically under concurrency", async () => {
    const k = "e2e-rl-b-" + Date.now();
    const res = await Promise.all(Array.from({ length: 20 }, () => hit(k, 5, 60_000)));
    assert.equal(res.filter(Boolean).length, 5);
  });

  it("limits real requests per caller, with Retry-After, storing only a hash", async () => {
    const ip = "203.0.113." + (Date.now() % 200);
    const login = () => call("/api/auth/login", { method: "POST", body: { email: "nobody@example.invalid", password: "x" }, headers: { "x-real-ip": ip } });
    const codes: number[] = [];
    for (let i = 0; i < 11; i++) codes.push((await login()).status);
    assert.ok(codes.slice(0, 10).every((c) => c !== 429), codes.join(" "));
    assert.equal(codes[10], 429);
    const again = await login(); assert.ok(Number(again.headers.get("retry-after")) > 0);
    const { data } = await db.from("rate_limits").select("key").like("key", "login:%");
    assert.ok(data!.length > 0 && data!.every((r) => /^login:[0-9a-f]{32}$/.test(r.key) && !r.key.includes("203.0.113")));
    const other = await call("/api/auth/login", { method: "POST", body: { email: "n@example.invalid", password: "x" }, headers: { "x-real-ip": "198.51.100.77" } });
    assert.notEqual(other.status, 429, "a different caller is unaffected");
  });

  it("is not callable or readable with the public key", async () => {
    const anon = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { auth: { persistSession: false } });
    assert.ok((await anon.rpc("rate_limit_hit", { p_key: "x", p_limit: 1, p_window_ms: 1000 })).error);
    const r = await anon.from("rate_limits").select("key").limit(1);
    assert.ok(r.error || (r.data ?? []).length === 0);
  });
});
