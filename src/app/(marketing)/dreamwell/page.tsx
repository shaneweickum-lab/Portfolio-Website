import { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Users, BookOpen } from "lucide-react";
import { Reveal } from "@/components/magic/reveal";

export const metadata: Metadata = {
  title: "The DreamWell School of Magick | ShaneWeickum.com",
  description: "An immersive spiritual academy exploring divination, ritual, consciousness, and ancient wisdom traditions.",
};

const DEPARTMENTS = [
  "Department of Divination",
  "Department of Energy & Ritual",
  "Department of Crystal Studies",
  "Department of Botanical Magick",
  "Department of Ancient Wisdom",
  "Department of Consciousness Studies",
  "Department of Magickal Ethics",
];

const PATH = [
  { name: "Seeker", note: "Introductory courses and explorations" },
  { name: "Apprentice", note: "Foundational courses with assignments" },
  { name: "Adept", note: "Advanced coursework and practice" },
  { name: "Practitioner", note: "Mastery and teaching (future)" },
];

export default function DreamwellPage() {
  return (
    <div>
      <div className="mx-auto max-w-4xl px-6 py-16 md:py-28">
        <header className="mb-14">
          <Reveal>
            <span className="eyebrow">
              <Users size={14} /> Academy & Learning
            </span>
          </Reveal>
          <Reveal delay={0.08}>
            <h1 className="mt-4 mb-6 font-display text-5xl font-semibold leading-[1.05] sm:text-6xl">
              The DreamWell School of <span className="text-gilded">Magick</span>
            </h1>
          </Reveal>
          <Reveal delay={0.16}>
            <p className="max-w-2xl text-xl text-muted">
              An immersive spiritual academy for learning ancient traditions and developing your own practice.
            </p>
          </Reveal>
        </header>

        <Reveal className="mb-14 space-y-6 text-lg text-muted">
          <p>
            The DreamWell School of Magick is an educational platform inspired by historical schools of wisdom, ancient libraries, and academies of spiritual learning. We explore divination traditions, ritual practices, crystal wisdom, botanical knowledge, consciousness studies, and the ethical foundations of spiritual work.
          </p>
          <p>
            Learning at DreamWell is not about claims of supernatural power or initiation into secret societies. It&apos;s about honest study, genuine practice, intellectual curiosity, and personal spiritual development—grounded in research and respect for the traditions we explore.
          </p>
        </Reveal>

        <Reveal className="mb-14">
          <div className="arcane-card static relative overflow-hidden p-10 text-center md:p-14">
            <div aria-hidden className="pointer-events-none absolute left-1/2 top-0 h-48 w-72 -translate-x-1/2 rounded-full bg-wonder/30 blur-3xl glow-orb" />
            <BookOpen size={44} className="relative mx-auto mb-4 text-signal" style={{ animation: "float 6s ease-in-out infinite" }} />
            <h3 className="relative mb-4 font-display text-3xl font-semibold text-gilded">The First Course Is Open</h3>
            <p className="relative mx-auto max-w-2xl text-lg text-muted">
              <em>Foundations of Divination</em> is free to enrol in: six lessons on tarot, runes and the I Ching, with a
              reflection prompt in each and a certificate when you finish.
            </p>
            <Link href="/academy" className="btn-gold relative mt-8">
              View the course <ArrowRight size={16} />
            </Link>
          </div>
        </Reveal>

        <div className="grid gap-6 md:grid-cols-2">
          <Reveal>
            <div className="arcane-card static h-full p-8">
              <h3 className="mb-5 font-display text-2xl font-semibold text-foreground">Planned Departments</h3>
              <ul className="space-y-3 text-muted">
                {DEPARTMENTS.map((d) => (
                  <li key={d} className="flex gap-3">
                    <span className="flex-shrink-0 text-signal">◆</span>
                    <span>{d}</span>
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>

          <Reveal delay={0.1}>
            <div className="arcane-card static h-full p-8">
              <h3 className="mb-5 font-display text-2xl font-semibold text-foreground">Learning Path</h3>
              <ol className="relative space-y-5 border-l border-signal/30 pl-6">
                {PATH.map((p, i) => (
                  <li key={p.name} className="relative">
                    <span
                      aria-hidden
                      className="absolute -left-[1.95rem] top-1.5 h-2.5 w-2.5 rounded-full bg-signal shadow-[0_0_12px_rgb(var(--signal-rgb)/0.9)]"
                      style={{ opacity: 1 - i * 0.18 }}
                    />
                    <p className="mb-0.5 font-display text-lg font-semibold text-foreground">{p.name}</p>
                    <p className="text-sm text-muted">{p.note}</p>
                  </li>
                ))}
              </ol>
            </div>
          </Reveal>
        </div>
      </div>
    </div>
  );
}
