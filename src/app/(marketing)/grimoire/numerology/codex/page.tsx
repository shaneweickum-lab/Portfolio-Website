import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Reveal } from "@/components/magic/reveal";
import { CodexExplorer } from "@/components/numerology/codex-explorer";

export const metadata: Metadata = {
  title: "The Numerology Codex: Pythagorean, Chaldean and Runic Methods",
  description:
    "Calculate a name under different traditions and see every step: Pythagorean, Chaldean and the runic rows (Elder Futhark, Younger Futhark, Anglo-Saxon Futhorc). Each method is labelled by what is documented and what is modern practice.",
  alternates: { canonical: "/grimoire/numerology/codex" },
};

export default function CodexPage() {
  return (
    <div className="px-6 pb-16 pt-14 md:pt-20">
      <div className="mx-auto max-w-5xl">
        <header className="mb-10 text-center">
          <Link href="/grimoire/numerology" className="eyebrow mb-8 transition-colors hover:text-bright">
            <ArrowLeft size={14} /> Numerology
          </Link>
          <Reveal>
            <h1 className="text-gilded mt-4 text-5xl font-semibold leading-tight md:text-6xl">The Numerology Codex</h1>
          </Reveal>
          <Reveal delay={0.08}>
            <p className="mx-auto mt-5 max-w-2xl text-lg text-muted">
              One name, several traditions, every step shown. Each method says what it rests on: what is documented, what
              is scholarly reading and what is modern practice.
            </p>
          </Reveal>
        </header>
        <CodexExplorer />
        <p className="mt-10 text-center text-sm text-muted">Want a record to keep? <Link href="/grimoire/numerology/codex/report" className="text-signal underline-offset-4 hover:underline">Prepare a printable report</Link>.</p>
      </div>
    </div>
  );
}
