import Link from "next/link";
import { ArrowRight, BookOpen, Flame, Moon, Sparkles } from "lucide-react";
import { Reveal } from "@/components/magic/reveal";
import { Sigil } from "@/components/magic/sigil";
import { DailyReflection } from "@/components/home/daily-reflection";
import { Testimonials } from "@/components/magic/testimonials";

const PILLARS = [
  {
    icon: Moon,
    title: "Divination",
    href: "/divination",
    text: "Tarot, Elder Futhark runes, I Ching and oracle readings to reflect on your path and gain clarity.",
  },
  {
    icon: Flame,
    title: "Energy Cleansing",
    href: "/cleansing",
    text: "Ceremonies to clear, protect and prepare people and spaces for new chapters of life.",
  },
  {
    icon: BookOpen,
    title: "The DreamWell School",
    href: "/dreamwell",
    text: "Courses in divination, ritual and spiritual philosophy for the practitioner in you.",
  },
];

/** The spiritual home page: served at "/" (behind the entrance) while the Workshop is hidden, else at /home. */
export function HomeContent() {
  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden px-6 pb-24 pt-20 md:pb-36 md:pt-32">
        <Sigil className="absolute left-1/2 top-1/2 aspect-square w-[min(95vw,680px)] -translate-x-1/2 -translate-y-1/2 text-signal opacity-40" />

        <div className="relative mx-auto max-w-3xl text-center">
          <Reveal>
            <div className="eyebrow mb-8 rounded-full border border-signal/30 bg-signal/5 px-4 py-2">
              <Sparkles size={14} aria-hidden />
              Welcome, seeker
            </div>
          </Reveal>

          <Reveal delay={0.1}>
            <h1 className="text-gilded mb-6 break-words text-4xl font-semibold leading-[1.05] sm:text-5xl md:text-7xl">
              <span className="block">Ancient Wisdom,</span>
              <span className="block">Modern Understanding</span>
            </h1>
          </Reveal>

          <Reveal delay={0.2}>
            <p className="mx-auto mb-10 max-w-2xl text-lg leading-relaxed text-muted md:text-xl">
              I am here to help you discover the wisdom within yourself, illuminate the possibilities before you, and
              empower you to walk your own path.
            </p>
          </Reveal>

          <Reveal delay={0.3}>
            <div className="flex flex-col justify-center gap-4 sm:flex-row">
              <Link href="/appointments" className="btn-gold">
                <Sparkles size={18} />
                Book a Session
              </Link>
              <Link href="/divination" className="btn-ghost">
                <Moon size={18} />
                Explore Divination
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Pillars */}
      <section className="px-6 py-16 md:py-24">
        <div className="mx-auto max-w-6xl">
          <Reveal>
            <p className="eyebrow mb-3 justify-center">The Practice</p>
            <h2 className="mb-14 text-center text-4xl font-semibold text-foreground md:text-5xl">Three Pillars</h2>
          </Reveal>

          <div className="grid gap-6 md:grid-cols-3">
            {PILLARS.map(({ icon: Icon, title, href, text }, i) => (
              <Reveal key={title} delay={i * 0.08}>
                <Link href={href} className="arcane-card group flex h-full flex-col p-8">
                  <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-full border border-signal/40 bg-signal/10 text-signal transition-all duration-500 group-hover:scale-110 group-hover:shadow-[0_0_24px_rgb(var(--signal-rgb)/0.5)]">
                    <Icon size={22} />
                  </div>
                  <h3 className="mb-3 text-2xl font-semibold text-foreground">{title}</h3>
                  <p className="mb-6 flex-1 text-muted">{text}</p>
                  <span className="inline-flex items-center gap-2 text-sm text-signal transition-all group-hover:gap-3 group-hover:text-bright">
                    Learn more <ArrowRight size={16} />
                  </span>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Daily reflection */}
      <section className="px-6 py-16 md:py-24">
        <div className="mx-auto max-w-4xl">
          <Reveal>
            <div className="divider-ornate mb-10" aria-hidden>
              <span>✦</span>
            </div>
            <h2 className="mb-4 text-center text-4xl font-semibold text-foreground md:text-5xl">Daily Reflection</h2>
            <p className="mx-auto mb-14 max-w-2xl text-center text-lg text-muted">
              Begin the day with a single image to reflect on. Turn over today&rsquo;s card and rune. They stay the same
              until midnight.
            </p>
          </Reveal>
          <DailyReflection />
        </div>
      </section>

      <Testimonials />

      {/* Grimoire preview */}
      <section className="px-6 py-16 md:py-24">
        <div className="mx-auto max-w-4xl">
          <Reveal>
            <div className="arcane-card static relative overflow-hidden px-6 py-14 text-center md:px-12">
              <div className="pointer-events-none absolute -top-24 left-1/2 h-64 w-64 -translate-x-1/2 rounded-full bg-wonder/25 blur-3xl" />
              <BookOpen size={40} className="relative mx-auto mb-5 text-signal" />
              <h2 className="relative mb-4 text-3xl font-semibold text-foreground md:text-4xl">The Grimoire</h2>
              <p className="relative mx-auto mb-8 max-w-2xl text-muted">
                A growing library of the symbols behind the readings: the Major Arcana, the Elder Futhark runes, the
                I Ching and numerology, with reflections to carry into your own practice.
              </p>
              <div className="relative flex flex-wrap justify-center gap-3">
                <Link href="/grimoire" className="btn-ghost">
                  Enter the Grimoire <ArrowRight size={16} />
                </Link>
                <Link href="/grimoire/numerology/calculator" className="btn-ghost">
                  Find your numbers
                </Link>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Final CTA */}
      <section className="px-6 pb-8 pt-16 md:pt-24">
        <div className="mx-auto max-w-3xl text-center">
          <Reveal>
            <h2 className="text-gilded mb-5 text-4xl font-semibold md:text-5xl">Ready for Your Journey?</h2>
            <p className="mx-auto mb-10 max-w-xl text-lg text-muted">
              Book a session, step into the Grimoire, or read more about my approach to spiritual guidance.
            </p>
            <div className="flex flex-col justify-center gap-4 sm:flex-row">
              <Link href="/appointments" className="btn-gold">
                <Sparkles size={18} />
                Book a Session
              </Link>
              <Link href="/journey" className="btn-ghost">
                My Journey
              </Link>
            </div>
            <p className="mt-14 text-sm text-faint">
              Integrity matters to me.{" "}
              <Link href="/ethics" className="text-signal underline-offset-4 hover:text-bright hover:underline">
                Read my Code of Ethics
              </Link>
            </p>
          </Reveal>
        </div>
      </section>
    </div>
  );
}
