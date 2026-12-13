import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Reveal } from "@/components/magic/reveal";
import { Sigil } from "@/components/magic/sigil";
import { DailyReflection } from "@/components/home/daily-reflection";
import { Testimonials } from "@/components/magic/testimonials";

const PRACTICE = [
  {
    numeral: "I",
    title: "Divination",
    href: "/divination",
    text: "Tarot, the Elder Futhark, the I Ching and numerology: a private conversation with the oldest instruments of reflection.",
  },
  {
    numeral: "II",
    title: "Energy Cleansing",
    href: "/cleansing",
    text: "Ceremony to clear, protect and prepare people and spaces for what comes next.",
  },
  {
    numeral: "III",
    title: "The DreamWell School",
    href: "/dreamwell",
    text: "Unhurried study in divination, ritual and spiritual philosophy, for the practitioner in you.",
  },
];

/** The spiritual home page: served at "/" (behind the entrance) while the Workshop is hidden, else at /home. */
export function HomeContent() {
  return (
    <div>
      {/* Hero */}
      <section className="relative flex min-h-[calc(100svh-5rem)] items-center justify-center overflow-hidden px-6 py-24">
        <Sigil className="absolute left-1/2 top-1/2 aspect-square w-[min(120vw,860px)] -translate-x-1/2 -translate-y-1/2 text-signal opacity-[0.11]" />

        <div className="relative mx-auto max-w-4xl text-center">
          <Reveal>
            <p className="eyebrow mb-10 justify-center">Private readings &nbsp;·&nbsp; Ceremony &nbsp;·&nbsp; Study</p>
          </Reveal>

          <Reveal delay={0.1}>
            <h1 className="mb-10 text-[2.3rem] leading-[1.06] sm:text-6xl md:text-8xl">
              <span className="block text-foreground">Ancient Wisdom,</span>
              <span className="text-gilded block italic">Modern Understanding</span>
            </h1>
          </Reveal>

          <Reveal delay={0.2}>
            <div className="mx-auto mb-12 h-px w-16 bg-signal/50" aria-hidden />
            <p className="mx-auto mb-14 max-w-xl text-base leading-[1.9] text-muted md:text-lg">
              Considered guidance for the questions that matter most, offered with care and complete discretion.
            </p>
          </Reveal>

          <Reveal delay={0.3}>
            <div className="flex flex-col items-center justify-center gap-4 sm:flex-row">
              <Link href="/appointments" className="btn-gold">
                Reserve a session
              </Link>
              <Link href="#practice" className="btn-ghost">
                The practice
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      {/* The practice */}
      <section id="practice" className="scroll-mt-20 px-6 py-24 md:py-40">
        <div className="mx-auto max-w-6xl">
          <Reveal>
            <p className="eyebrow mb-6">The Practice</p>
            <h2 className="mb-20 max-w-2xl text-4xl leading-tight text-foreground md:text-6xl">
              Three disciplines, <span className="italic text-signal">one quiet purpose.</span>
            </h2>
          </Reveal>

          <ul className="border-t border-signal/20">
            {PRACTICE.map(({ numeral, title, href, text }, i) => (
              <Reveal key={title} as="li" delay={i * 0.08} className="border-b border-signal/20">
                <Link
                  href={href}
                  className="group grid items-baseline gap-4 py-10 md:grid-cols-[5rem_minmax(0,1.1fr)_minmax(0,1.6fr)_2rem] md:gap-10 md:py-14"
                >
                  <span className="font-display text-xl italic text-signal/70">{numeral}</span>
                  <h3 className="font-display text-3xl font-normal text-foreground transition-colors duration-500 group-hover:text-bright md:text-4xl">
                    {title}
                  </h3>
                  <p className="max-w-md text-muted">{text}</p>
                  <ArrowRight size={20} className="hidden text-signal/50 transition-all duration-500 group-hover:translate-x-1 group-hover:text-bright md:block" aria-hidden />
                </Link>
              </Reveal>
            ))}
          </ul>
        </div>
      </section>

      {/* Daily reflection */}
      <section className="px-6 py-24 md:py-40">
        <div className="mx-auto max-w-4xl">
          <Reveal className="text-center">
            <p className="eyebrow mb-6 justify-center">Each Day</p>
            <h2 className="mb-6 text-center text-4xl text-foreground md:text-6xl">Daily Reflection</h2>
            <p className="mx-auto mb-20 max-w-xl text-center text-muted">
              A single image to reflect on as the day begins. Turn over today&rsquo;s card and rune; they hold until midnight.
            </p>
          </Reveal>
          <DailyReflection />
        </div>
      </section>

      <Testimonials />

      {/* Grimoire */}
      <section className="px-6 py-24 md:py-40">
        <Reveal className="mx-auto max-w-3xl border-y border-signal/20 py-20 text-center md:py-28">
          <p className="eyebrow mb-6 justify-center">The Grimoire</p>
          <h2 className="mb-6 text-4xl text-foreground md:text-5xl">A library of symbols</h2>
          <p className="mx-auto mb-12 max-w-xl text-muted">
            The Major Arcana, the Elder Futhark, the I Ching and numerology, written to be read slowly and returned to.
          </p>
          <div className="flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Link href="/grimoire" className="btn-ghost">
              Enter the Grimoire
            </Link>
            <Link href="/grimoire/numerology/calculator" className="btn-ghost">
              Find your numbers
            </Link>
          </div>
        </Reveal>
      </section>

      {/* Final CTA */}
      <section className="px-6 pb-8 pt-12 md:pt-24">
        <div className="mx-auto max-w-3xl text-center">
          <Reveal>
            <h2 className="mb-8 text-5xl leading-[1.05] md:text-7xl">
              <span className="text-gilded italic">Begin when you are ready.</span>
            </h2>
            <p className="mx-auto mb-14 max-w-md text-muted">
              Sessions are held privately and by appointment, in person or from wherever you are.
            </p>
            <div className="flex flex-col items-center justify-center gap-4 sm:flex-row">
              <Link href="/appointments" className="btn-gold">
                Reserve a session
              </Link>
              <Link href="/journey" className="btn-ghost">
                My journey
              </Link>
            </div>
            <p className="mt-20 text-sm text-faint">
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
