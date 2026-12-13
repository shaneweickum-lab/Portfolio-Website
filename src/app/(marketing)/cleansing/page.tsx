import { Metadata } from "next";
import { Heart, Flame } from "lucide-react";
import Link from "next/link";
import { Testimonials } from "@/components/magic/testimonials";
import { Reveal } from "@/components/magic/reveal";
import { RitualBowl } from "@/components/magic/ritual-bowl";
import { ComingSoonTag } from "@/components/coming-soon";
import { isBookable, loadBookableNames } from "@/lib/services";

// Availability follows the Services tab in the admin; refresh the page data every minute.
export const revalidate = 60;

export const metadata: Metadata = {
  title: "Energy Cleansing",
  description: "Private ceremony to clear and prepare people and spaces for new chapters.",
};

const SERVICES = [
  {
    title: "Personal Cleansing",
    body: "A focused, private ceremony to clear what you are carrying and return you to clarity and intention.",
    cta: "Request a session →",
  },
  {
    title: "Residential Cleansing",
    body: "A complete ceremony for your home, shaped to the space and to your own preferences.",
    cta: "Request a session →",
  },
  {
    title: "Business Cleansing",
    body: "A dedicated ceremony for offices, studios and commercial spaces.",
    cta: "Request a session →",
  },
  {
    title: "Ceremonial Services",
    body: "Bespoke ceremony for a new chapter: a home, a venture, a transition.",
    cta: "Request a consultation →",
  },
];

const NOT_REPLACEMENT = [
  "Professional pest control or structural repairs",
  "Medical or mental health treatment",
  "Professional environmental remediation",
];

export default async function CleansingPage() {
  const bookable = await loadBookableNames();
  return (
    <div>
      <div className="mx-auto max-w-4xl px-6 py-16 md:py-28">
        <header className="mb-14 grid items-center gap-10 md:grid-cols-[1fr_13rem]">
          <div>
          <Reveal>
            <span className="eyebrow">
              <Heart size={14} /> Ceremony
            </span>
          </Reveal>
          <Reveal delay={0.08}>
            <h1 className="mt-4 mb-6 font-display text-5xl font-semibold leading-[1.05] sm:text-6xl">
              Energy <span className="text-gilded">Cleansing</span>
            </h1>
          </Reveal>
          <Reveal delay={0.16}>
            <p className="max-w-2xl text-xl text-muted">
              Ceremony to clear, protect and prepare, for what comes next.
            </p>
          </Reveal>
          </div>
          <Reveal delay={0.2} className="mx-auto w-44 sm:w-52 md:w-full"><RitualBowl /></Reveal>
        </header>

        <Reveal className="mb-14 space-y-6 text-lg text-muted">
          <p>
            Energy cleansing is a long-standing practice across many traditions. Through deliberate ceremony, using the elements, sacred geometry and focused intention, a space or a person is cleared and made ready for a new chapter.
          </p>
          <p>
            Whether you are settling into a new home, opening a business, or marking a change in your life, the ceremony gives the moment its weight and its intention.
          </p>
        </Reveal>

        <div className="divider-ornate mb-14" aria-hidden>
          <span>✦</span>
        </div>

        <div className="mb-14 grid gap-6 md:grid-cols-2">
          {SERVICES.map((s, i) => (
            <Reveal key={s.title} delay={(i % 2) * 0.1}>
              <div className="arcane-card flex h-full flex-col p-8">
                <Heart className="mb-4 text-signal" size={30} />
                <h3 className="mb-3 font-display text-2xl font-semibold text-foreground">{s.title}</h3>
                <p className="mb-6 text-muted">{s.body}</p>
                {isBookable(bookable, s.title) ? (
                  <Link
                    href="/appointments"
                    className="mt-auto inline-block font-medium text-signal transition-colors hover:text-bright"
                  >
                    {s.cta}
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
            <div aria-hidden className="pointer-events-none absolute -left-16 -bottom-16 h-56 w-56 rounded-full bg-signal/15 blur-3xl glow-orb" />
            <span className="eyebrow mb-3">
              <Flame size={14} /> Signature
            </span>
            <h3 className="mb-4 font-display text-3xl font-semibold text-gilded">The Five-Point Cleansing</h3>
            <p className="mb-6 text-muted">
              A signature ceremony that brings together directional alignment, crystal placement, elemental symbolism, sacred geometry and a closing blessing.
            </p>
            <p className="mb-8 text-muted">
              <strong className="text-ember">Your preference:</strong> candle, incense, or a flameless and smokeless alternative for sensitivities.
            </p>
            {isBookable(bookable, "The Five-Point Cleansing") ? (
              <Link href="/appointments" className="btn-gold">
                Reserve the Five-Point Cleansing
              </Link>
            ) : (
              <ComingSoonTag />
            )}
          </div>
        </Reveal>

        <Reveal className="mt-16 border-t border-signal/15 pt-14">
          <h3 className="mb-4 font-display text-3xl font-semibold text-foreground">Important Notes</h3>
          <p className="mb-6 text-lg text-muted">
            Energy cleansing is a spiritual practice and ceremonial art. It is <strong className="text-foreground">not</strong> a replacement for:
          </p>
          <ul className="mb-8 space-y-2 text-lg text-muted">
            {NOT_REPLACEMENT.map((n) => (
              <li key={n} className="flex gap-3">
                <span className="flex-shrink-0 text-signal">•</span>
                <span>{n}</span>
              </li>
            ))}
          </ul>
          <p className="text-lg text-muted">
            If your space has actual physical or health concerns, please address those with appropriate professionals first. Energy work complements, never replaces, practical care.
          </p>
        </Reveal>
      </div>
      <Testimonials limit={3} title="In their words" />
    </div>
  );
}
