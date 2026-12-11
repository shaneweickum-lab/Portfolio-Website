import type { Metadata } from "next";
import { SHARE_IMAGES } from "@/lib/share";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, BookOpen, Clock, GraduationCap } from "lucide-react";
import { Reveal } from "@/components/magic/reveal";
import { Prose } from "@/components/prose";
import { KeywordChips } from "@/components/home/library-ui";
import {
  articleCategoryLabel,
  formatDate,
  getArticleBySlug,
  getPublishedArticles,
} from "@/components/workshop/articles/data";

// Re-check the database every few minutes so edits and new articles appear without a redeploy.
export const revalidate = 300;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const article = await getArticleBySlug(slug);
  if (!article) return { title: "Note not found" };
  return {
    title: article.title,
    description: article.excerpt ?? undefined,
    openGraph: { title: article.title, description: article.excerpt ?? undefined, type: "article", publishedTime: article.published_at, images: SHARE_IMAGES },
  };
}

export default async function FieldNotePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [article, all] = await Promise.all([getArticleBySlug(slug), getPublishedArticles()]);
  if (!article) notFound();

  const list = all ?? [];
  const others = list.filter((a) => a.slug !== article.slug);
  const index = list.findIndex((a) => a.slug === article.slug);
  // The list is newest-first, so the next index is the older note.
  const newer = index > 0 ? list[index - 1] : null;
  const older = index >= 0 && index < list.length - 1 ? list[index + 1] : null;
  const related = [
    ...others.filter((a) => a.category === article.category),
    ...others.filter((a) => a.category !== article.category),
  ].slice(0, 3);

  return (
    <article className="px-6 pb-20 pt-12 md:pt-16">
      <div className="mx-auto max-w-2xl">
        <Link href="/workshop/articles" className="eyebrow mb-8 transition-colors hover:text-bright">
          <ArrowLeft size={14} /> Field Notes
        </Link>

        <Reveal>
          <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="badge text-ember">{articleCategoryLabel(article.category)}</span>
            <span className="inline-flex items-center gap-1.5 text-sm text-faint">
              <Clock size={13} /> {article.minutes} min read
            </span>
            <time className="text-sm text-faint" dateTime={article.published_at}>
              {formatDate(article.published_at)}
            </time>
          </div>
          <h1 className="text-gilded mb-5 break-words text-4xl font-semibold leading-[1.1] sm:text-5xl">{article.title}</h1>
          {article.excerpt && <p className="mb-5 text-xl leading-relaxed text-muted">{article.excerpt}</p>}
          <KeywordChips words={article.tags} max={6} />
        </Reveal>

        <div className="divider-ornate my-10" aria-hidden>
          <span>✦</span>
        </div>

        <Prose content={article.content} className="text-[1.05rem]" />

        <Reveal className="mt-16">
          <div className="arcane-card static p-8 text-center">
            <BookOpen size={28} className="mx-auto mb-3 text-signal" />
            <h2 className="mb-2 font-display text-2xl font-semibold text-foreground">Keep learning the lingo</h2>
            <p className="mx-auto mb-6 max-w-md text-muted">
              Look up any term from this note in the glossary, or work through it with someone beside you.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <Link href="/workshop/glossary" className="btn-gold">
                Open the glossary <ArrowRight size={16} />
              </Link>
              <Link href="/workshop/tutoring" className="btn-ghost">
                <GraduationCap size={16} /> About tutoring
              </Link>
            </div>
          </div>
        </Reveal>

        {(newer || older) && (
          <nav aria-label="More field notes" className="mt-10 grid gap-4 sm:grid-cols-2">
            {older && (
              <Link href={`/workshop/articles/${older.slug}`} className="arcane-card block p-5">
                <p className="eyebrow mb-1">
                  <ArrowLeft size={12} /> Older
                </p>
                <p className="font-display text-lg font-semibold text-foreground">{older.title}</p>
              </Link>
            )}
            {newer && (
              <Link href={`/workshop/articles/${newer.slug}`} className="arcane-card block p-5 sm:col-start-2 sm:text-right">
                <p className="eyebrow mb-1 sm:justify-end">
                  Newer <ArrowRight size={12} />
                </p>
                <p className="font-display text-lg font-semibold text-foreground">{newer.title}</p>
              </Link>
            )}
          </nav>
        )}

        {related.length > 0 && (
          <section className="mt-14" aria-labelledby="more-reading">
            <h2 id="more-reading" className="mb-5 font-display text-2xl font-semibold text-foreground">
              Continue reading
            </h2>
            <ul className="space-y-3">
              {related.map((a) => (
                <li key={a.id}>
                  <Link href={`/workshop/articles/${a.slug}`} className="arcane-card block p-5">
                    <p className="eyebrow mb-1">
                      {articleCategoryLabel(a.category)} · {a.minutes} min
                    </p>
                    <p className="font-display text-lg font-semibold text-foreground">{a.title}</p>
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
