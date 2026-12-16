import type { Metadata } from "next";
import Link from "next/link";
import { WORKSHOP_ENABLED } from "@/lib/features";
import { SCHOOLS } from "@/lib/brand";
import { HomeContent } from "@/components/home/home-content";
import { ArrowRight, BookOpen, Cpu, GraduationCap, Library, MessagesSquare, Moon, Sparkles, Flame, Wand2 } from "lucide-react";
import { Reveal } from "@/components/magic/reveal";
import { Sigil } from "@/components/magic/sigil";
import { CircuitSigil } from "@/components/magic/circuit-sigil";

/** Refreshed on its own every few minutes, and at once when a testimonial is approved. */
export const revalidate = 300;

const SITE = process.env.NEXT_PUBLIC_SITE_URL || "https://shaneweickum.com";

export function generateMetadata(): Metadata {
  if (WORKSHOP_ENABLED) {
    return {
      title: "DreamWell School of Knowledge | Shane Weickum",
      description:
        "A home for what I learn and share: the DreamWell School of Magick (tarot, runes, I Ching, energy cleansing) and the DreamWell School of Technology (AI tutoring, courses and plain-English explainers).",
    };
  }
  return {
    title: { absolute: "Shane Weickum · Tarot, Runes & Energy Cleansing" },
    description:
      "Tarot, Elder Futhark runes, I Ching and oracle readings, energy cleansing and spiritual teaching with Shane Weickum. Ancient wisdom. Modern understanding.",
    alternates: { canonical: "/" },
  };
}

const JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "WebSite", "@id": `${SITE}/#site`, url: SITE, name: "Shane Weickum" },
    {
      "@type": "ProfessionalService",
      "@id": `${SITE}/#service`,
      name: "Shane Weickum",
      url: SITE,
      slogan: "Ancient wisdom. Modern understanding.",
      description: "Tarot, rune, I Ching and oracle readings, energy cleansing, and spiritual education through DreamWell School of Magick.",
      knowsAbout: ["Tarot", "Elder Futhark runes", "I Ching", "Oracle cards", "Energy cleansing"],
      priceRange: "$$",
    },
  ],
};

/** The front door: with the Workshop hidden, the spiritual home (revealed through the entrance, see layout). */
export default function Front() {
  if (WORKSHOP_ENABLED) return <Gateway />;
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }} />
      <HomeContent />
    </>
  );
}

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
  { icon: Wand2, text: "Learn to prompt by playing games" },
];

const SOON = SCHOOLS.filter((x) => !x.live);

function Gateway() {
  return (
    <div className="px-6 pb-20 pt-16 md:pt-24">
      <div className="mx-auto max-w-6xl">
        <Reveal>
          <div className="mx-auto mb-14 max-w-2xl text-center md:mb-20">
            <p className="eyebrow mb-5 justify-center">
              <Sparkles size={14} aria-hidden /> DreamWell
            </p>
            <h1 className="text-gilded mb-5 text-5xl font-semibold leading-[1.05] sm:text-6xl md:text-7xl">School of Knowledge</h1>
            <p className="text-lg leading-relaxed text-muted md:text-xl">
              A home for everything I learn and want to share. Each school below is its own path of understanding, and
              all of them open into the same place, with one account and one way to book.
            </p>
          </div>
        </Reveal>

        <div className="grid gap-6 md:grid-cols-2 md:gap-8">
          <Reveal delay={0.05}>
            <Link
              href="/home"
              className="arcane-card group relative flex h-full flex-col overflow-hidden p-8 md:p-10"
              aria-label="Enter the School of Magick"
            >
              <Sigil className="absolute -right-24 -top-24 h-72 w-72 text-signal opacity-25 transition-opacity duration-700 group-hover:opacity-45" />
              <div className="relative flex flex-1 flex-col">
                <p className="eyebrow mb-3">
                  <Moon size={14} aria-hidden /> School of Magick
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
                  Enter the School of Magick <ArrowRight size={16} aria-hidden />
                </span>
              </div>
            </Link>
          </Reveal>

          <Reveal delay={0.15}>
            <Link
              href="/workshop"
              className="theme-workshop arcane-card group relative flex h-full flex-col overflow-hidden p-8 md:p-10"
              aria-label="Enter the School of Technology"
            >
              <CircuitSigil className="absolute -right-24 -top-24 h-72 w-72 text-signal opacity-25 transition-opacity duration-700 group-hover:opacity-45" />
              <div className="relative flex flex-1 flex-col">
                <p className="eyebrow mb-3" style={{ fontFamily: "var(--font-mono)", letterSpacing: "0.18em" }}>
                  <Cpu size={14} aria-hidden /> Technology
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
                  Enter the School of Technology <ArrowRight size={16} aria-hidden />
                </span>
              </div>
            </Link>
          </Reveal>
        </div>

        {SOON.length > 0 && (
          <Reveal delay={0.1}>
            <p className="mx-auto mt-12 max-w-xl text-center text-sm text-muted">
              Opening in time: {SOON.map((x) => x.name).join(" · ")}. New schools join as I learn, and each one will sit under the same roof.
            </p>
          </Reveal>
        )}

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
