// Seeds the Grimoire articles into Supabase from src/data/grimoire-entries.ts.
// Run:  set -a; . ./.env.local; set +a; node scripts/seed-entries.mjs
// Idempotent by slug: existing entries are left untouched (edit them in the database
// or delete the row first to re-seed an updated article). Pass --update to overwrite
// existing rows with the file's current text.
import { GRIMOIRE_ENTRIES } from "../src/data/grimoire-entries.ts";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}
const update = process.argv.includes("--update");

const headers = { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" };

const res = await fetch(`${url}/rest/v1/grimoire_entries?select=slug&limit=10000`, { headers });
if (!res.ok) throw new Error(`read failed (${res.status}) ${await res.text()}`);
const have = new Set((await res.json()).map((r) => r.slug));

const rows = GRIMOIRE_ENTRIES.map((e) => ({
  slug: e.slug,
  title: e.title,
  content: e.content,
  excerpt: e.excerpt,
  category: e.category,
  tags: e.tags,
  featured: e.featured,
  published_at: e.published_at,
}));

const toInsert = rows.filter((r) => !have.has(r.slug));
if (toInsert.length) {
  const r = await fetch(`${url}/rest/v1/grimoire_entries`, {
    method: "POST",
    headers: { ...headers, Prefer: "return=minimal" },
    body: JSON.stringify(toInsert),
  });
  if (!r.ok) throw new Error(`insert failed (${r.status}) ${await r.text()}`);
}
console.log(`grimoire_entries: inserted ${toInsert.length}, ${rows.length - toInsert.length} already present`);

if (update) {
  let n = 0;
  for (const row of rows.filter((r) => have.has(r.slug))) {
    const { slug, ...fields } = row;
    const r = await fetch(`${url}/rest/v1/grimoire_entries?slug=eq.${encodeURIComponent(slug)}`, {
      method: "PATCH",
      headers: { ...headers, Prefer: "return=minimal" },
      body: JSON.stringify({ ...fields, updated_at: new Date().toISOString() }),
    });
    if (!r.ok) throw new Error(`update ${slug} failed (${r.status}) ${await r.text()}`);
    n++;
  }
  console.log(`grimoire_entries: updated ${n}`);
}
