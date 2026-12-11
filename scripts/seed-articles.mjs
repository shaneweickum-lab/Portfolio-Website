// Seeds the Workshop "Field Notes" articles into Supabase from src/data/articles.ts.
// Run:  set -a; . ./.env.local; set +a; node scripts/seed-articles.mjs [--update]
// Idempotent by slug: existing rows are left untouched unless --update is passed.
import { ARTICLES } from "../src/data/articles.ts";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}
const update = process.argv.includes("--update");
const headers = { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" };

const res = await fetch(`${url}/rest/v1/articles?select=slug&limit=10000`, { headers });
if (!res.ok) throw new Error(`read failed (${res.status}) ${await res.text()}`);
const have = new Set((await res.json()).map((r) => r.slug));

const rows = ARTICLES.map((a) => ({
  slug: a.slug,
  title: a.title,
  excerpt: a.excerpt,
  content: a.content,
  category: a.category,
  tags: a.tags,
  featured: a.featured,
  published_at: a.published_at,
}));

const toInsert = rows.filter((r) => !have.has(r.slug));
if (toInsert.length) {
  const r = await fetch(`${url}/rest/v1/articles`, {
    method: "POST",
    headers: { ...headers, Prefer: "return=minimal" },
    body: JSON.stringify(toInsert),
  });
  if (!r.ok) throw new Error(`insert failed (${r.status}) ${await r.text()}`);
}
console.log(`articles: inserted ${toInsert.length}, ${rows.length - toInsert.length} already present`);

if (update) {
  let n = 0;
  for (const row of rows.filter((r) => have.has(r.slug))) {
    const { slug, ...fields } = row;
    const r = await fetch(`${url}/rest/v1/articles?slug=eq.${encodeURIComponent(slug)}`, {
      method: "PATCH",
      headers: { ...headers, Prefer: "return=minimal" },
      body: JSON.stringify({ ...fields, updated_at: new Date().toISOString() }),
    });
    if (!r.ok) throw new Error(`update ${slug} failed (${r.status}) ${await r.text()}`);
    n++;
  }
  console.log(`articles: updated ${n}`);
}
