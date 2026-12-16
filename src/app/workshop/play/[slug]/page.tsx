import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Reveal } from "@/components/magic/reveal";
import { PLAY_ACTIVITIES, getActivity } from "@/data/play";
import { getPattern } from "@/data/patterns";

export function generateStaticParams() { return PLAY_ACTIVITIES.map((a) => ({ slug: a.slug })); }

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const a = getActivity((await params).slug);
  return a ? { title: `${a.title}: Play & Learn`, description: a.summary } : { title: "Activity not found" };
}

export default async function ActivityPage({ params }: { params: Promise<{ slug: string }> }) {
  const a = getActivity((await params).slug);
  if (!a) notFound();
  const i = PLAY_ACTIVITIES.findIndex((x) => x.slug === a.slug);
  const prev = PLAY_ACTIVITIES[i - 1] ?? null, next = PLAY_ACTIVITIES[i + 1] ?? null;
  const patterns = a.patterns.map(getPattern).filter((p): p is NonNullable<typeof p> => Boolean(p));
  return (
    <article className="px-6 pb-20 pt-12 md:pt-16">
      <div className="mx-auto max-w-2xl">
        <Link href="/workshop/play" className="eyebrow mb-8 transition-colors hover:text-bright"><ArrowLeft size={14} /> Play & Learn</Link>
        <Reveal>
          <p className="eyebrow mb-3">{a.order}. {a.level} · {a.minutes} min · {a.game}</p>
          <h1 className="text-gilded mb-3 text-4xl font-semibold leading-[1.1] sm:text-5xl">{a.title}</h1>
          <p className="text-xl leading-relaxed text-muted">{a.summary}</p>
        </Reveal>
        <div className="divider-ornate my-10" aria-hidden><span>✦</span></div>

        <h2 className="eyebrow mb-2">Your goal</h2>
        <p className="leading-relaxed text-foreground/90">{a.goal}</p>

        <h2 className="eyebrow mb-3 mt-10">What you will practise</h2>
        <div className="flex flex-wrap gap-2">{a.skills.map((s) => <span key={s} className="rounded-full border border-signal/25 px-3 py-1 text-sm text-ember">{s}</span>)}</div>

        <h2 className="eyebrow mb-3 mt-10">Steps</h2>
        <ol className="list-decimal space-y-3 pl-5 leading-relaxed text-foreground/90 marker:text-signal">{a.steps.map((s) => <li key={s}>{s}</li>)}</ol>

        <aside className="arcane-card static mt-10 p-6" aria-label="Prompts to try">
          <p className="eyebrow mb-3">Prompts to try</p>
          <ul className="space-y-3">
            {a.tryThese.map((t) => <li key={t} className="rounded-lg border border-signal/15 bg-surface-muted p-3 text-sm leading-relaxed text-foreground/90">{t}</li>)}
          </ul>
          <p className="mt-3 text-xs text-faint">Swap anything in [brackets] for your own details. Make them your own.</p>
        </aside>

        <h2 className="eyebrow mb-2 mt-10">What to notice</h2>
        <p className="leading-relaxed text-foreground/90">{a.notice}</p>
        <h2 className="eyebrow mb-2 mt-8">Stretch it</h2>
        <p className="leading-relaxed text-foreground/90">{a.stretch}</p>

        {patterns.length > 0 && (
          <p className="mt-8 text-sm text-muted">Patterns used here:{" "}
            {patterns.map((p, k) => <span key={p.slug}>{k > 0 ? ", " : ""}<Link href={`/workshop/patterns/${p.slug}`} className="text-ember hover:text-bright">{p.name}</Link></span>)}.
          </p>
        )}
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/client/lab/new" className="btn-gold">Save your best prompt in the Prompt Lab</Link>
          <Link href="/client/build-log/new" className="btn-ghost">Log what you learned</Link>
        </div>

        <nav className="mt-12 grid gap-4 sm:grid-cols-2" aria-label="More activities">
          {prev ? <Link href={`/workshop/play/${prev.slug}`} className="arcane-card block p-5"><p className="eyebrow mb-1"><ArrowLeft size={12} /> Previous</p><p className="font-display text-xl text-foreground">{prev.title}</p></Link> : <span />}
          {next ? <Link href={`/workshop/play/${next.slug}`} className="arcane-card block p-5 text-right"><p className="eyebrow mb-1 justify-end">Next <ArrowRight size={12} /></p><p className="font-display text-xl text-foreground">{next.title}</p></Link> : null}
        </nav>
      </div>
    </article>
  );
}
