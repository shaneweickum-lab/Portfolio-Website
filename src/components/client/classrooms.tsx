"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Cpu, Moon } from "lucide-react";
import { Reveal } from "@/components/magic/reveal";
import { PageSkeleton } from "@/components/client/skeleton";
import { ErrorNote, PageHeader } from "@/components/client/page-header";
import { api } from "@/components/client/api";
import { SCHOOL_NAME, type Enrollment } from "@/components/client/classroom";

const ROOMS = [
  { key: "magick", href: "/client/classroom/magick", icon: Moon, wing: "spiritual", theme: "" },
  { key: "technology", href: "/client/classroom/technology", icon: Cpu, wing: "tech", theme: "theme-workshop" },
] as const;

/** The student's classrooms, one per school, with a quick view of where they are in each. */
export function Classrooms() {
  const [items, setItems] = useState<Enrollment[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let off = false;
    api<{ enrollments: Enrollment[] }>("/api/client/learning").then((d) => !off && setItems(d.enrollments)).catch((e) => !off && setError(e instanceof Error ? e.message : "Failed to load your classrooms"));
    return () => { off = true; };
  }, []);
  if (error) return <ErrorNote message={error} />;
  if (!items) return <PageSkeleton rows={2} />;
  return (
    <div>
      <PageHeader eyebrow="Learning" title="Your classrooms" subtitle="Each school has its own classroom. Choose one to pick up where you left off." />
      <div className="grid gap-5 md:grid-cols-2">
        {ROOMS.map((r, i) => {
          const mine = items.filter((e) => e.course.wing === r.wing || (r.wing === "spiritual" && !e.course.wing));
          const open = mine.filter((e) => e.status === "active");
          const next = open.find((e) => !e.completed_at);
          return (
            <Reveal key={r.key} delay={i * 0.06}>
              <Link href={r.href} className={`${r.theme} arcane-card group block h-full p-6 sm:p-8`}>
                <p className="eyebrow mb-2"><r.icon size={14} aria-hidden /> {SCHOOL_NAME[r.key]}</p>
                <h2 className="font-display text-3xl font-semibold text-gilded">{r.key === "technology" ? "Technology classroom" : "Magick classroom"}</h2>
                <p className="mt-3 text-sm text-muted">
                  {mine.length === 0 ? "No courses yet. Step inside to see what is open." : `${open.length} course${open.length === 1 ? "" : "s"} open${mine.length > open.length ? `, ${mine.length - open.length} awaiting payment` : ""}.`}
                </p>
                {next && <p className="mt-2 text-sm text-foreground/90">Up next: {next.course.title} ({next.progress_percent}%)</p>}
                <span className="mt-5 inline-flex items-center gap-1.5 text-sm text-ember">Enter the classroom <ArrowRight size={14} aria-hidden /></span>
              </Link>
            </Reveal>
          );
        })}
      </div>
    </div>
  );
}
