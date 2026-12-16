import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Compass,
  Cpu,
  Gamepad2,
  GraduationCap,
  MessagesSquare,
  Newspaper,
  Sparkles,
  Moon,
} from "lucide-react";
import { Reveal } from "@/components/magic/reveal";
import { CircuitSigil } from "@/components/magic/circuit-sigil";
import { TermOfTheDay } from "@/components/workshop/term-of-the-day";

export const metadata: Metadata = {
  title: "DreamWell School of Technology · tutoring, courses & explainers",
  description:
    "Plain-English AI tutoring, free beginner courses, a glossary of AI terms, articles and game-based activities from Shane Weickum.",
};

const PATHS = [
  {
    title: "I'm new to AI",
    text: "Start with the free beginner course: what AI actually is, how language models work, and how to use them well.",
    href: "/workshop/courses",
    cta: "See the courses",
  },
  {
    title: "I keep hearing the jargon",
    text: "Tokens, embeddings, RAG, agents. Look any term up and get a straight answer with an everyday example.",
    href: "/workshop/glossary",
    cta: "Open the glossary",
  },
  {
    title: "I want to build something",
    text: "Work through a project one-to-one, from the first idea to a working prototype, at your own pace.",
    href: "/workshop/tutoring",
    cta: "Explore tutoring",
  },
];

const PILLARS = [
  { icon: MessagesSquare, title: "Tutoring", href: "/workshop/tutoring", text: "One-to-one sessions online, shaped around your questions." },
  { icon: GraduationCap, title: "Courses", href: "/workshop/courses", text: "Structured, self-paced learning with progress and a certificate." },
  { icon: BookOpen, title: "Glossary", href: "/workshop/glossary", text: "AI lingo in plain English, searchable and cross-linked." },
  { icon: Newspaper, title: "Articles", href: "/workshop/articles", text: "Short explainers and how-tos on how AI really works." },
  { icon: Gamepad2, title: "Play & Learn", href: "/workshop/play", text: "Learn to prompt and chat with an LLM by playing games you love." },
];

const PRINCIPLES = [
  { title: "Start from the words", text: "Most of the confusion in AI is vocabulary. Once the lingo makes sense, the ideas follow." },
  { title: "Concepts before tools", text: "Tools change quickly; the ideas underneath them last. We learn the ideas first." },
  { title: "Honest about the limits", text: "AI is useful and fallible. You'll learn what it does well, where it fails, and how to check it." },
];

export default function WorkshopHome() {
  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden px-6 pb-20 pt-20 md:pb-32 md:pt-32">
        <CircuitSigil className="absolute left-1/2 top-1/2 aspect-square w-[min(95vw,680px)] -translate-x-1/2 -translate-y-1/2 text-signal opacity-40" />
        <div className="relative mx-auto max-w-3xl text-center">
          <Reveal>
            <div className="eyebrow mb-8 rounded-full border border-signal/30 bg-signal/5 px-4 py-2">
              <Cpu size={14} aria-hidden /> DreamWell Technology
            </div>
          </Reveal>
          <Reveal delay={0.1}>
            <h1 className="text-gilded mb-6 break-words text-4xl font-semibold leading-[1.05] sm:text-5xl md:text-7xl">
              <span className="block">Making AI</span>
              <span className="block">make sense</span>
            </h1>
          </Reveal>
          <Reveal delay={0.2}>
            <p className="mx-auto mb-10 max-w-2xl text-lg leading-relaxed text-muted md:text-xl">
              Tutoring, courses and plain-English explainers for understanding AI, learning its lingo, and building with
              it, whether you&apos;re starting from zero or already writing code.
            </p>
          </Reveal>
          <Reveal delay={0.3}>
            <div className="flex flex-col justify-center gap-4 sm:flex-row">
              <Link href="/appointments?wing=tech" className="btn-gold">
                <Sparkles size={18} aria-hidden /> Book a session
              </Link>
              <Link href="/workshop/glossary" className="btn-ghost">
                <BookOpen size={18} aria-hidden /> Explore the glossary
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Where to begin */}
      <section className="px-6 py-14 md:py-20">
        <div className="mx-auto max-w-6xl">
          <Reveal>
            <div className="mb-10 text-center">
              <p className="eyebrow mb-3 justify-center"><Compass size={14} aria-hidden /> Where to begin</p>
              <h2 className="text-3xl font-semibold text-foreground md:text-4xl">Pick the one that sounds like you</h2>
            </div>
          </Reveal>
          <div className="grid gap-6 md:grid-cols-3">
            {PATHS.map((p, i) => (
              <Reveal key={p.title} delay={i * 0.08}>
                <Link href={p.href} className="arcane-card group flex h-full flex-col p-7">
                  <h3 className="mb-3 text-2xl font-semibold text-foreground">{p.title}</h3>
                  <p className="mb-6 flex-1 leading-relaxed text-muted">{p.text}</p>
                  <span className="inline-flex items-center gap-2 text-sm text-signal transition-colors group-hover:text-bright">
                    {p.cta} <ArrowRight size={15} aria-hidden />
                  </span>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Term of the day (renders nothing if the glossary is empty) */}
      <section className="px-6 pb-6">
        <div className="mx-auto max-w-3xl">
          <TermOfTheDay />
        </div>
      </section>

      {/* Everything here */}
      <section className="px-6 py-14 md:py-20">
        <div className="mx-auto max-w-6xl">
          <Reveal>
            <h2 className="mb-10 text-center text-3xl font-semibold text-foreground md:text-4xl">Everything in the School of Technology</h2>
          </Reveal>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
            {PILLARS.map(({ icon: Icon, title, href, text }, i) => (
              <Reveal key={title} delay={i * 0.06}>
                <Link href={href} className="arcane-card group flex h-full flex-col p-6">
                  <Icon size={24} className="mb-4 text-signal" aria-hidden />
                  <h3 className="mb-2 text-xl font-semibold text-foreground">{title}</h3>
                  <p className="text-sm leading-relaxed text-muted">{text}</p>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* How I teach */}
      <section className="px-6 py-14 md:py-20">
        <div className="mx-auto max-w-5xl">
          <Reveal>
            <div className="mb-10 text-center">
              <p className="eyebrow mb-3 justify-center">How I teach</p>
              <h2 className="text-3xl font-semibold text-foreground md:text-4xl">Clear, calm and practical</h2>
            </div>
          </Reveal>
          <div className="grid gap-6 md:grid-cols-3">
            {PRINCIPLES.map((p, i) => (
              <Reveal key={p.title} delay={i * 0.08}>
                <div className="h-full rounded-2xl border border-signal/20 bg-surface/50 p-6">
                  <h3 className="mb-2 text-xl font-semibold text-gilded">{p.title}</h3>
                  <p className="leading-relaxed text-muted">{p.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Closing */}
      <section className="px-6 pb-8 pt-10">
        <Reveal>
          <div className="mx-auto max-w-3xl rounded-3xl border border-signal/25 bg-surface/50 p-10 text-center md:p-14">
            <h2 className="mb-4 text-3xl font-semibold text-gilded md:text-4xl">Ready when you are</h2>
            <p className="mx-auto mb-8 max-w-xl text-muted">
              Take a free course at your own pace, or book a session and bring your questions.
            </p>
            <div className="flex flex-col justify-center gap-4 sm:flex-row">
              <Link href="/workshop/courses" className="btn-gold">
                <GraduationCap size={18} aria-hidden /> Start a free course
              </Link>
              <Link href="/workshop/tutoring" className="btn-ghost">
                <MessagesSquare size={18} aria-hidden /> About tutoring
              </Link>
            </div>
            <p className="mt-8 text-sm text-faint">
              Curious about the other side?{" "}
              <Link href="/home" className="inline-flex items-center gap-1 text-signal underline underline-offset-4 hover:text-bright">
                <Moon size={13} aria-hidden /> Visit the spiritual wing
              </Link>
            </p>
          </div>
        </Reveal>
      </section>
    </div>
  );
}
