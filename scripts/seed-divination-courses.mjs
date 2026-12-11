// Seeds the three paid DreamWell deep-dive courses (tarot, runes, I Ching) and their lessons into Supabase.
// Run:  set -a; . ./.env.local; set +a; node scripts/seed-divination-courses.mjs [--publish] [--prune]
// New courses are inserted UNPUBLISHED (the paid-enrolment code must be live before visitors can see them);
// pass --publish to publish them. Re-running without --publish never changes an existing course's published state.
// Idempotent: courses are matched by slug, lessons by (course, slug); existing rows are updated in place, so content
// revisions can be re-seeded. --prune also removes lessons of these courses that are no longer in the seed files
// (this deletes any student progress on those lessons).
import * as tarot from "../src/data/course-seeds-tarot.ts";
import * as runes from "../src/data/course-seeds-runes.ts";
import * as iching from "../src/data/course-seeds-iching.ts";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}
const prune = process.argv.includes("--prune");
const publish = process.argv.includes("--publish");
const headers = { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" };

// Planned filmed edition of each course, shown as "coming later" on the School page.
const VIDEO_EDITION_PRICE_USD = 69.99;

async function upsert(table, onConflict, rows) {
  const res = await fetch(`${url}/rest/v1/${table}?on_conflict=${onConflict}`, {
    method: "POST",
    headers: { ...headers, Prefer: "resolution=merge-duplicates,return=representation" },
    body: JSON.stringify(rows),
  });
  if (!res.ok) throw new Error(`${table}: upsert failed (${res.status}) ${await res.text()}`);
  return res.json();
}

for (const { COURSE, LESSONS } of [tarot, runes, iching]) {
  if (COURSE.price_usd !== 39.99) throw new Error(`${COURSE.slug}: unexpected price ${COURSE.price_usd}`);
  const existing = await (await fetch(`${url}/rest/v1/courses?slug=eq.${COURSE.slug}&select=id`, { headers })).json();
  const row = { ...COURSE, wing: "spiritual", video_edition_price_usd: VIDEO_EDITION_PRICE_USD };
  if (publish) row.published = true;
  else if (!existing.length) row.published = false;
  const [course] = await upsert("courses", "slug", [row]);
  const lessons = await upsert(
    "lessons",
    "course_id,slug",
    LESSONS.map((l, i) => ({
      course_id: course.id,
      title: l.title,
      slug: l.slug,
      description: l.description,
      content: l.content,
      duration_minutes: l.duration_minutes,
      order_index: i + 1,
      published: true,
    }))
  );
  console.log(`${course.slug}: ${lessons.length} lessons upserted ($${course.price_usd}), published=${course.published}`);

  if (prune) {
    const keep = new Set(LESSONS.map((l) => l.slug));
    const stale = lessons.length ? await (await fetch(`${url}/rest/v1/lessons?course_id=eq.${course.id}&select=id,slug`, { headers })).json() : [];
    const ids = stale.filter((l) => !keep.has(l.slug)).map((l) => l.id);
    if (ids.length) {
      const r = await fetch(`${url}/rest/v1/lessons?id=in.(${ids.join(",")})`, { method: "DELETE", headers });
      if (!r.ok) throw new Error(`prune failed (${r.status}) ${await r.text()}`);
      console.log(`  pruned ${ids.length} stale lessons`);
    }
  }
}
