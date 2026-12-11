// Seeds the oracle reference tables into Supabase: Major + Minor Arcana (78 cards),
// Elder Futhark runes (24) and the 64 I Ching hexagrams.
// Run:  set -a; . ./.env.local; set +a; node scripts/seed-oracle.mjs
// Idempotent per row: rows are matched on a natural key and only missing ones are inserted.
import { MAJOR_ARCANA, RUNES } from "../src/data/oracle.ts";
import { MINOR_ARCANA } from "../src/data/minor-arcana.ts";
import { ICHING, hexagramLines } from "../src/data/iching.ts";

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

async function existingKeys(table, columns, keyOf) {
  const res = await fetch(`${url}/rest/v1/${table}?select=${columns}&limit=10000`, { headers });
  if (!res.ok) throw new Error(`${table}: read failed (${res.status}) ${await res.text()}`);
  return new Set((await res.json()).map(keyOf));
}

async function seed(table, columns, keyOf, rows) {
  const have = await existingKeys(table, columns, keyOf);
  const missing = rows.filter((r) => !have.has(keyOf(r)));
  if (missing.length === 0) {
    console.log(`${table}: all ${rows.length} rows already present`);
    return;
  }
  const res = await fetch(`${url}/rest/v1/${table}`, {
    method: "POST",
    headers: { ...headers, Prefer: "return=minimal" },
    body: JSON.stringify(missing),
  });
  if (!res.ok) throw new Error(`${table}: insert failed (${res.status}) ${await res.text()}`);
  console.log(`${table}: inserted ${missing.length} rows (${rows.length - missing.length} already present)`);
}

const tarotKey = (r) => `${r.arcana}|${r.suit ?? ""}|${r.number}`;

await seed(
  "tarot_cards",
  "arcana,suit,number",
  tarotKey,
  [
    ...MAJOR_ARCANA.map((c) => ({
      arcana: "major",
      suit: null,
      number: c.number,
      name: c.name,
      keywords: c.keywords,
      meaning_upright: c.meaning,
    })),
    ...MINOR_ARCANA.map((c) => ({
      arcana: "minor",
      suit: c.suit,
      number: c.number,
      name: c.name,
      keywords: c.keywords,
      meaning_upright: c.upright,
      meaning_reversed: c.reversed,
      description: c.description,
    })),
  ]
);

await seed(
  "runes",
  "name",
  (r) => r.name,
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

await seed(
  "iching_hexagrams",
  "number",
  (r) => r.number,
  ICHING.map((h) => ({
    number: h.number,
    name: `${h.english} · ${h.chinese} ${h.pinyin}`,
    trigram_above: h.upper,
    trigram_below: h.lower,
    meaning: h.meaning,
    description: `${h.advice}\n\nStructure: ${h.upper} above ${h.lower}. Lines from bottom to top: ${hexagramLines(h).join(" ")} (1 = solid, 0 = broken).`,
    keywords: h.keywords,
    judgement: h.judgement,
    image_text: h.image,
  }))
);
