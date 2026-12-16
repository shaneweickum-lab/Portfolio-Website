// Seeds the Prompting by Playing course and its lessons into Supabase.
// Run:  set -a; . ./.env.local; set +a; node --import tsx scripts/seed-play-course.mjs
// Idempotent: the course is matched by slug and lessons by (course, slug); existing rows
// are updated in place so content revisions can be re-seeded.
import { PLAY_COURSE as COURSE, PLAY_LESSONS as LESSONS } from "../src/data/course-seeds-play.ts";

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

async function upsert(table, onConflict, rows) {
  const res = await fetch(`${url}/rest/v1/${table}?on_conflict=${onConflict}`, {
    method: "POST",
    headers: { ...headers, Prefer: "resolution=merge-duplicates,return=representation" },
    body: JSON.stringify(rows),
  });
  if (!res.ok) throw new Error(`${table}: upsert failed (${res.status}) ${await res.text()}`);
  return res.json();
}

const [course] = await upsert("courses", "slug", [{ ...COURSE, published: true }]);
console.log(`course: ${course.slug} (${course.id})`);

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
console.log(`lessons: ${lessons.length} upserted`);
