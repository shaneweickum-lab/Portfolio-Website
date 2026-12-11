import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Clock, GraduationCap, Layers, Sparkles } from "lucide-react";
import { Reveal } from "@/components/magic/reveal";
import { Sigil } from "@/components/magic/sigil";
import { EnrollButton } from "@/components/learning/enroll-button";
import { getSession } from "@/lib/auth/client";
import { supabaseServer } from "@/lib/supabase/server";
import { COURSE_COLUMNS, LESSON_LIST_COLUMNS, type CourseRow } from "@/lib/learning";

export const metadata: Metadata = {
  title: "DreamWell School",
  description:
    "Free courses in divination and spiritual philosophy. Start with Foundations of Divination: an honest introduction to tarot, runes and the I Ching.",
};

// Reads the visitor's session to personalise the call to action.
export const dynamic = "force-dynamic";

interface SyllabusLesson {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  duration_minutes: number | null;
}

const LEVEL: Record<string, string> = {
  beginner: "Seeker · Beginner",
  intermediate: "Apprentice · Intermediate",
  advanced: "Adept · Advanced",
};

async function loadCatalogue() {
  const supabase = supabaseServer();
  const { data: courses } = await supabase
    .from("courses").select(COURSE_COLUMNS).eq("published", true)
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

export default async function AcademyPage() {
  const [{ list, lessonsByCourse }, session] = await Promise.all([loadCatalogue(), getSession()]);

  const enrolled = new Set<string>();
  if (session && list.length) {
    const { data } = await supabaseServer()
      .from("enrollments").select("course_id").eq("client_id", session.clientId).in("course_id", list.map((c) => c.id));
    for (const e of data ?? []) enrolled.add(e.course_id);
  }

  return (
    <section className="relative overflow-hidden px-6 pb-24 pt-20 md:pt-28">
      <Sigil className="pointer-events-none absolute left-1/2 top-40 aspect-square w-[min(120vw,760px)] -translate-x-1/2 text-signal opacity-20" />
      <div className="relative mx-auto max-w-3xl">
        <Reveal>
          <div className="text-center">
            <GraduationCap size={44} className="mx-auto mb-6 text-signal drop-shadow-[0_0_14px_rgba(197,163,99,0.6)]" />
            <p className="eyebrow mb-4 justify-center">The doors are open</p>
            <h1 className="text-gilded mb-6 break-words text-4xl font-semibold sm:text-5xl md:text-7xl">DreamWell School</h1>
            <p className="mx-auto mb-14 max-w-xl text-lg leading-relaxed text-muted">
              Honest, unhurried courses in divination and spiritual philosophy. Study at your own pace, keep your notes
              in your private Sanctuary journal, and take what serves you.
            </p>
          </div>
        </Reveal>

        {list.length === 0 && (
          <p className="text-center text-muted">Our first course is being prepared. The Grimoire is yours to explore meanwhile.</p>
        )}

        {list.map((course) => {
          const lessons = lessonsByCourse.get(course.id) ?? [];
          const isFree = Number(course.price_usd ?? 0) === 0;
          const isEnrolled = enrolled.has(course.id);
          const minutes = lessons.reduce((t, l) => t + (l.duration_minutes ?? 0), 0);
          return (
            <Reveal key={course.id}>
              <article className="arcane-card static p-6 sm:p-10">
                <p className="eyebrow mb-3">✦ {LEVEL[course.level ?? ""] ?? "Course"}</p>
                <h2 className="font-display text-3xl font-semibold text-gilded sm:text-4xl">{course.title}</h2>
                <p className="mt-4 leading-relaxed text-muted">{course.description}</p>

                <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-3 text-sm text-muted">
                  <li className="flex items-center gap-2"><Layers size={16} className="text-signal" /> {lessons.length} lessons</li>
                  {minutes > 0 && <li className="flex items-center gap-2"><Clock size={16} className="text-signal" /> About {Math.round(minutes / 60)} hours of study</li>}
                  {course.duration_weeks ? <li className="flex items-center gap-2"><Sparkles size={16} className="text-signal" /> Around {course.duration_weeks} weeks at a gentle pace</li> : null}
                  <li><span className="badge badge-confirmed">{isFree ? "Free" : `$${course.price_usd}`}</span></li>
                </ul>

                <div className="mt-8">
                  {isEnrolled ? (
                    <Link href={`/client/learning/${course.slug}`} className="btn-gold">
                      Continue learning <ArrowRight size={16} />
                    </Link>
                  ) : session ? (
                    <EnrollButton slug={course.slug} />
                  ) : (
                    <div className="space-y-3">
                      <Link href="/client/signup" className="btn-gold">
                        Create a free account to begin <ArrowRight size={16} />
                      </Link>
                      <p className="text-sm text-muted">
                        Already have an account?{" "}
                        <Link href="/client/login" className="text-bright hover:underline">Log in</Link>, then return here to enrol.
                      </p>
                    </div>
                  )}
                </div>

                <div className="divider-ornate my-10" />

                <h3 className="mb-5 font-display text-2xl font-semibold text-foreground">Syllabus</h3>
                <ol className="space-y-5">
                  {lessons.map((l, i) => (
                    <li key={l.id} className="flex gap-4">
                      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-signal/40 font-display text-sm text-signal">
                        {i + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="font-display text-lg font-semibold leading-snug text-foreground">{l.title}</p>
                        {l.description && <p className="mt-1 text-sm leading-relaxed text-muted">{l.description}</p>}
                        {l.duration_minutes ? <p className="mt-1 text-xs uppercase tracking-widest text-faint">{l.duration_minutes} min</p> : null}
                      </div>
                    </li>
                  ))}
                </ol>
              </article>
            </Reveal>
          );
        })}

        <Reveal delay={0.1}>
          <div className="mt-12 flex flex-col justify-center gap-4 sm:flex-row">
            <Link href="/grimoire" className="btn-ghost">Explore the Grimoire</Link>
            <Link href="/dreamwell" className="btn-ghost">About the School</Link>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
