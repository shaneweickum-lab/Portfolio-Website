import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, BookOpenText } from "lucide-react";
import { Reveal } from "@/components/magic/reveal";
import { GlossaryBrowser } from "@/components/workshop/glossary/glossary-browser";
import { getAllTerms } from "./data";

export const metadata: Metadata = {
  title: "AI Glossary",
  description:
    "Plain-English definitions of the words you keep hearing about AI: tokens, models, prompts, RAG, agents and more, with analogies and examples.",
};

// Re-check the database hourly so edits and new terms appear without a redeploy.
export const revalidate = 3600;

export default async function GlossaryPage() {
  const terms = await getAllTerms();

  return (
    <div>
      <section className="relative overflow-hidden px-6 pb-8 pt-14 md:pt-20">
        <div className="mx-auto max-w-3xl text-center">
          <Link href="/workshop" className="eyebrow mb-8 transition-colors hover:text-bright">
            <ArrowLeft size={14} /> DreamWell Technology
          </Link>
          <Reveal>
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center text-signal drop-shadow-[0_0_14px_rgb(var(--signal-rgb)/0.65)]">
              <BookOpenText size={44} strokeWidth={1.4} />
            </div>
            <h1 className="text-gilded break-words text-4xl font-semibold sm:text-5xl md:text-6xl">The AI Glossary</h1>
          </Reveal>
          <Reveal delay={0.1}>
            <p className="mx-auto mt-5 max-w-2xl text-lg leading-relaxed text-muted">
              The lingo, made plain. Short definitions, honest explanations and real-world examples, with no jargon left
              unexplained.
            </p>
          </Reveal>
        </div>
      </section>

      <section className="px-6 pb-20">
        <div className="mx-auto max-w-4xl">
          {terms === null && (
            <div className="arcane-card static p-8 text-center">
              <p className="mb-2 font-display text-xl font-semibold text-foreground">The glossary is unavailable right now</p>
              <p className="text-muted">Please try again in a moment.</p>
            </div>
          )}
          {terms && terms.length === 0 && (
            <div className="arcane-card static p-8 text-center">
              <p className="mb-2 font-display text-xl font-semibold text-foreground">Terms are being added</p>
              <p className="text-muted">Check back soon.</p>
            </div>
          )}
          {terms && terms.length > 0 && <GlossaryBrowser terms={terms} />}
        </div>
      </section>
    </div>
  );
}
