import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Clock, GraduationCap, Layers, Sparkles } from "lucide-react";
import { Reveal } from "@/components/magic/reveal";
import { Sigil } from "@/components/magic/sigil";
import { EnrollButton } from "@/components/learning/enroll-button";
import { getSession } from "@/lib/auth/client";
import { loadCatalogue, loadEnrolledIds, loadPendingIds } from "@/lib/learning";
import { PaymentPanel } from "@/components/learning/payment-panel";
import { cashAppUrl } from "@/lib/payments";

export const metadata: Metadata = {
  title: "DreamWell School",
  description:
    "Courses in divination and spiritual philosophy. Begin with Foundations of Divination, then continue into complete courses on tarot, the Elder Futhark runes and the I Ching.",
};

// Reads the visitor's session to personalise the call to action.
export const dynamic = "force-dynamic";

const LEVEL: Record<string, string> = {
  beginner: "Seeker · Beginner",
  intermediate: "Apprentice · Intermediate",
  advanced: "Adept · Advanced",
};

export default async function AcademyPage() {
  const [{ list, lessonsByCourse }, session] = await Promise.all([loadCatalogue("spiritual"), getSession()]);

  const ids = list.map((c) => c.id);
  const [enrolled, pending] = session
    ? await Promise.all([loadEnrolledIds(session.clientId, ids), loadPendingIds(session.clientId, ids)])
    : [new Set<string>(), new Set<string>()];

  return (
    <section className="relative overflow-hidden px-6 pb-24 pt-20 md:pt-28">
      <Sigil className="pointer-events-none absolute left-1/2 top-40 aspect-square w-[min(120vw,760px)] -translate-x-1/2 text-signal opacity-20" />
      <div className="relative mx-auto max-w-3xl">
        <Reveal>
          <div className="text-center">
            <GraduationCap size={44} className="mx-auto mb-6 text-signal drop-shadow-[0_0_14px_rgb(var(--signal-rgb)/0.6)]" />
            <p className="eyebrow mb-4 justify-center">The School</p>
            <h1 className="text-gilded mb-6 break-words text-4xl font-semibold sm:text-5xl md:text-7xl">DreamWell School</h1>
            <p className="mx-auto mb-14 max-w-xl text-lg leading-relaxed text-muted">
              Honest, unhurried courses in divination and spiritual philosophy, from a free introduction to complete, in-depth courses on each tool. Study at your own pace, keep your notes
              in your private Sanctuary journal, and take what serves you.
            </p>
          </div>
        </Reveal>

        {list.length === 0 && (
          <p className="text-center text-muted">The first course is in preparation. The Grimoire is open in the meantime.</p>
        )}

        {list.map((course) => {
          const lessons = lessonsByCourse.get(course.id) ?? [];
          const isFree = Number(course.price_usd ?? 0) === 0;
          const isEnrolled = enrolled.has(course.id);
          const isPending = pending.has(course.id);
          const price = Number(course.price_usd ?? 0);
          const videoPrice = Number(course.video_edition_price_usd ?? 0);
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
                  <li><span className="badge badge-confirmed">{isFree ? "Free" : `$${price.toFixed(2)}`}</span></li>
                </ul>

                <div className="mt-8">
                  {isEnrolled ? (
                    <Link href={`/client/learning/${course.slug}`} className="btn-gold">
                      Continue learning <ArrowRight size={16} />
                    </Link>
                  ) : isPending ? (
                    <PaymentPanel courseTitle={course.title} amount={price} paymentUrl={cashAppUrl(price)} email={session?.email} slug={course.slug} />
                  ) : session ? (
                    <EnrollButton slug={course.slug} price={price} title={course.title} email={session.email} />
                  ) : (
                    <div className="space-y-3">
                      <Link href="/client/signup" className="btn-gold">
                        {isFree ? "Create a free account to begin" : "Create an account to enrol"} <ArrowRight size={16} />
                      </Link>
                      <p className="text-sm text-muted">
                        Already have an account?{" "}
                        <Link href="/client/login" className="text-bright hover:underline">Log in</Link>, then return here to enrol.
                      </p>
                    </div>
                  )}
                </div>

                {videoPrice > 0 && (
                  <p className="mt-6 rounded-lg border border-signal/20 bg-signal/5 px-4 py-3 text-sm text-muted">
                    <strong className="text-foreground">Video edition coming later (${videoPrice.toFixed(2)}).</strong> A filmed version
                    that goes into even more detail. Enrolling in this course doesn&apos;t commit you to it.
                  </p>
                )}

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
