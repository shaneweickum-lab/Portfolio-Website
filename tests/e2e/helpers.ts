import { createClient } from "@supabase/supabase-js";
import jwt from "jsonwebtoken";
import { after } from "node:test";

/**
 * Shared setup for the end-to-end suites. They talk to a RUNNING site (E2E_BASE_URL) and the database it uses.
 * They create throwaway rows and remove them afterwards, but they still write to the database, so they refuse
 * to run against the production project unless you say so explicitly.
 */
const PRODUCTION_REF = "gvtuwpgdbegmrvuwsdvu";

const need = (name: string) => {
  const v = process.env[name];
  if (!v) throw new Error(`${name} is required for the end-to-end tests`);
  return v;
};

export const BASE = process.env.E2E_BASE_URL || "http://localhost:3190";
const SUPABASE_URL = need("NEXT_PUBLIC_SUPABASE_URL");
if (SUPABASE_URL.includes(PRODUCTION_REF) && process.env.E2E_ALLOW_PRODUCTION !== "yes") {
  throw new Error("Refusing to run the end-to-end tests against the production database. Point them at a test project, or set E2E_ALLOW_PRODUCTION=yes if you accept the risk.");
}

export const db = createClient(SUPABASE_URL, need("SUPABASE_SERVICE_ROLE_KEY"), { auth: { persistSession: false } });

const cleanups: Array<() => Promise<unknown>> = [];
export const onCleanup = (fn: () => Promise<unknown>) => cleanups.push(fn);
// Registered once per test file, after all of its tests have run.
export function registerCleanup() {
  after(async () => { for (const fn of cleanups.splice(0).reverse()) await fn().catch((e) => console.error("cleanup failed:", e)); });
}

export interface TestClient { id: string; email: string }
/** A client with a verified sign-in record, removed again at the end of the file. */
export async function makeClient(tag: string): Promise<TestClient> {
  const email = `e2e-${tag}-${Date.now()}-${Math.floor(Math.random() * 1e4)}@example.invalid`;
  const { data: c, error } = await db.from("clients").insert({ name: `E2E ${tag}`, email, timezone: "UTC" }).select("id, email").single();
  if (error || !c) throw new Error("makeClient: " + error?.message);
  const { error: e2 } = await db.from("auth_users").insert({ client_id: c.id, email, password_hash: "x", verified: true });
  if (e2) throw new Error("makeClient auth: " + e2.message);
  onCleanup(async () => { await db.from("clients").delete().eq("id", c.id); });
  return c;
}

export const clientCookie = (c: TestClient) =>
  "client_session=" + jwt.sign({ clientId: c.id, email: c.email }, need("JWT_SECRET"), { expiresIn: 900 });

/** A throwaway admin account and a session cookie for it. */
export async function makeAdminCookie(): Promise<string> {
  const email = `e2e-admin-${Date.now()}@example.invalid`;
  const { data: a, error } = await db.from("admin_users").insert({ email, password_hash: "x" }).select("id, email, password_changed_at").single();
  if (error || !a) throw new Error("makeAdmin: " + error?.message);
  onCleanup(async () => { await db.from("admin_users").delete().eq("id", a.id); });
  const token = jwt.sign({ role: "admin", sub: a.id, email: a.email, pv: new Date(a.password_changed_at).getTime() }, need("ADMIN_JWT_SECRET"), { expiresIn: 900 });
  return "admin_session=" + token;
}

// Each test file gets its own fake caller address, so the site's per-IP rate limits never
// bleed between files or between runs. Pass "x-real-ip" explicitly to test the limiter itself.
const CALLER = `10.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}`;

export async function call(path: string, opts: { cookie?: string; method?: string; body?: unknown; headers?: Record<string, string> } = {}) {
  const res = await fetch(BASE + path, {
    method: opts.method ?? "GET",
    headers: { "x-real-ip": CALLER, ...(opts.cookie ? { cookie: opts.cookie } : {}), ...(opts.body !== undefined ? { "content-type": "application/json" } : {}), ...opts.headers },
    body: opts.body === undefined ? undefined : typeof opts.body === "string" ? opts.body : JSON.stringify(opts.body),
  });
  const text = await res.text();
  let json: any = null; // eslint-disable-line @typescript-eslint/no-explicit-any
  try { json = JSON.parse(text); } catch { /* not JSON */ }
  return { status: res.status, json, text, headers: res.headers };
}

/** Gives a test client Friends access (the cascade on the client row removes it at cleanup). */
export async function grantFriends(c: TestClient) {
  const { error } = await db.from("community_grants").insert({ client_id: c.id, source: "admin" });
  if (error) throw new Error("grantFriends: " + error.message);
}

/** A live, bookable service and up to `n` open times for it that sit well apart (so their buffers never touch). */
export async function findBookable(n: number): Promise<{ serviceId: string; price: number; slots: string[] } | null> {
  const { data: svc } = await db.from("services").select("id, price_usd").eq("active", true).eq("coming_soon", false).gt("price_usd", 1).limit(1).maybeSingle();
  if (!svc) return null;
  const slots: string[] = [];
  const now = new Date();
  for (let m = 0; m < 3 && slots.length < n; m++) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + m, 1));
    const month = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
    const r = await call("/api/appointments/availability", { method: "POST", body: { service_id: svc.id, timezone: "UTC", month } });
    for (const day of Object.keys(r.json?.days ?? {}).filter((k) => r.json.days[k] > 0)) {
      const s = await call("/api/appointments/availability", { method: "POST", body: { service_id: svc.id, timezone: "UTC", date: day } });
      for (const slot of (s.json?.slots ?? []).filter((_: unknown, i: number) => i % 3 === 0)) if (slots.length < n) slots.push(slot.time);
      if (slots.length >= n) break;
    }
  }
  return slots.length >= n ? { serviceId: svc.id, price: Number(svc.price_usd), slots } : null;
}
