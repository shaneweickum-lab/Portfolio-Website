import { COURSES } from "./outline";
import { getChallenge } from "../../robotics/briefing";

export interface LessonChallenge { id: string; name: string; href: string }

/** The guided challenge for lesson `position` (1-based) of a curriculum course, if it is built. Null otherwise (planned, or not a curriculum course). */
export function challengeForLesson(courseSlug: string, position: number, lessonSlug: string): LessonChallenge | null {
  const step = COURSES.find((c) => c.slug === courseSlug)?.steps[position - 1];
  if (!step?.mission) return null;
  const c = getChallenge(step.mission);
  if (!c) return null;
  const q = new URLSearchParams({ challenge: c.id, course: courseSlug, lesson: lessonSlug });
  return { id: c.id, name: c.name, href: `/proving-ground?${q.toString()}` };
}

/** Reads ?challenge=&course=&lesson= safely. Only known challenge ids and slug-shaped strings are accepted. */
export function parseLessonContext(search: string): { challenge: string; back: string | null } | null {
  const p = new URLSearchParams(search);
  const id = p.get("challenge");
  if (!id || !getChallenge(id)) return null;
  const slug = /^[a-z0-9-]{1,120}$/;
  const course = p.get("course"), lesson = p.get("lesson");
  const back = course && lesson && slug.test(course) && slug.test(lesson) ? `/client/learning/${course}/lesson/${lesson}` : null;
  return { challenge: id, back };
}
