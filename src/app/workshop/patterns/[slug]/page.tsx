import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Reveal } from "@/components/magic/reveal";
import { PATTERNS, assemblePrompt, getPattern } from "@/data/patterns";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return <section className="mt-8"><h2 className="eyebrow mb-2">{title}</h2><p className="leading-relaxed text-foreground/90">{children}</p></section>;
}

export function generateStaticParams() { return PATTERNS.map((p) => ({ slug: p.slug })); }

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = getPattern((await params).slug);
  return p ? { title: `${p.name}: Pattern Library`, description: p.summary } : { title: "Pattern not found" };
}

export default async function PatternPage({ params }: { params: Promise<{ slug: string }> }) {
  const p = getPattern((await params).slug);
  if (!p) notFound();
  return (
    <article className="px-6 pb-20 pt-12 md:pt-16">
      <div className="mx-auto max-w-2xl">
        <Link href="/workshop/patterns" className="eyebrow mb-8 transition-colors hover:text-bright"><ArrowLeft size={14} /> Pattern Library</Link>
        <Reveal>
          <span className="badge text-ember mb-4">{p.group}</span>
          <h1 className="text-gilded mb-3 text-4xl font-semibold leading-[1.1] sm:text-5xl">{p.name}</h1>
          <p className="text-xl leading-relaxed text-muted">{p.summary}</p>
        </Reveal>
        <div className="divider-ornate my-10" aria-hidden><span>✦</span></div>
        <Section title="When to use it">{p.whenToUse}</Section>
        <Section title="How it works">{p.how}</Section>
        <aside className="arcane-card static mt-8 p-6" aria-label="Starter prompt">
          <p className="eyebrow mb-3">A starter you can adapt</p>
          <pre className="whitespace-pre-wrap break-words font-sans text-sm leading-relaxed text-foreground/90">{assemblePrompt(p.starter)}</pre>
        </aside>
        <Section title="Watch for">{p.watchFor}</Section>
        <div className="mt-10 flex flex-wrap gap-3">
          <Link href="/client/lab/new" className="btn-gold">Build this in the Prompt Lab</Link>
          <Link href="/workshop/glossary" className="btn-ghost">AI glossary</Link>
        </div>
      </div>
    </article>
  );
}
