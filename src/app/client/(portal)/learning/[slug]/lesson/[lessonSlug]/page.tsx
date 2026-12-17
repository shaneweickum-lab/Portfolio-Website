"use client";

import Link from "next/link";
import { use, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Award, Check } from "lucide-react";
import { PageSkeleton } from "@/components/client/skeleton";
import { ErrorNote } from "@/components/client/page-header";
import { api } from "@/components/client/api";
import { Prose } from "@/components/prose";
import { Quiz, type QuizQ } from "@/components/learning/quiz";
import { sparkleBurst } from "@/lib/magic-events";
import { challengeForLesson } from "@/game/proving-ground/curriculum/links";

const WORKSHOP = process.env.WORKSHOP_FLAG === "true";

interface Data {
  quiz: { passing_score: number; questions: QuizQ[]; best_score: number | null } | null;
  course: { title: string; slug: string };
  lesson: { id: string; title: string; slug: string; content: string; duration_minutes: number | null; position: number; total: number; completed: boolean };
  prev: { slug: string; title: string } | null;
  next: { slug: string; title: string } | null;
}

export default function LessonPage({ params }: { params: Promise<{ slug: string; lessonSlug: string }> }) {
  const { slug, lessonSlug } = use(params);
  // Remount per lesson so all state starts fresh when navigating prev/next.
  return <LessonView key={lessonSlug} slug={slug} lessonSlug={lessonSlug} />;
}

function LessonView({ slug, lessonSlug }: { slug: string; lessonSlug: string }) {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [completed, setCompleted] = useState(false);
  const [finished, setFinished] = useState(false);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let cancelled = false;
    api<Data>(`/api/client/learning/${slug}/lessons/${lessonSlug}`)
      .then((d) => {
        if (cancelled) return;
        setData(d);
        setCompleted(d.lesson.completed);
        window.scrollTo({ top: 0 });
      })
      .catch((e) => !cancelled && setError(e instanceof Error ? e.message : "Failed to load this lesson"));
    return () => {
      cancelled = true;
    };
  }, [slug, lessonSlug]);

  async function complete() {
    setBusy(true);
    setActionError(null);
    try {
      const res = await api<{ course_finished: boolean }>(`/api/client/learning/${slug}/lessons/${lessonSlug}/complete`, { method: "POST" });
      setCompleted(true);
      setFinished(res.course_finished);
      const rect = button.current?.getBoundingClientRect();
      if (rect) sparkleBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, res.course_finished ? 60 : 28);
    } catch (e) {
      setActionError(e instanceof Error ? e.message : "Could not save your progress");
    } finally {
      setBusy(false);
    }
  }

  if (error) {
    return (
      <div className="space-y-4">
        <ErrorNote message={error} />
        <Link href={`/client/learning/${slug}`} className="btn-ghost">Back to the course</Link>
      </div>
    );
  }
  if (!data) return <PageSkeleton rows={3} />;

  const { lesson, prev, next, course } = data;

  return (
    <div className="mx-auto max-w-2xl">
      <Link href={`/client/learning/${slug}`} className="eyebrow mb-4">← {course.title}</Link>
      <header className="mb-8">
        <p className="eyebrow mb-2">
          Lesson {lesson.position} of {lesson.total}
          {lesson.duration_minutes ? ` · ${lesson.duration_minutes} min` : ""}
        </p>
        <h1 className="break-words font-display text-3xl font-semibold leading-tight text-gilded sm:text-5xl">{lesson.title}</h1>
      </header>

      <Prose content={lesson.content} className="text-[1.05rem]" />

      {data.quiz && (
        <div className="mt-10">
          <Quiz course={slug} lesson={lessonSlug} questions={data.quiz.questions} passing={data.quiz.passing_score} best={data.quiz.best_score}
            onResult={(r) => { if (r.completed) setCompleted(true); if (r.finished) setFinished(true); }} />
        </div>
      )}

      {WORKSHOP && (() => {
        const ch = challengeForLesson(slug, lesson.position, lessonSlug);
        return ch ? (
          <aside className="arcane-card static mt-10 p-5 sm:p-6">
            <p className="eyebrow mb-1">The Proving Ground</p>
            <h2 className="font-display text-xl font-semibold">Practise this lesson: {ch.name}</h2>
            <p className="mt-1 text-sm text-muted">A short robot challenge that uses exactly what this lesson taught. You will work with your own AI assistant by copy and paste.</p>
            <Link href={ch.href} className="btn-gold btn-sm mt-4">Open the challenge <ArrowRight size={14} /></Link>
          </aside>
        ) : null;
      })()}

      <div className="divider-ornate my-10" />

      {finished && (
        <div className="arcane-card static mb-8 p-6 text-center sm:p-8">
          <Award size={36} className="mx-auto mb-3 text-signal" />
          <h2 className="font-display text-2xl font-semibold text-gilded">You have completed the course</h2>
          <p className="mt-2 text-muted">Congratulations. Your certificate is ready.</p>
          <Link href={`/client/learning/${slug}/certificate`} className="btn-gold mt-5">View your certificate</Link>
        </div>
      )}

      {actionError && <div className="mb-4"><ErrorNote message={actionError} /></div>}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        {completed ? (
          <span className="inline-flex items-center gap-2 text-ok"><Check size={18} /> Lesson completed</span>
        ) : data.quiz ? (
          <span className="text-sm text-muted">Pass the quiz to complete this lesson.</span>
        ) : (
          <button ref={button} type="button" onClick={complete} disabled={busy} className="btn-gold">
            {busy ? "Saving…" : "Mark lesson complete"}
          </button>
        )}
        <div className="flex flex-wrap gap-3">
          {prev && (
            <Link href={`/client/learning/${slug}/lesson/${prev.slug}`} className="btn-ghost btn-sm">
              <ArrowLeft size={14} /> Previous
            </Link>
          )}
          {next ? (
            <Link href={`/client/learning/${slug}/lesson/${next.slug}`} className={completed ? "btn-gold btn-sm" : "btn-ghost btn-sm"}>
              Next lesson <ArrowRight size={14} />
            </Link>
          ) : (
            <Link href={`/client/learning/${slug}`} className="btn-ghost btn-sm">Back to the course</Link>
          )}
        </div>
      </div>
      {next && <p className="mt-4 text-sm text-faint">Up next: {next.title}</p>}
    </div>
  );
}
