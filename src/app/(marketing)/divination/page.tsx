import { Metadata } from "next";
import { Hash, Moon, Sparkles } from "lucide-react";
import Link from "next/link";
import { Testimonials } from "@/components/magic/testimonials";
import { Reveal } from "@/components/magic/reveal";
import { TarotSpread } from "@/components/magic/tarot-spread";
import { ComingSoonTag } from "@/components/coming-soon";
import { isBookable, loadBookableNames } from "@/lib/services";

// Availability follows the Services tab in the admin; refresh the page data every minute.
export const revalidate = 60;

export const metadata: Metadata = {
  title: "Divination Services",
  description: "Tarot, runes, I Ching, and oracle readings for reflection and spiritual insight.",
};

const READINGS = [
  {
    icon: Sparkles,
    title: "Tarot Reading",
    body: "A 78-card system exploring the full spectrum of human experience, from daily challenges to profound spiritual questions.",
    duration: "45 minutes",
  },
  {
    icon: Moon,
    title: "Elder Futhark Runes",
    body: "Twenty-four ancient runes, each carrying profound wisdom rooted in Norse tradition and modern spiritual practice.",
    duration: "45 minutes",
  },
  {
    icon: Sparkles,
    title: "I Ching Inquiry",
    body: "The 64 hexagrams of the Book of Changes, offering philosophical guidance on natural cycles and transformation.",
    duration: "60 minutes",
  },
  {
    icon: Moon,
    title: "Oracle Reading",
    body: "Contemporary oracle decks offering intuitive guidance, symbolic interpretation, and spiritual affirmation.",
    duration: "45 minutes",
  },
  {
    icon: Hash,
    title: "Numerology Reading",
    body: "Your Life Path, name numbers and the year you are in, read together as a mirror. Share your birth name and date when you book and your chart is prepared before we meet.",
    duration: "60 minutes",
    extra: { href: "/grimoire/numerology/calculator", label: "Find your numbers now" },
  },
];

const PREPARATION = [
  "An open mind and genuine curiosity",
  "A specific question or area of reflection (optional but helpful)",
  "Willingness to explore symbolism and metaphor",
  "Trust in your own intuition and wisdom",
];

export default async function DivinationPage() {
  const bookable = await loadBookableNames();
  return (
    <div>
      <div className="mx-auto max-w-4xl px-6 py-16 md:py-28">
        <header className="mb-14 grid items-center gap-10 md:grid-cols-[1fr_17rem]">
          <div>
          <Reveal>
            <span className="eyebrow">
              <Moon size={14} /> Spiritual Services
            </span>
          </Reveal>
          <Reveal delay={0.08}>
            <h1 className="mt-4 mb-6 font-display text-5xl font-semibold leading-[1.05] sm:text-6xl">
              <span className="text-gilded">Divination</span> Services
            </h1>
          </Reveal>
          <Reveal delay={0.16}>
            <p className="max-w-2xl text-xl text-muted">
              Reflection, insight, and clarity through ancient traditions of divination.
            </p>
          </Reveal>
          </div>
          <Reveal delay={0.2} className="mx-auto w-64 sm:w-72 md:w-full"><TarotSpread /></Reveal>
        </header>

        <Reveal className="mb-14 space-y-6 text-lg text-muted">
          <p>
            Divination is not about predicting a fixed future. Rather, it&apos;s a tool for self-reflection—a mirror that helps you understand your current situation, see the possibilities before you, and recognize your own wisdom.
          </p>
          <p>
            Each tradition offers a unique symbolic language and framework for inquiry. Whether you&apos;re seeking clarity on a specific question or simply exploring your path, divination can illuminate what you already know but haven&apos;t yet seen.
          </p>
        </Reveal>

        <div className="divider-ornate mb-14" aria-hidden>
          <span>✦</span>
        </div>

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
                    Book a reading →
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
            <span className="eyebrow mb-3">Signature</span>
            <h3 className="mb-4 font-display text-3xl font-semibold text-gilded">The Three Paths</h3>
            <p className="mb-6 text-muted">
              A signature experience combining three divination traditions in one session—each offering a distinct perspective on your question or area of reflection.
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
                <Sparkles size={16} /> Explore Three Paths
              </Link>
            ) : (
              <ComingSoonTag />
            )}
          </div>
        </Reveal>

        <Reveal className="mt-16 border-t border-signal/15 pt-14">
          <h3 className="mb-4 font-display text-3xl font-semibold text-foreground">Preparation</h3>
          <p className="mb-6 text-lg text-muted">For the most meaningful reading, come with:</p>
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
      <Testimonials limit={3} title="What seekers say" />
    </div>
  );
}
