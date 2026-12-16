"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, GraduationCap } from "lucide-react";
import { Reveal } from "@/components/magic/reveal";
import { PageSkeleton } from "@/components/client/skeleton";
import { ErrorNote, PageHeader } from "@/components/client/page-header";
import { api } from "@/components/client/api";
import { ProgressBar } from "@/components/learning/progress-bar";
import { TeachersBoard } from "@/components/client/teachers-board";
import { PaymentPanel } from "@/components/learning/payment-panel";

// Read per module (not imported) so the build can drop hidden-Workshop code from the browser bundle.
const WORKSHOP = process.env.WORKSHOP_FLAG === "true";

export interface Enrollment {
  status: "active" | "pending_payment";
  amount_usd: number | null;
  payment_url: string | null;
  enrolled_at: string;
  completed_at: string | null;
  progress_percent: number;
  course: { title: string; slug: string; description: string | null; level: string | null; duration_weeks: number | null; wing?: "spiritual" | "tech"; lesson_count: number };
}

export type ClassroomSchool = "all" | "magick" | "technology";
export const SCHOOL_NAME = { magick: "DreamWell School of Magick", technology: "DreamWell School of Technology" } as const;

/** One school's classroom: its courses and progress. "all" is the single list used while only one school is open. */
export function Classroom({ school }: { school: ClassroomSchool }) {
  const [items, setItems] = useState<Enrollment[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    api<{ enrollments: Enrollment[] }>("/api/client/learning")
      .then((d) => !cancelled && setItems(d.enrollments))
      .catch((e) => !cancelled && setError(e instanceof Error ? e.message : "Failed to load your courses"));
    return () => {
      cancelled = true;
    };
  }, []);

  if (error) return <ErrorNote message={error} />;
  if (!items) return <PageSkeleton rows={2} />;
  const all = items;
  const shown = school === "all" ? all : all.filter((e) => (school === "technology") === (e.course.wing === "tech"));

  return (
    <div>
      {school !== "all" && (
        <Link href="/client/learning" className="eyebrow mb-4 inline-flex max-md:!hidden">← All classrooms</Link>
      )}
      <PageHeader
        eyebrow={school === "all" ? "Learning" : SCHOOL_NAME[school]}
        title={school === "all" ? "Your studies" : school === "technology" ? "Technology classroom" : "Magick classroom"}
        subtitle="Pick up where you left off, at your own pace."
      />
      {school !== "all" && <TeachersBoard school={school} />}

      {shown.length === 0 ? (
        <Reveal>
          <div className="arcane-card static p-8 text-center sm:p-12">
            <GraduationCap size={40} className="mx-auto mb-4 text-signal" />
            <h2 className="font-display text-2xl font-semibold text-foreground">No courses yet</h2>
            <p className="mx-auto mt-2 max-w-md text-muted">
              {school === "magick" ? (
                <>Start with the free <em>Foundations of Divination</em>, or go deep with a complete course on tarot, runes or the I Ching.</>
              ) : school === "technology" ? (
                <>Start with the free <em>AI Foundations</em>, a calm, plain-English introduction.</>
              ) : WORKSHOP ? (
                <>
                  Free courses are open in both wings: <em>Foundations of Divination</em> at the DreamWell School and{" "}
                  <em>AI Foundations</em> in the School of Technology.
                </>
              ) : (
                <>
                  Start with the free <em>Foundations of Divination</em>, or go deep with a complete course on tarot, runes or the I Ching, all at the DreamWell School.
                </>
              )}
            </p>
            <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
              {school !== "technology" && (
                <Link href="/academy" className="btn-gold">
                  {school === "magick" ? "Browse the courses" : "DreamWell School"} <ArrowRight size={16} />
                </Link>
              )}
              {school === "technology" && (
                <Link href="/workshop/courses" className="btn-gold">Browse the courses <ArrowRight size={16} /></Link>
              )}
              {WORKSHOP && school === "all" && (
                <Link href="/workshop/courses" className="btn-ghost">
                  The School of Technology <ArrowRight size={16} />
                </Link>
              )}
            </div>
          </div>
        </Reveal>
      ) : (
        <div className="space-y-5">
          {shown.map((e, i) => (
            <Reveal key={e.course.slug} delay={i * 0.06}>
              <article className="arcane-card static p-6 sm:p-8">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="eyebrow mb-1">{WORKSHOP && e.course.wing === "tech" ? "⌬ DreamWell School of Technology" : "✦ DreamWell School of Magick"}</p>
                    <h2 className="font-display text-2xl font-semibold text-gilded sm:text-3xl">{e.course.title}</h2>
                  </div>
                  {e.completed_at && <span className="badge badge-confirmed">Completed</span>}
                  {e.status === "pending_payment" && <span className="badge badge-pending">Awaiting payment</span>}
                </div>
                {e.course.description && <p className="mt-3 line-clamp-3 text-muted">{e.course.description}</p>}
                {e.status === "pending_payment" && e.payment_url ? (
                  <div className="mt-6">
                    <PaymentPanel courseTitle={e.course.title} amount={e.amount_usd ?? 0} paymentUrl={e.payment_url} slug={e.course.slug} />
                  </div>
                ) : (
                <>
                <div className="mt-6">
                  <div className="mb-2 flex justify-between text-sm text-muted">
                    <span>{e.course.lesson_count} lessons</span>
                    <span>{e.progress_percent}% complete</span>
                  </div>
                  <ProgressBar percent={e.progress_percent} label={`${e.course.title} progress`} />
                </div>
                <Link href={`/client/learning/${e.course.slug}`} className="btn-gold mt-6">
                  {e.completed_at ? "Review the course" : e.progress_percent > 0 ? "Continue learning" : "Begin"} <ArrowRight size={16} />
                </Link>
                </>
                )}
              </article>
            </Reveal>
          ))}
        </div>
      )}
    </div>
  );
}
