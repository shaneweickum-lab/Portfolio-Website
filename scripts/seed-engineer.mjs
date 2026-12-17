// Seeds the engineer course (Proving Ground curriculum, courses 9 and 10).
// UNPUBLISHED unless PUBLISH=1:  set -a; . ./.env.local; set +a; node scripts/seed-engineer.mjs
// Idempotent by slug. Only run when you want this course in the live database.
import { ENGINEER_COURSE as COURSE, ENGINEER_LESSONS as LESSONS } from "../src/data/course-seeds-engineer.ts";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) { console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY"); process.exit(1); }
const published = process.env.PUBLISH === "1";
const headers = { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" };
async function upsert(table, onConflict, rows) {
  const res = await fetch(`${url}/rest/v1/${table}?on_conflict=${onConflict}`, { method: "POST", headers: { ...headers, Prefer: "resolution=merge-duplicates,return=representation" }, body: JSON.stringify(rows) });
  if (!res.ok) throw new Error(`${table}: upsert failed (${res.status}) ${await res.text()}`);
  return res.json();
}
const [course] = await upsert("courses", "slug", [{ ...COURSE, published }]);
console.log(`course: ${course.slug} (${course.id}) published=${published}`);
const lessons = await upsert("lessons", "course_id,slug", LESSONS.map((l, i) => ({ course_id: course.id, title: l.title, slug: l.slug, description: l.description, content: l.content, duration_minutes: l.duration_minutes, order_index: i + 1, published })));
console.log(`lessons: ${lessons.length} upserted`);
