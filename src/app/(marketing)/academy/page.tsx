import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, GraduationCap } from "lucide-react";
import { Reveal } from "@/components/magic/reveal";
import { Sigil } from "@/components/magic/sigil";

export const metadata: Metadata = {
  title: "DreamWell School",
  description: "Courses in divination, ritual and spiritual philosophy are on their way.",
};

export default function AcademyPage() {
  return (
    <section className="relative overflow-hidden px-6 pb-24 pt-20 md:pt-32">
      <Sigil className="absolute left-1/2 top-1/2 aspect-square w-[min(95vw,620px)] -translate-x-1/2 -translate-y-1/2 text-signal opacity-30" />
      <div className="relative mx-auto max-w-2xl text-center">
        <Reveal>
          <GraduationCap size={44} className="mx-auto mb-6 text-signal drop-shadow-[0_0_14px_rgba(197,163,99,0.6)]" />
          <p className="eyebrow mb-4 justify-center">Opening soon</p>
          <h1 className="text-gilded mb-6 break-words text-4xl font-semibold sm:text-5xl md:text-7xl">DreamWell School</h1>
          <p className="mx-auto mb-10 max-w-xl text-lg leading-relaxed text-muted">
            Courses in tarot, ritual and spiritual philosophy are being prepared. Until the doors open, the Grimoire is
            yours to explore.
          </p>
          <div className="flex flex-col justify-center gap-4 sm:flex-row">
            <Link href="/grimoire" className="btn-gold">
              Explore the Grimoire <ArrowRight size={16} />
            </Link>
            <Link href="/dreamwell" className="btn-ghost">
              About the School
            </Link>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
