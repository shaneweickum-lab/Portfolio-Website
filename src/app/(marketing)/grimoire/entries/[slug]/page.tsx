import type { Metadata } from "next";
import { SHARE_IMAGES } from "@/lib/share";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Clock, Sparkles } from "lucide-react";
import { Reveal } from "@/components/magic/reveal";
import { Prose } from "@/components/prose";
import { KeywordChips } from "@/components/home/library-ui";
import { categoryLabel, getEntryBySlug, getPublishedEntries } from "../data";

// Re-check the database every few minutes so edits and new articles appear without a redeploy.
export const revalidate = 300;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const entry = await getEntryBySlug(slug);
  if (!entry) return { title: "Writing not found" };
  return {
    title: entry.title,
    description: entry.excerpt ?? undefined,
    openGraph: { title: entry.title, description: entry.excerpt ?? undefined, type: "article", publishedTime: entry.published_at, images: SHARE_IMAGES },
  };
}

export default async function GrimoireEntryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [entry, all] = await Promise.all([getEntryBySlug(slug), getPublishedEntries()]);
  if (!entry) notFound();

  const others = (all ?? []).filter((e) => e.slug !== entry.slug);
  const index = (all ?? []).findIndex((e) => e.slug === entry.slug);
  // List is newest-first, so the next index is the older article.
  const newer = index > 0 ? all![index - 1] : null;
  const older = index >= 0 && index < (all?.length ?? 0) - 1 ? all![index + 1] : null;
  const related = [
    ...others.filter((e) => e.category === entry.category),
    ...others.filter((e) => e.category !== entry.category),
  ].slice(0, 3);

  return (
    <article className="px-6 pb-20 pt-12 md:pt-16">
      <div className="mx-auto max-w-2xl">
        <Link href="/grimoire/entries" className="eyebrow mb-8 transition-colors hover:text-bright">
          <ArrowLeft size={14} /> Writings &amp; Teachings
        </Link>

        <Reveal>
          <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="badge text-ember">{categoryLabel(entry.category)}</span>
            <span className="inline-flex items-center gap-1.5 text-sm text-faint">
              <Clock size={13} /> {entry.minutes} min read
            </span>
            <time className="text-sm text-faint" dateTime={entry.published_at}>
              {new Date(entry.published_at).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" })}
            </time>
          </div>
          <h1 className="text-gilded mb-5 break-words text-4xl font-semibold leading-[1.1] sm:text-5xl">{entry.title}</h1>
          {entry.excerpt && <p className="mb-5 text-xl leading-relaxed text-muted">{entry.excerpt}</p>}
          <KeywordChips words={entry.tags} max={6} />
        </Reveal>

        <div className="divider-ornate my-10" aria-hidden>
          <span>✦</span>
        </div>

        <Prose content={entry.content} className="text-[1.05rem]" />

        <Reveal className="mt-16">
          <div className="arcane-card static p-8 text-center">
            <Sparkles size={28} className="mx-auto mb-3 text-signal" />
            <h2 className="mb-2 font-display text-2xl font-semibold text-foreground">Ready for a reading of your own?</h2>
            <p className="mx-auto mb-6 max-w-md text-muted">
              Sessions are reflective conversations: no pressure, no fear, and always your choice.
            </p>
            <Link href="/appointments" className="btn-gold">
              Reserve a reading <ArrowRight size={16} />
            </Link>
          </div>
        </Reveal>

        {(newer || older) && (
          <nav aria-label="More writings" className="mt-10 grid gap-4 sm:grid-cols-2">
            {older && (
              <Link href={`/grimoire/entries/${older.slug}`} className="arcane-card block p-5">
                <p className="eyebrow mb-1"><ArrowLeft size={12} /> Older</p>
                <p className="font-display text-lg font-semibold text-foreground">{older.title}</p>
              </Link>
            )}
            {newer && (
              <Link href={`/grimoire/entries/${newer.slug}`} className="arcane-card block p-5 sm:col-start-2 sm:text-right">
                <p className="eyebrow mb-1 sm:justify-end">Newer <ArrowRight size={12} /></p>
                <p className="font-display text-lg font-semibold text-foreground">{newer.title}</p>
              </Link>
            )}
          </nav>
        )}

        {related.length > 0 && (
          <section className="mt-14" aria-labelledby="more-reading">
            <h2 id="more-reading" className="mb-5 font-display text-2xl font-semibold text-foreground">Continue reading</h2>
            <ul className="space-y-3">
              {related.map((e) => (
                <li key={e.id}>
                  <Link href={`/grimoire/entries/${e.slug}`} className="arcane-card block p-5">
                    <p className="eyebrow mb-1">{categoryLabel(e.category)} · {e.minutes} min</p>
                    <p className="font-display text-lg font-semibold text-foreground">{e.title}</p>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </article>
  );
}
