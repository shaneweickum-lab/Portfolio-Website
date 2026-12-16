import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookMarked, Clock, Cpu, Layers, Sparkles } from "lucide-react";
import { Reveal } from "@/components/magic/reveal";
import { CircuitSigil } from "@/components/magic/circuit-sigil";
import { EnrollButton } from "@/components/learning/enroll-button";
import { getSession } from "@/lib/auth/client";
import { loadCatalogue, loadEnrolledIds } from "@/lib/learning";

export const metadata: Metadata = {
  title: "Courses",
  description:
    "Free, plain-English courses on AI. Start with AI Foundations: what modern AI is, how language models work, and how to use them well.",
};

// Reads the visitor's session to personalise the call to action.
export const dynamic = "force-dynamic";

const LEVEL: Record<string, string> = {
  beginner: "Beginner",
  intermediate: "Intermediate",
  advanced: "Advanced",
};

export default async function WorkshopCoursesPage() {
  const [{ list, lessonsByCourse }, session] = await Promise.all([loadCatalogue("tech"), getSession()]);
  const enrolled = session ? await loadEnrolledIds(session.clientId, list.map((c) => c.id)) : new Set<string>();

  return (
    <section className="relative overflow-hidden px-6 pb-24 pt-20 md:pt-28">
      <CircuitSigil className="pointer-events-none absolute left-1/2 top-40 aspect-square w-[min(120vw,760px)] -translate-x-1/2 text-signal opacity-20" />
      <div className="relative mx-auto max-w-3xl">
        <Reveal>
          <div className="text-center">
            <Cpu size={44} className="mx-auto mb-6 text-signal drop-shadow-[0_0_14px_rgb(var(--signal-rgb)/0.6)]" />
            <p className="eyebrow mb-4 justify-center">DreamWell Technology · Courses</p>
            <h1 className="text-gilded mb-6 break-words text-4xl font-semibold sm:text-5xl md:text-7xl">Learn AI, plainly</h1>
            <p className="mx-auto mb-14 max-w-xl text-lg leading-relaxed text-muted">
              Calm, jargon-light courses for people who want to understand AI, not be dazzled or frightened by it. Study at
              your own pace and keep your notes in your private account journal.
            </p>
          </div>
        </Reveal>

        {list.length === 0 && (
          <p className="text-center text-muted">The first course is being prepared. The glossary is open in the meantime.</p>
        )}

        {list.map((course) => {
          const lessons = lessonsByCourse.get(course.id) ?? [];
          const isFree = Number(course.price_usd ?? 0) === 0;
          const isEnrolled = enrolled.has(course.id);
          const minutes = lessons.reduce((t, l) => t + (l.duration_minutes ?? 0), 0);
          return (
            <Reveal key={course.id}>
              <article className="arcane-card static p-6 sm:p-10">
                <p className="eyebrow mb-3">⌬ {LEVEL[course.level ?? ""] ?? "Course"}</p>
                <h2 className="font-display text-3xl font-semibold text-gilded sm:text-4xl">{course.title}</h2>
                <p className="mt-4 leading-relaxed text-muted">{course.description}</p>

                <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-3 text-sm text-muted">
                  <li className="flex items-center gap-2"><Layers size={16} className="text-signal" /> {lessons.length} lessons</li>
                  {minutes > 0 && (
                    <li className="flex items-center gap-2"><Clock size={16} className="text-signal" /> About {Math.max(1, Math.round(minutes / 60))} hours of study</li>
                  )}
                  {course.duration_weeks ? (
                    <li className="flex items-center gap-2"><Sparkles size={16} className="text-signal" /> Around {course.duration_weeks} weeks at a gentle pace</li>
                  ) : null}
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
                      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-signal/40 font-mono text-sm text-signal">
                        {i + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="font-display text-lg font-semibold leading-snug text-foreground">{l.title}</p>
                        {l.description && <p className="mt-1 text-sm leading-relaxed text-muted">{l.description}</p>}
                        {l.duration_minutes ? <p className="mt-1 font-mono text-xs uppercase tracking-widest text-faint">{l.duration_minutes} min</p> : null}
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
            <Link href="/workshop/glossary" className="btn-ghost"><BookMarked size={16} /> Browse the glossary</Link>
            <Link href="/workshop/tutoring" className="btn-ghost">One-to-one tutoring</Link>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
