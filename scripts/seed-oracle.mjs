// Seeds the Major Arcana and Elder Futhark runes into Supabase.
// Run:  set -a; . ./.env.local; set +a; node scripts/seed-oracle.mjs
// Idempotent: a table that already has rows is left untouched.
import { MAJOR_ARCANA, RUNES } from "../src/data/oracle.ts";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}

const headers = {
  apikey: key,
  Authorization: `Bearer ${key}`,
  "Content-Type": "application/json",
};

async function countRows(table) {
  const res = await fetch(`${url}/rest/v1/${table}?select=id&limit=1`, {
    headers: { ...headers, Prefer: "count=exact" },
  });
  if (!res.ok) throw new Error(`${table}: count failed (${res.status}) ${await res.text()}`);
  return Number((res.headers.get("content-range") ?? "*/0").split("/")[1]);
}

async function seed(table, rows) {
  const existing = await countRows(table);
  if (existing > 0) {
    console.log(`${table}: already has ${existing} rows, skipping`);
    return;
  }
  const res = await fetch(`${url}/rest/v1/${table}`, {
    method: "POST",
    headers: { ...headers, Prefer: "return=minimal" },
    body: JSON.stringify(rows),
  });
  if (!res.ok) throw new Error(`${table}: insert failed (${res.status}) ${await res.text()}`);
  console.log(`${table}: inserted ${rows.length} rows`);
}

await seed(
  "tarot_cards",
  MAJOR_ARCANA.map((c) => ({
    arcana: "major",
    suit: null,
    number: c.number,
    name: c.name,
    keywords: c.keywords,
    meaning_upright: c.meaning,
  }))
);

await seed(
  "runes",
  RUNES.map((r) => ({
    name: r.name,
    letter: r.glyph,
    transliteration: r.sound,
    sound: r.sound,
    meaning: r.meaning,
    description: r.reflection,
    keywords: r.keywords,
  }))
);
