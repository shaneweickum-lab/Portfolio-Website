import { after } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";
import { isSlug, isWing, recomputeProgress } from "@/lib/learning";

export const COURSE_ADMIN_COLUMNS =
  "id, title, slug, description, level, duration_weeks, price_usd, video_edition_price_usd, published, featured, wing, created_at";
export const LESSON_ADMIN_COLUMNS =
  "id, course_id, title, slug, description, content, duration_minutes, order_index, published";

type Parsed = { ok: true; update: Record<string, unknown> } | { ok: false; error: string };

const LEVELS = ["beginner", "intermediate", "advanced"];

function money(v: unknown, label: string, nullable: boolean): { ok: true; value: number | null } | { ok: false; error: string } {
  if (nullable && (v === null || v === "")) return { ok: true, value: null };
  const n = Number(v);
  if (v === "" || v === null || !Number.isFinite(n) || n < 0 || n > 1000) return { ok: false, error: `${label} must be between $0 and $1,000` };
  return { ok: true, value: Math.round(n * 100) / 100 };
}

/** Validates the editable fields of a course. Only keys present in `body` are returned. */
export function parseCourse(body: Record<string, unknown>): Parsed {
  const u: Record<string, unknown> = {};
  if (body.title !== undefined) {
    if (typeof body.title !== "string" || !body.title.trim() || body.title.length > 255) return { ok: false, error: "Title is required (up to 255 characters)" };
    u.title = body.title.trim();
  }
  if (body.slug !== undefined) {
    if (!isSlug(body.slug)) return { ok: false, error: "Slug may only use lowercase letters, numbers and hyphens" };
    u.slug = body.slug;
  }
  if (body.description !== undefined) {
    if (typeof body.description !== "string" || body.description.length > 4000) return { ok: false, error: "Description is too long (4,000 characters max)" };
    u.description = body.description.trim() || null;
  }
  if (body.level !== undefined) {
    if (body.level !== null && body.level !== "" && !LEVELS.includes(body.level as string)) return { ok: false, error: "Invalid level" };
    u.level = body.level || null;
  }
  if (body.duration_weeks !== undefined) {
    if (body.duration_weeks === null || body.duration_weeks === "") u.duration_weeks = null;
    else {
      const w = Number(body.duration_weeks);
      if (!Number.isInteger(w) || w < 1 || w > 104) return { ok: false, error: "Duration must be 1–104 whole weeks" };
      u.duration_weeks = w;
    }
  }
  if (body.price_usd !== undefined) {
    const p = money(body.price_usd, "Price", false);
    if (!p.ok) return p;
    u.price_usd = p.value;
  }
  if (body.video_edition_price_usd !== undefined) {
    const p = money(body.video_edition_price_usd, "Video edition price", true);
    if (!p.ok) return p;
    u.video_edition_price_usd = p.value;
  }
  for (const k of ["published", "featured"] as const) {
    if (body[k] !== undefined) {
      if (typeof body[k] !== "boolean") return { ok: false, error: `Invalid ${k}` };
      u[k] = body[k];
    }
  }
  if (body.wing !== undefined) {
    if (!isWing(body.wing)) return { ok: false, error: "Invalid wing" };
    u.wing = body.wing;
  }
  return { ok: true, update: u };
}

/** Validates the editable fields of a lesson. Only keys present in `body` are returned. */
export function parseLesson(body: Record<string, unknown>): Parsed {
  const u: Record<string, unknown> = {};
  if (body.title !== undefined) {
    if (typeof body.title !== "string" || !body.title.trim() || body.title.length > 255) return { ok: false, error: "Lesson title is required (up to 255 characters)" };
    u.title = body.title.trim();
  }
  if (body.slug !== undefined) {
    if (!isSlug(body.slug)) return { ok: false, error: "Slug may only use lowercase letters, numbers and hyphens" };
    u.slug = body.slug;
  }
  if (body.description !== undefined) {
    if (typeof body.description !== "string" || body.description.length > 1000) return { ok: false, error: "Summary is too long (1,000 characters max)" };
    u.description = body.description.trim() || null;
  }
  if (body.content !== undefined) {
    if (typeof body.content !== "string" || body.content.length > 200_000) return { ok: false, error: "Lesson text is too long (200,000 characters max)" };
    u.content = body.content;
  }
  if (body.duration_minutes !== undefined) {
    if (body.duration_minutes === null || body.duration_minutes === "") u.duration_minutes = null;
    else {
      const m = Number(body.duration_minutes);
      if (!Number.isInteger(m) || m < 1 || m > 600) return { ok: false, error: "Minutes must be a whole number from 1 to 600" };
      u.duration_minutes = m;
    }
  }
  if (body.published !== undefined) {
    if (typeof body.published !== "boolean") return { ok: false, error: "Invalid published" };
    u.published = body.published;
  }
  return { ok: true, update: u };
}

/** Postgres unique-violation → friendly 409 text. */
export const isUniqueViolation = (err: { code?: string } | null) => err?.code === "23505";

/**
 * Lessons added, removed, published or hidden change what "100%" means, so
 * refresh every student's stored progress for the course (after the response).
 */
export function refreshCourseProgress(courseId: string) {
  after(async () => {
    try {
      const { data } = await supabaseServer().from("enrollments").select("id").eq("course_id", courseId);
      for (const e of data ?? []) await recomputeProgress(e.id as string, courseId);
    } catch (err) {
      console.error("Course progress refresh failed:", err);
    }
  });
}

/** True when removing/hiding `lessonId` would leave a published course with no published lessons. */
export async function wouldEmptyLiveCourse(lessonId: string): Promise<boolean> {
  const supabase = supabaseServer();
  const { data: lesson } = await supabase.from("lessons").select("course_id, published").eq("id", lessonId).maybeSingle();
  if (!lesson || !lesson.published) return false;
  const { data: course } = await supabase.from("courses").select("published").eq("id", lesson.course_id).maybeSingle();
  if (!course?.published) return false;
  const { count } = await supabase
    .from("lessons").select("id", { count: "exact", head: true })
    .eq("course_id", lesson.course_id).eq("published", true).neq("id", lessonId);
  return !count;
}

export const LAST_LESSON_MESSAGE = "This is the last published lesson of a published course. Unpublish the course first.";
