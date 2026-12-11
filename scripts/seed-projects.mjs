// Seeds the Workshop projects into Supabase from src/data/projects.ts.
// Run:  set -a; . ./.env.local; set +a; node scripts/seed-projects.mjs [--update]
// Idempotent by slug: existing rows are left untouched unless --update is passed.
import { PROJECTS } from "../src/data/projects.ts";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}
const update = process.argv.includes("--update");
const headers = { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" };

const res = await fetch(`${url}/rest/v1/projects?select=slug&limit=10000`, { headers });
if (!res.ok) throw new Error(`read failed (${res.status}) ${await res.text()}`);
const have = new Set((await res.json()).map((r) => r.slug));

const rows = PROJECTS.map((p) => ({
  slug: p.slug,
  title: p.title,
  summary: p.summary,
  description: p.description,
  status: p.status,
  tech: p.tech,
  url: p.url,
  repo_url: p.repo_url,
  featured: p.featured,
  sort_order: p.sort_order,
  published: p.published,
}));

const toInsert = rows.filter((r) => !have.has(r.slug));
if (toInsert.length) {
  const r = await fetch(`${url}/rest/v1/projects`, {
    method: "POST",
    headers: { ...headers, Prefer: "return=minimal" },
    body: JSON.stringify(toInsert),
  });
  if (!r.ok) throw new Error(`insert failed (${r.status}) ${await r.text()}`);
}
console.log(`projects: inserted ${toInsert.length}, ${rows.length - toInsert.length} already present`);

if (update) {
  let n = 0;
  for (const row of rows.filter((r) => have.has(r.slug))) {
    const { slug, ...fields } = row;
    const r = await fetch(`${url}/rest/v1/projects?slug=eq.${encodeURIComponent(slug)}`, {
      method: "PATCH",
      headers: { ...headers, Prefer: "return=minimal" },
      body: JSON.stringify({ ...fields, updated_at: new Date().toISOString() }),
    });
    if (!r.ok) throw new Error(`update ${slug} failed (${r.status}) ${await r.text()}`);
    n++;
  }
  console.log(`projects: updated ${n}`);
}
