import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Feather } from "lucide-react";
import { Reveal } from "@/components/magic/reveal";
import { Sigil } from "@/components/magic/sigil";

export const metadata: Metadata = {
  title: "The Grimoire",
  description: "A growing library of tarot, Elder Futhark runes, the I Ching, numerology and written reflections.",
};

const COLLECTIONS = [
  {
    href: "/grimoire/tarot",
    glyph: "☾",
    title: "Tarot Library",
    text: "Card meanings and symbolism, beginning with the Major Arcana. The Minor Arcana will follow.",
    cta: "Open the Tarot",
  },
  {
    href: "/grimoire/runes",
    glyph: "ᚱ",
    title: "Elder Futhark Runes",
    text: "The twenty-four runes with their meanings, sounds and a question to sit with for each.",
    cta: "Open the Runes",
    runic: true,
  },
  {
    href: "/grimoire/iching",
    glyph: "☯",
    title: "I Ching Oracle",
    text: "The Book of Changes and its sixty-four hexagrams. This library is still being transcribed.",
    cta: "Open the I Ching",
  },
  {
    href: "/grimoire/numerology",
    glyph: "9",
    title: "Numerology",
    text: "What every number means, how to read your chart, and a calculator for your Life Path, name, cycles and more.",
    cta: "Open Numerology",
    display: true,
  },
];

export default function GrimoirePage() {
  return (
    <div>
      <section className="relative overflow-hidden px-6 pb-20 pt-20 md:pb-28 md:pt-28">
        <Sigil className="absolute left-1/2 top-1/2 aspect-square w-[min(95vw,620px)] -translate-x-1/2 -translate-y-1/2 text-signal opacity-30" />
        <div className="relative mx-auto max-w-3xl text-center">
          <Reveal>
            <p className="eyebrow mb-6 justify-center">Sacred archive</p>
            <h1 className="text-gilded mb-6 break-words text-5xl font-semibold md:text-7xl">The Grimoire</h1>
            <p className="mx-auto max-w-2xl text-lg leading-relaxed text-muted md:text-xl">
              A growing library of the symbols behind the readings: tarot, runes, the I Ching and numerology, gathered to deepen your
              understanding and support your own practice.
            </p>
          </Reveal>
        </div>
      </section>

      <section className="px-6 pb-16">
        <div className="mx-auto max-w-6xl">
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {COLLECTIONS.map((c, i) => (
              <Reveal key={c.href} delay={i * 0.08}>
                <Link href={c.href} className="arcane-card group flex h-full flex-col p-8">
                  <div
                    className={`mb-5 text-5xl text-signal drop-shadow-[0_0_14px_rgb(var(--signal-rgb)/0.6)] transition-transform duration-500 group-hover:scale-110 ${"runic" in c && c.runic ? "font-runic" : ""} ${"display" in c && c.display ? "font-display font-semibold" : ""}`}
                    aria-hidden
                  >
                    {c.glyph}
                  </div>
                  <h2 className="mb-3 text-2xl font-semibold text-foreground">{c.title}</h2>
                  <p className="mb-6 flex-1 text-muted">{c.text}</p>
                  <span className="inline-flex items-center gap-2 text-sm text-signal transition-all group-hover:gap-3 group-hover:text-bright">
                    {c.cta} <ArrowRight size={16} />
                  </span>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="px-6 py-16">
        <div className="mx-auto max-w-3xl">
          <Reveal>
            <div className="arcane-card static px-8 py-12 text-center">
              <Feather size={32} className="mx-auto mb-4 text-signal" />
              <h2 className="mb-3 text-3xl font-semibold text-foreground">Writings &amp; Teachings</h2>
              <p className="mx-auto mb-8 max-w-xl text-muted">
                Articles on tarot, runes, the I Ching, practice and ethics, with honest history and gentle guidance.
              </p>
              <Link href="/grimoire/entries" className="btn-ghost">
                Read the entries <ArrowRight size={16} />
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="px-6 py-12">
        <Reveal>
          <p className="mx-auto max-w-2xl text-center font-display text-xl italic leading-relaxed text-muted">
            These systems are mirrors for reflection, not certainties. Use them to ask better questions of yourself.
          </p>
        </Reveal>
      </section>
    </div>
  );
}
