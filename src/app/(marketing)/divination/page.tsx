import { Metadata } from "next";
import { Hash, Moon, Sparkles } from "lucide-react";
import Link from "next/link";
import { Testimonials } from "@/components/magic/testimonials";
import { Reveal } from "@/components/magic/reveal";
import { TarotSpread } from "@/components/magic/tarot-spread";
import { ComingSoonTag } from "@/components/coming-soon";
import { TarotSessions, TAROT_SESSIONS } from "@/components/tarot-sessions";
import { isBookable, loadBookableNames, loadServiceTerms } from "@/lib/services";

// Availability follows the Services tab in the admin; refresh the page data every minute.
export const revalidate = 60;

export const metadata: Metadata = {
  title: "Divination",
  description: "Private tarot, rune, I Ching and numerology readings: reflection and clarity, by appointment.",
};

const READINGS = [
  {
    icon: Moon,
    title: "Elder Futhark Runes",
    body: "The twenty-four runes of the Elder Futhark, cast and read within the Norse tradition.",
    duration: "45 minutes",
  },
  {
    icon: Sparkles,
    title: "I Ching Inquiry",
    body: "The sixty-four hexagrams of the Book of Changes: a philosophical companion for cycles and change.",
    duration: "60 minutes",
  },
  {
    icon: Moon,
    title: "Oracle Reading",
    body: "Contemporary oracle decks, read for intuitive guidance and symbolic insight.",
    duration: "45 minutes",
  },
  {
    icon: Hash,
    title: "Numerology Reading",
    body: "Your Life Path, name numbers and the year you are in, read together as a mirror. Share your birth name and date when you reserve, and your chart is prepared before we meet.",
    duration: "60 minutes",
    extra: { href: "/grimoire/numerology/calculator", label: "Find your numbers now" },
  },
];

const PREPARATION = [
  "An open mind",
  "A question, or an area of life you wish to reflect on (optional)",
  "A willingness to work with symbol and metaphor",
  "Trust in your own judgement",
];

export default async function DivinationPage() {
  const bookable = await loadBookableNames();
  const terms = await loadServiceTerms(TAROT_SESSIONS.map((t) => t.title));
  return (
    <div>
      <div className="mx-auto max-w-4xl px-6 py-16 md:py-28">
        <header className="mb-14 grid items-center gap-10 md:grid-cols-[1fr_17rem]">
          <div>
          <Reveal>
            <span className="eyebrow">
              <Moon size={14} /> Divination
            </span>
          </Reveal>
          <Reveal delay={0.08}>
            <h1 className="mt-4 mb-6 font-display text-5xl font-semibold leading-[1.05] sm:text-6xl">
              <span className="text-gilded">Divination</span>
            </h1>
          </Reveal>
          <Reveal delay={0.16}>
            <p className="max-w-2xl text-xl text-muted">
              Reflection and clarity, through the oldest instruments of inquiry.
            </p>
          </Reveal>
          </div>
          <Reveal delay={0.2} className="mx-auto w-64 sm:w-72 md:w-full"><TarotSpread /></Reveal>
        </header>

        <Reveal className="mb-14 space-y-6 text-lg text-muted">
          <p>
            Divination is not the prediction of a fixed future. It is a discipline of reflection: a mirror that helps you see where you stand, what is possible, and what you already know.
          </p>
          <p>
            Each tradition has its own symbolic language. Whether you arrive with a precise question or simply a sense that something is ready to be understood, we begin where you are.
          </p>
        </Reveal>

        <div className="divider-ornate mb-14" aria-hidden>
          <span>✦</span>
        </div>

        <TarotSessions bookable={bookable} terms={terms} href="/appointments#book" />

        <div className="mb-14 grid gap-6 md:grid-cols-2">
          {READINGS.map((r, i) => (
            <Reveal key={r.title} delay={(i % 2) * 0.1}>
              <div className="arcane-card flex h-full flex-col p-8">
                <r.icon className="mb-4 text-signal" size={30} />
                <h3 className="mb-3 font-display text-2xl font-semibold text-foreground">{r.title}</h3>
                <p className="mb-4 text-muted">{r.body}</p>
                {"extra" in r && r.extra ? (
                  <Link href={r.extra.href} className="mb-4 text-sm text-signal hover:text-bright">{r.extra.label} →</Link>
                ) : null}
                <p className="mb-6 text-sm text-muted">
                  <strong className="text-ember">Duration:</strong> {r.duration}
                  <br />
                  <strong className="text-ember">Format:</strong> Virtual or in-person
                </p>
                {isBookable(bookable, r.title) ? (
                  <Link
                    href="/appointments"
                    className="mt-auto inline-block font-medium text-signal transition-colors hover:text-bright"
                  >
                    Reserve a reading →
                  </Link>
                ) : (
                  <div className="mt-auto"><ComingSoonTag /></div>
                )}
              </div>
            </Reveal>
          ))}
        </div>

        <Reveal>
          <div className="arcane-card static relative overflow-hidden p-8 md:p-10">
            <div aria-hidden className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-wonder/25 blur-3xl glow-orb" />
            <span className="eyebrow mb-3">Signature session</span>
            <h3 className="mb-4 font-display text-3xl font-semibold text-gilded">The Three Paths</h3>
            <p className="mb-6 text-muted">
              Three traditions in a single, unhurried session: tarot, the runes and the I Ching, each offering a distinct view of the same question.
            </p>
            <p className="mb-8 text-muted">
              <strong className="text-ember">Includes:</strong> Tarot + Elder Futhark + I Ching
              <br />
              <strong className="text-ember">Duration:</strong> 90 minutes
              <br />
              <strong className="text-ember">Format:</strong> Virtual or in-person
            </p>
            {isBookable(bookable, "The Three Paths") ? (
              <Link href="/appointments" className="btn-gold">
                Reserve The Three Paths
              </Link>
            ) : (
              <ComingSoonTag />
            )}
          </div>
        </Reveal>

        <Reveal className="mt-16 border-t border-signal/15 pt-14">
          <h3 className="mb-4 font-display text-3xl font-semibold text-foreground">Preparation</h3>
          <p className="mb-6 text-lg text-muted">To make the most of our time, bring:</p>
          <ul className="space-y-3 text-lg text-muted">
            {PREPARATION.map((p) => (
              <li key={p} className="flex gap-3">
                <span className="flex-shrink-0 text-signal">✦</span>
                <span>{p}</span>
              </li>
            ))}
          </ul>
        </Reveal>
      </div>
      <Testimonials limit={3} title="In their words" />
    </div>
  );
}
