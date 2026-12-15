import Link from "next/link";
import { Reveal } from "@/components/magic/reveal";
import { ComingSoonTag } from "@/components/coming-soon";
import { isBookable } from "@/lib/services";

export const TAROT_SESSIONS = [
  { title: "Tarot: Three-Card Spread", label: "Three-Card Spread", fallback: { minutes: 20, price: 40 }, includes: ["Three-card spread"] },
  { title: "Tarot: Three-Card Spread & Rune", label: "Three Cards & a Rune", fallback: { minutes: 30, price: 50 }, includes: ["Three-card spread", "One rune reading"] },
  { title: "Tarot: Five-Card Spread & Guidance", label: "Five Cards & Guidance", fallback: { minutes: 45, price: 75 }, includes: ["Five-card spread", "Spiritual guidance"] },
  { title: "Tarot: Celtic Cross, Guidance & Energy Cleansing", label: "The Celtic Cross", fallback: { minutes: 60, price: 125 }, includes: ["Ten-card Celtic Cross spread", "Spiritual guidance", "Energy cleansing"] },
];

export function TarotSessions({ bookable, terms, href, heading = "h2" }: {
  bookable: Set<string>;
  terms: Map<string, { price: number; minutes: number }>;
  href: string;
  heading?: "h2" | "h3";
}) {
  const H = heading;
  return (
    <section aria-labelledby="tarot-sessions" className="mb-14">
      <Reveal>
        <H id="tarot-sessions" className="mb-2 font-display text-3xl font-semibold text-foreground">Tarot sessions</H>
        <p className="mb-8 max-w-2xl text-muted">Seventy-eight cards, read as a mirror for the question in front of you. Choose the length that fits it.</p>
      </Reveal>
      <div className="grid gap-6 sm:grid-cols-2">
        {TAROT_SESSIONS.map((t, i) => {
          const v = terms.get(t.title.toLowerCase()) ?? t.fallback;
          return (
            <Reveal key={t.title} delay={(i % 2) * 0.1}>
              <div className="arcane-card flex h-full flex-col p-7">
                <div className="mb-3 flex items-baseline justify-between gap-3">
                  <h3 className="font-display text-2xl font-semibold text-foreground">{t.label}</h3>
                  <p className="shrink-0 font-display text-2xl text-gilded">${v.price}</p>
                </div>
                <p className="mb-4 text-sm text-ember">{v.minutes} minutes</p>
                <ul className="mb-6 space-y-2 text-muted">
                  {t.includes.map((x) => (
                    <li key={x} className="flex gap-3"><span className="flex-shrink-0 text-signal" aria-hidden>✦</span><span>{x}</span></li>
                  ))}
                </ul>
                {isBookable(bookable, t.title) ? (
                  <Link href={`${href}?service=${encodeURIComponent(t.title)}#book`} className="mt-auto inline-flex min-h-11 items-center font-medium text-signal transition-colors hover:text-bright">Reserve this session →</Link>
                ) : (
                  <div className="mt-auto"><ComingSoonTag /></div>
                )}
              </div>
            </Reveal>
          );
        })}
      </div>
      <p className="mt-6 text-sm text-faint">Virtual or in-person.</p>
    </section>
  );
}
