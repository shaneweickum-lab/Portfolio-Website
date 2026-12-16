"use client";

import Link from "next/link";
import { use, useEffect, useState } from "react";
import { ArrowRight, Award, Check } from "lucide-react";
import { Reveal } from "@/components/magic/reveal";
import { PageSkeleton } from "@/components/client/skeleton";
import { ErrorNote } from "@/components/client/page-header";
import { api } from "@/components/client/api";
import { ProgressBar } from "@/components/learning/progress-bar";

// Read per module (not imported) so the build can drop hidden-Workshop code from the browser bundle.
const WORKSHOP = process.env.WORKSHOP_FLAG === "true";

interface Data {
  course: { title: string; slug: string; description: string | null; wing?: "spiritual" | "tech" };
  progress_percent: number;
  completed_at: string | null;
  certificate: { id: string; issued_at: string } | null;
  lessons: { id: string; title: string; slug: string; description: string | null; duration_minutes: number | null; completed: boolean }[];
}

export default function CourseOverviewPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    api<Data>(`/api/client/learning/${slug}`)
      .then((d) => !cancelled && setData(d))
      .catch((e) => !cancelled && setError(e instanceof Error ? e.message : "Failed to load this course"));
    return () => {
      cancelled = true;
    };
  }, [slug]);

  if (error) {
    return (
      <div className="space-y-4">
        <ErrorNote message={error} />
        <Link href="/academy" className="btn-ghost">Back to the School</Link>
      </div>
    );
  }
  if (!data) return <PageSkeleton rows={3} />;

  const next = data.lessons.find((l) => !l.completed) ?? data.lessons[0];
  const started = data.lessons.some((l) => l.completed);

  return (
    <div>
      <Link href={data.course.wing === "tech" ? "/client/classroom/technology" : WORKSHOP ? "/client/classroom/magick" : "/client/learning"} className="max-md:!hidden eyebrow mb-4">← {WORKSHOP ? "Classroom" : "Your studies"}</Link>
      <Reveal>
        <header className="mb-8">
          <h1 className="font-display text-4xl font-semibold text-gilded sm:text-5xl">{data.course.title}</h1>
          {data.course.description && <p className="mt-3 max-w-2xl text-muted">{data.course.description}</p>}
          <div className="mt-6 max-w-md">
            <div className="mb-2 flex justify-between text-sm text-muted">
              <span>Progress</span>
              <span>{data.progress_percent}%</span>
            </div>
            <ProgressBar percent={data.progress_percent} />
          </div>
          <div className="mt-6 flex flex-wrap gap-3">
            {next && (
              <Link href={`/client/learning/${slug}/lesson/${next.slug}`} className="btn-gold">
                {data.completed_at ? "Review lesson 1" : started ? "Continue learning" : "Begin lesson 1"} <ArrowRight size={16} />
              </Link>
            )}
            {data.certificate && (
              <Link href={`/client/learning/${slug}/certificate`} className="btn-ghost">
                <Award size={16} /> View your certificate
              </Link>
            )}
          </div>
        </header>
      </Reveal>

      <ol className="space-y-3">
        {data.lessons.map((l, i) => (
          <Reveal key={l.id} as="li" delay={Math.min(i, 5) * 0.05}>
            <Link
              href={`/client/learning/${slug}/lesson/${l.slug}`}
              className="arcane-card flex items-start gap-4 p-5"
            >
              <span
                aria-hidden
                className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-sm ${
                  l.completed ? "border-ok/60 bg-ok/10 text-ok" : "border-signal/40 text-signal"
                }`}
              >
                {l.completed ? <Check size={16} /> : i + 1}
              </span>
              <span className="min-w-0">
                <span className="block font-display text-lg font-semibold leading-snug text-foreground">{l.title}</span>
                {l.description && <span className="mt-1 block text-sm text-muted">{l.description}</span>}
                <span className="mt-1 block text-xs uppercase tracking-widest text-faint">
                  {l.duration_minutes ? `${l.duration_minutes} min` : ""}
                  {l.completed ? `${l.duration_minutes ? " · " : ""}Completed` : ""}
                </span>
              </span>
            </Link>
          </Reveal>
        ))}
      </ol>
    </div>
  );
}
