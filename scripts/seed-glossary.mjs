// Seeds the Workshop's AI glossary into Supabase from src/data/glossary.ts.
// Run:  set -a; . ./.env.local; set +a; node scripts/seed-glossary.mjs
// Idempotent by slug: existing terms are left untouched. Pass --update to overwrite
// existing rows with the file's current text.
import { GLOSSARY, GLOSSARY_CATEGORIES } from "../src/data/glossary.ts";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}
const update = process.argv.includes("--update");

// Validate before touching the database.
const slugs = new Set(GLOSSARY.map((g) => g.slug));
const cats = new Set(GLOSSARY_CATEGORIES.map((c) => c.key));
if (slugs.size !== GLOSSARY.length) throw new Error("Duplicate glossary slugs");
for (const g of GLOSSARY) {
  if (!cats.has(g.category)) throw new Error(`${g.slug}: unknown category ${g.category}`);
  for (const r of g.related) {
    if (!slugs.has(r)) throw new Error(`${g.slug}: related slug "${r}" does not exist`);
    if (r === g.slug) throw new Error(`${g.slug}: relates to itself`);
  }
}

const headers = { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" };

const res = await fetch(`${url}/rest/v1/glossary_terms?select=slug&limit=10000`, { headers });
if (!res.ok) throw new Error(`read failed (${res.status}) ${await res.text()}`);
const have = new Set((await res.json()).map((r) => r.slug));

const rows = GLOSSARY.map((g) => ({
  slug: g.slug,
  term: g.term,
  category: g.category,
  short_definition: g.short_definition,
  explanation: g.explanation,
  example: g.example,
  aliases: g.aliases,
  related: g.related,
  featured: g.featured,
}));

const toInsert = rows.filter((r) => !have.has(r.slug));
if (toInsert.length) {
  const r = await fetch(`${url}/rest/v1/glossary_terms`, {
    method: "POST",
    headers: { ...headers, Prefer: "return=minimal" },
    body: JSON.stringify(toInsert),
  });
  if (!r.ok) throw new Error(`insert failed (${r.status}) ${await r.text()}`);
}
console.log(`glossary_terms: inserted ${toInsert.length}, ${rows.length - toInsert.length} already present`);

if (update) {
  let n = 0;
  for (const row of rows.filter((r) => have.has(r.slug))) {
    const { slug, ...fields } = row;
    const r = await fetch(`${url}/rest/v1/glossary_terms?slug=eq.${encodeURIComponent(slug)}`, {
      method: "PATCH",
      headers: { ...headers, Prefer: "return=minimal" },
      body: JSON.stringify({ ...fields, updated_at: new Date().toISOString() }),
    });
    if (!r.ok) throw new Error(`update ${slug} failed (${r.status}) ${await r.text()}`);
    n++;
  }
  console.log(`glossary_terms: updated ${n}`);
}
