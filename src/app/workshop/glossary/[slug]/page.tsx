import type { Metadata } from "next";
import { SHARE_IMAGES } from "@/lib/share";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Lightbulb } from "lucide-react";
import { Reveal } from "@/components/magic/reveal";
import { Prose } from "@/components/prose";
import { glossaryCategoryLabel } from "@/components/workshop/glossary/categories";
import { getAllTerms, getTermBySlug } from "../data";

// Re-check the database hourly so edits appear without a redeploy.
export const revalidate = 3600;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const term = await getTermBySlug(slug);
  if (!term) return { title: "Term not found" };
  return {
    title: `${term.term}: AI glossary`,
    description: term.short_definition,
    openGraph: { title: term.term, description: term.short_definition, type: "article", images: SHARE_IMAGES },
  };
}

export default async function GlossaryTermPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [term, all] = await Promise.all([getTermBySlug(slug), getAllTerms()]);
  if (!term) notFound();

  const list = all ?? [];
  const index = list.findIndex((t) => t.slug === term.slug);
  const prev = index > 0 ? list[index - 1] : null;
  const next = index >= 0 && index < list.length - 1 ? list[index + 1] : null;
  const bySlug = new Map(list.map((t) => [t.slug, t]));
  const related = term.related.map((s) => bySlug.get(s)).filter((t): t is NonNullable<typeof t> => Boolean(t));

  return (
    <article className="px-6 pb-20 pt-12 md:pt-16">
      <div className="mx-auto max-w-2xl">
        <Link href="/workshop/glossary" className="eyebrow mb-8 transition-colors hover:text-bright">
          <ArrowLeft size={14} /> AI Glossary
        </Link>

        <Reveal>
          <span className="badge text-ember mb-4">{glossaryCategoryLabel(term.category)}</span>
          <h1 className="text-gilded mb-3 break-words text-4xl font-semibold leading-[1.1] sm:text-5xl">{term.term}</h1>
          {term.aliases.length > 0 && (
            <p className="mb-5 text-sm text-faint">Also written: {term.aliases.join(" · ")}</p>
          )}
          <p className="text-xl leading-relaxed text-muted">{term.short_definition}</p>
        </Reveal>

        <div className="divider-ornate my-10" aria-hidden>
          <span>✦</span>
        </div>

        <Prose content={term.explanation} className="text-[1.05rem]" />

        {term.example && (
          <aside className="arcane-card static mt-10 p-6" aria-label="Example">
            <p className="eyebrow mb-2">
              <Lightbulb size={14} /> For example
            </p>
            <p className="leading-relaxed text-foreground">{term.example}</p>
          </aside>
        )}

        {related.length > 0 && (
          <section className="mt-12" aria-labelledby="related-terms">
            <h2 id="related-terms" className="mb-4 font-display text-2xl font-semibold text-foreground">Related terms</h2>
            <ul className="flex flex-wrap gap-2">
              {related.map((t) => (
                <li key={t.slug}>
                  <Link href={`/workshop/glossary/${t.slug}`} className="btn-ghost btn-sm">
                    {t.term}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <Reveal className="mt-14">
          <div className="arcane-card static p-8 text-center">
            <h2 className="mb-2 font-display text-2xl font-semibold text-foreground">Want this explained live?</h2>
            <p className="mx-auto mb-6 max-w-md text-muted">
              Sometimes a conversation clears things up faster than a definition. Bring your questions to a tutoring session.
            </p>
            <Link href="/workshop/tutoring" className="btn-gold">
              Explore tutoring <ArrowRight size={16} />
            </Link>
          </div>
        </Reveal>

        {(prev || next) && (
          <nav aria-label="More terms" className="mt-10 grid gap-4 sm:grid-cols-2">
            {prev && (
              <Link href={`/workshop/glossary/${prev.slug}`} className="arcane-card block p-5">
                <p className="eyebrow mb-1"><ArrowLeft size={12} /> Previous</p>
                <p className="font-display text-lg font-semibold text-foreground">{prev.term}</p>
              </Link>
            )}
            {next && (
              <Link href={`/workshop/glossary/${next.slug}`} className="arcane-card block p-5 sm:col-start-2 sm:text-right">
                <p className="eyebrow mb-1 sm:justify-end">Next <ArrowRight size={12} /></p>
                <p className="font-display text-lg font-semibold text-foreground">{next.term}</p>
              </Link>
            )}
          </nav>
        )}
      </div>
    </article>
  );
}
