import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Blocks } from "lucide-react";
import { Reveal } from "@/components/magic/reveal";
import { WorkshopHeader } from "@/components/workshop/articles/workshop-header";
import { PATTERNS, PATTERN_GROUPS } from "@/data/patterns";

export const metadata: Metadata = {
  title: "Pattern Library",
  description: "Reusable ways of asking an AI for what you need, with plain-English guidance and a starter you can open in the Prompt Lab.",
};

export default function PatternsPage() {
  return (
    <div>
      <WorkshopHeader
        icon={<Blocks size={44} />}
        eyebrow="DreamWell Technology · Pattern Library"
        title="Pattern Library"
        blurb="Reusable ways of asking an AI for what you need. Learn a pattern once and use it for years, whatever the tools do next."
        count={PATTERNS.length}
        countLabel="patterns"
      />
      <section className="px-6 pb-20">
        <div className="mx-auto max-w-5xl space-y-12">
          {PATTERN_GROUPS.map((g) => (
            <div key={g}>
              <h2 className="eyebrow mb-5">{g}</h2>
              <ul className="grid grid-cols-1 gap-5 md:grid-cols-2">
                {PATTERNS.filter((p) => p.group === g).map((p, i) => (
                  <li key={p.slug}>
                    <Reveal delay={(i % 4) * 0.06}>
                      <Link href={`/workshop/patterns/${p.slug}`} className="arcane-card block h-full p-6">
                        <h3 className="font-display text-2xl font-semibold text-foreground">{p.name}</h3>
                        <p className="mt-2 text-sm leading-relaxed text-muted">{p.summary}</p>
                        <span className="mt-4 inline-flex items-center gap-1.5 text-sm text-ember">Read the pattern <ArrowRight size={14} aria-hidden /></span>
                      </Link>
                    </Reveal>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
