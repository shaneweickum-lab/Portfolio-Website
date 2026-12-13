import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeft } from "lucide-react";
import { Reveal } from "@/components/magic/reveal";
import { NumerologyCalculator } from "@/components/numerology/calculator";

export const metadata: Metadata = {
  title: "Numerology Calculator: Life Path, Expression, Soul Urge & More",
  description:
    "A free, private numerology calculator. Find your Life Path, Expression, Soul Urge, Personality, karmic lessons, personal year, pinnacles, compatibility and the number of any name.",
  alternates: { canonical: "/grimoire/numerology/calculator" },
};

export default function CalculatorPage() {
  return (
    <div className="px-6 pb-16 pt-14 md:pt-20">
      <div className="mx-auto max-w-6xl">
        <header className="num-no-print mb-10 text-center">
          <Link href="/grimoire/numerology" className="eyebrow mb-8 transition-colors hover:text-bright">
            <ArrowLeft size={14} /> Numerology
          </Link>
          <Reveal>
            <h1 className="text-gilded mt-4 text-5xl font-semibold leading-tight md:text-6xl">Numerology Calculator</h1>
          </Reveal>
          <Reveal delay={0.08}>
            <p className="mx-auto mt-5 max-w-2xl text-lg text-muted">
              Your complete chart from a name and a birth date, with every step of the working shown. Or explore your yearly
              cycles, compare two people, or find the number of any name.
            </p>
          </Reveal>
        </header>
        <p className="num-no-print mb-6 text-center text-sm text-muted">
          Curious how other traditions would read a name?{" "}
          <Link href="/grimoire/numerology/codex" className="text-signal underline-offset-4 hover:underline">Open the Numerology Codex</Link>.
        </p>
        <Suspense fallback={<div className="arcane-card static h-64 animate-pulse" />}>
          <NumerologyCalculator />
        </Suspense>
      </div>
    </div>
  );
}
