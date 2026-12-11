import { NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";
import { WORKSHOP_ENABLED } from "@/lib/features";

export const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const isSlug = (v: unknown): v is string => typeof v === "string" && v.length <= 120 && SLUG_RE.test(v);

export interface CourseRow {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  level: string | null;
  duration_weeks: number | null;
  price_usd: number | null;
  featured: boolean | null;
  wing: Wing;
  video_edition_price_usd: number | string | null;
}

export type Wing = "spiritual" | "tech";
export const isWing = (v: unknown): v is Wing => v === "spiritual" || (v === "tech" && WORKSHOP_ENABLED);

export const COURSE_COLUMNS = "id, title, slug, description, level, duration_weeks, price_usd, featured, wing, video_edition_price_usd";
/** Deliberately omits `content` — lesson text is only for enrolled clients. */
export const LESSON_LIST_COLUMNS = "id, title, slug, description, duration_minutes, order_index";

export async function findPublishedCourse(slug: string): Promise<CourseRow | null> {
  const { data } = await supabaseServer()
    .from("courses").select(COURSE_COLUMNS).eq("slug", slug).eq("published", true).maybeSingle();
  const course = (data as CourseRow | null) ?? null;
  // Workshop hidden: its courses behave as if they do not exist.
  if (course && course.wing === "tech" && !WORKSHOP_ENABLED) return null;
  return course;
}

export type EnrollmentCheck =
  | { ok: true; course: CourseRow; enrollmentId: string }
  | { ok: false; response: NextResponse };

/** 404 for unknown/unpublished courses, 403 when the client isn't enrolled. */
export async function requireEnrollment(clientId: string, slug: string): Promise<EnrollmentCheck> {
  if (!isSlug(slug)) {
    return { ok: false, response: NextResponse.json({ error: "Course not found" }, { status: 404 }) };
  }
  const course = await findPublishedCourse(slug);
  if (!course) return { ok: false, response: NextResponse.json({ error: "Course not found" }, { status: 404 }) };
  const { data: enrollment } = await supabaseServer()
    .from("enrollments").select("id, status").eq("client_id", clientId).eq("course_id", course.id).maybeSingle();
  if (!enrollment) {
    return { ok: false, response: NextResponse.json({ error: "Enroll in this course to read its lessons" }, { status: 403 }) };
  }
  // Paid courses open only after the admin confirms the payment.
  if (enrollment.status !== "active") {
    return { ok: false, response: NextResponse.json({ error: "This course unlocks once your payment is confirmed" }, { status: 403 }) };
  }
  return { ok: true, course, enrollmentId: enrollment.id };
}

/**
 * Recalculate progress from the source of truth (completed rows for currently
 * published lessons), set completion once, and issue the certificate once.
 */
export async function recomputeProgress(enrollmentId: string, courseId: string) {
  const supabase = supabaseServer();
  const { data: lessons } = await supabase
    .from("lessons").select("id").eq("course_id", courseId).eq("published", true);
  const ids = (lessons ?? []).map((l) => l.id as string);
  const { data: done } = ids.length
    ? await supabase
        .from("student_progress").select("lesson_id")
        .eq("enrollment_id", enrollmentId).not("completed_at", "is", null).in("lesson_id", ids)
    : { data: [] as { lesson_id: string }[] };
  const completed = new Set((done ?? []).map((d) => d.lesson_id)).size;
  const percent = ids.length === 0 ? 0 : Math.round((completed / ids.length) * 100);
  const finished = ids.length > 0 && completed === ids.length;

  await supabase.from("enrollments").update({ progress_percent: percent }).eq("id", enrollmentId);

  let certificateId: string | null = null;
  if (finished) {
    await supabase.from("enrollments").update({ completed_at: new Date().toISOString() })
      .eq("id", enrollmentId).is("completed_at", null);
    // UNIQUE(enrollment_id) makes this safe under concurrent completions.
    await supabase.from("certificates").upsert(
      { enrollment_id: enrollmentId, course_id: courseId },
      { onConflict: "enrollment_id", ignoreDuplicates: true }
    );
    const { data: cert } = await supabase
      .from("certificates").select("id").eq("enrollment_id", enrollmentId).maybeSingle();
    certificateId = cert?.id ?? null;
  }
  return { percent, completed, total: ids.length, finished, certificateId };
}

export interface SyllabusLesson {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  duration_minutes: number | null;
}

/** Published courses for one wing, with their lesson lists (titles only; never content). */
export async function loadCatalogue(wing: Wing) {
  const supabase = supabaseServer();
  const { data: courses } = await supabase
    .from("courses").select(COURSE_COLUMNS).eq("published", true).eq("wing", wing)
    .order("featured", { ascending: false }).order("created_at", { ascending: true });
  const list = (courses ?? []) as CourseRow[];
  const lessonsByCourse = new Map<string, SyllabusLesson[]>();
  if (list.length) {
    const { data: lessons } = await supabase
      .from("lessons").select(`course_id, ${LESSON_LIST_COLUMNS}`)
      .in("course_id", list.map((c) => c.id)).eq("published", true).order("order_index", { ascending: true });
    for (const l of (lessons ?? []) as unknown as (SyllabusLesson & { course_id: string })[]) {
      const arr = lessonsByCourse.get(l.course_id) ?? [];
      arr.push(l);
      lessonsByCourse.set(l.course_id, arr);
    }
  }
  return { list, lessonsByCourse };
}

/** The ids (from `courseIds`) this client can open (active enrolments only). */
export async function loadEnrolledIds(clientId: string, courseIds: string[]): Promise<Set<string>> {
  const enrolled = new Set<string>();
  if (!courseIds.length) return enrolled;
  const { data } = await supabaseServer()
    .from("enrollments").select("course_id").eq("client_id", clientId).eq("status", "active").in("course_id", courseIds);
  for (const e of data ?? []) enrolled.add(e.course_id);
  return enrolled;
}

/** Course ids this client has asked to buy but not yet been confirmed for. */
export async function loadPendingIds(clientId: string, courseIds: string[]): Promise<Set<string>> {
  const pending = new Set<string>();
  if (!courseIds.length) return pending;
  const { data } = await supabaseServer()
    .from("enrollments").select("course_id").eq("client_id", clientId).eq("status", "pending_payment").in("course_id", courseIds);
  for (const e of data ?? []) pending.add(e.course_id);
  return pending;
}
