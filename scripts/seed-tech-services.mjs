// Seeds the Workshop (tech) tutoring services into Supabase from src/data/tech-services.ts.
// Run:  set -a; . ./.env.local; set +a; node scripts/seed-tech-services.mjs
// Idempotent by name+category: existing rows are never touched (so prices/active you set in the admin stay).
// New rows are created INACTIVE with placeholder prices - confirm them in Admin > Services, then switch on.
import { TECH_SERVICES } from "../src/data/tech-services.ts";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}
const headers = { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" };

const res = await fetch(`${url}/rest/v1/services?select=name&category=eq.tech&limit=1000`, { headers });
if (!res.ok) throw new Error(`read failed (${res.status}) ${await res.text()}`);
const have = new Set((await res.json()).map((r) => r.name));

const rows = TECH_SERVICES.filter((s) => !have.has(s.name)).map((s) => ({
  name: s.name,
  description: s.description,
  duration_minutes: s.duration_minutes,
  price_usd: s.price_usd,
  category: "tech",
  active: false,
}));

if (rows.length) {
  const r = await fetch(`${url}/rest/v1/services`, {
    method: "POST",
    headers: { ...headers, Prefer: "return=minimal" },
    body: JSON.stringify(rows),
  });
  if (!r.ok) throw new Error(`insert failed (${r.status}) ${await r.text()}`);
}
console.log(`services (tech): inserted ${rows.length}, ${TECH_SERVICES.length - rows.length} already present (all new rows are inactive)`);
