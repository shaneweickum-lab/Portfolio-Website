import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { WORKSHOP_ENABLED } from "@/lib/features";
import { ArrowRight, BookOpen, Cpu, GraduationCap, Library, MessagesSquare, Moon, Sparkles, Flame, Wand2 } from "lucide-react";
import { Reveal } from "@/components/magic/reveal";
import { Sigil } from "@/components/magic/sigil";
import { CircuitSigil } from "@/components/magic/circuit-sigil";

export const metadata: Metadata = {
  title: "Shane Weickum | Spiritual Guidance & AI Teaching",
  description:
    "Two ways in: spiritual wisdom and guidance (tarot, runes, I Ching, energy cleansing) and The Workshop (AI tutoring, courses and plain-English explainers).",
};

const SPIRITUAL = [
  { icon: Moon, text: "Tarot, runes, I Ching & oracle readings" },
  { icon: Flame, text: "Energy cleansing for people and spaces" },
  { icon: Library, text: "The Grimoire reference library" },
  { icon: GraduationCap, text: "DreamWell School courses" },
];

const WORKSHOP = [
  { icon: MessagesSquare, text: "One-to-one AI tutoring" },
  { icon: BookOpen, text: "A plain-English AI glossary" },
  { icon: GraduationCap, text: "Free beginner AI courses" },
  { icon: Wand2, text: "Articles and projects" },
];

export default function Gateway() {
  // Workshop hidden: the front door is the spiritual home.
  if (!WORKSHOP_ENABLED) redirect("/home");
  return (
    <div className="px-6 pb-20 pt-16 md:pt-24">
      <div className="mx-auto max-w-6xl">
        <Reveal>
          <div className="mx-auto mb-14 max-w-2xl text-center md:mb-20">
            <p className="eyebrow mb-5 justify-center">
              <Sparkles size={14} aria-hidden /> Shane Weickum
            </p>
            <h1 className="text-gilded mb-5 text-5xl font-semibold leading-[1.05] sm:text-6xl md:text-7xl">Two ways in</h1>
            <p className="text-lg leading-relaxed text-muted md:text-xl">
              One curious mind, two paths of understanding. Choose the door that calls to you; both open into the same
              place, with one account and one way to book.
            </p>
          </div>
        </Reveal>

        <div className="grid gap-6 md:grid-cols-2 md:gap-8">
          <Reveal delay={0.05}>
            <Link
              href="/home"
              className="arcane-card group relative flex h-full flex-col overflow-hidden p-8 md:p-10"
              aria-label="Enter the spiritual wing"
            >
              <Sigil className="absolute -right-24 -top-24 h-72 w-72 text-signal opacity-25 transition-opacity duration-700 group-hover:opacity-45" />
              <div className="relative flex flex-1 flex-col">
                <p className="eyebrow mb-3">
                  <Moon size={14} aria-hidden /> The spiritual path
                </p>
                <h2 className="mb-3 text-4xl font-semibold text-gilded md:text-5xl">Ancient wisdom, modern understanding</h2>
                <p className="mb-7 leading-relaxed text-muted">
                  Readings, ceremonies and teaching for reflection, clarity and a path that&apos;s truly your own.
                </p>
                <ul className="mb-8 space-y-3">
                  {SPIRITUAL.map(({ icon: Icon, text }) => (
                    <li key={text} className="flex items-center gap-3 text-sm text-foreground/90">
                      <Icon size={16} className="shrink-0 text-signal" aria-hidden /> {text}
                    </li>
                  ))}
                </ul>
                <span className="btn-gold mt-auto self-start">
                  Enter the spiritual wing <ArrowRight size={16} aria-hidden />
                </span>
              </div>
            </Link>
          </Reveal>

          <Reveal delay={0.15}>
            <Link
              href="/workshop"
              className="theme-workshop arcane-card group relative flex h-full flex-col overflow-hidden p-8 md:p-10"
              aria-label="Enter the Workshop"
            >
              <CircuitSigil className="absolute -right-24 -top-24 h-72 w-72 text-signal opacity-25 transition-opacity duration-700 group-hover:opacity-45" />
              <div className="relative flex flex-1 flex-col">
                <p className="eyebrow mb-3" style={{ fontFamily: "var(--font-mono)", letterSpacing: "0.18em" }}>
                  <Cpu size={14} aria-hidden /> The Workshop
                </p>
                <h2 className="mb-3 text-4xl font-semibold text-gilded md:text-5xl">Making AI make sense</h2>
                <p className="mb-7 leading-relaxed text-muted">
                  Tutoring, courses and plain-English explainers for understanding AI, its lingo, and how to build with it.
                </p>
                <ul className="mb-8 space-y-3">
                  {WORKSHOP.map(({ icon: Icon, text }) => (
                    <li key={text} className="flex items-center gap-3 text-sm text-foreground/90">
                      <Icon size={16} className="shrink-0 text-signal" aria-hidden /> {text}
                    </li>
                  ))}
                </ul>
                <span className="btn-gold mt-auto self-start">
                  Enter the Workshop <ArrowRight size={16} aria-hidden />
                </span>
              </div>
            </Link>
          </Reveal>
        </div>

        <Reveal delay={0.1}>
          <p className="mx-auto mt-14 max-w-xl text-center text-sm text-faint">
            Already have an account?{" "}
            <Link href="/client/login" className="text-signal underline underline-offset-4 hover:text-bright">
              Sign in
            </Link>
            {" · "}
            <Link href="/appointments" className="text-signal underline underline-offset-4 hover:text-bright">
              Book a session
            </Link>
          </p>
        </Reveal>
      </div>
    </div>
  );
}
