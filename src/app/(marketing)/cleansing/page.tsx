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
  title: "Energy Cleansing Services",
  description: "Sacred ceremonies for personal cleansing, home blessings, and new beginnings.",
};

const SERVICES = [
  {
    title: "Personal Cleansing",
    body: "A focused ceremony for clearing personal energy and grounding yourself in clarity and intention.",
    cta: "Request a session →",
  },
  {
    title: "Residential Cleansing",
    body: "A comprehensive ceremony for your home, tailored to your space and spiritual preferences.",
    cta: "Request a session →",
  },
  {
    title: "Business Cleansing",
    body: "A dedicated ceremony for businesses, offices, and commercial spaces.",
    cta: "Request a session →",
  },
  {
    title: "Ceremonial Services",
    body: "Custom ceremonies for new chapters: homes, businesses, creative ventures, life transitions.",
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
              <Heart size={14} /> Spiritual Services
            </span>
          </Reveal>
          <Reveal delay={0.08}>
            <h1 className="mt-4 mb-6 font-display text-5xl font-semibold leading-[1.05] sm:text-6xl">
              Energy <span className="text-gilded">Cleansing</span>
            </h1>
          </Reveal>
          <Reveal delay={0.16}>
            <p className="max-w-2xl text-xl text-muted">
              Sacred ceremonies to clear, protect, and prepare spaces for transformation.
            </p>
          </Reveal>
          </div>
          <Reveal delay={0.2} className="mx-auto w-44 sm:w-52 md:w-full"><RitualBowl /></Reveal>
        </header>

        <Reveal className="mb-14 space-y-6 text-lg text-muted">
          <p>
            Energy cleansing is a time-honored practice rooted in spiritual traditions across cultures. Through intentional ceremony—using elements, sacred geometry, and mindful intention—we can prepare spaces for new chapters, clear stagnant energy, and establish sacred sanctuary.
          </p>
          <p>
            Whether you&apos;re preparing a new home, blessing a business, marking a significant life transition, or simply seeking to restore balance in your environment, energy cleansing offers a profound ritual for intentional change.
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
              A signature ceremonial practice incorporating directional alignment, crystal placement, elemental symbolism, sacred geometry, and intentional blessing.
            </p>
            <p className="mb-8 text-muted">
              <strong className="text-ember">Customizable Options:</strong> Candle-based, smoke-based (incense), or flameless/smokeless alternatives for sensitivities.
            </p>
            {isBookable(bookable, "The Five-Point Cleansing") ? (
              <Link href="/appointments" className="btn-gold">
                Learn more about Five-Point Cleansing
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
      <Testimonials limit={3} title="What seekers say" />
    </div>
  );
}
