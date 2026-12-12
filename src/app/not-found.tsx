import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen, CalendarDays, Moon } from "lucide-react";
import { Sigil } from "@/components/magic/sigil";
import { HOME_PATH } from "@/lib/features";

export const metadata: Metadata = { title: "Lost in the mist" };

export default function NotFound() {
  return (
    <section className="relative overflow-hidden px-6 py-24 md:py-32">
      <Sigil className="pointer-events-none absolute left-1/2 top-1/2 aspect-square w-[min(90vw,560px)] -translate-x-1/2 -translate-y-1/2 text-signal opacity-25" />
      <div className="relative mx-auto max-w-xl text-center">
        <p className="eyebrow mb-4 justify-center">✦ 404 ✦</p>
        <h1 className="text-gilded mb-5 text-5xl font-semibold leading-tight md:text-6xl">Lost in the mist</h1>
        <p className="mb-10 text-lg text-muted">
          The path you followed fades here. Perhaps it moved, or was never written. Let one of these lead you back.
        </p>
        <div className="flex flex-col justify-center gap-3 sm:flex-row">
          <Link href={HOME_PATH} className="btn-gold"><Moon size={17} aria-hidden /> Return home</Link>
          <Link href="/appointments" className="btn-ghost"><CalendarDays size={17} aria-hidden /> Book a session</Link>
          <Link href="/grimoire" className="btn-ghost"><BookOpen size={17} aria-hidden /> The Grimoire</Link>
        </div>
      </div>
    </section>
  );
}
