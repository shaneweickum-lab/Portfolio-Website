import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Calculator } from "lucide-react";
import { Reveal } from "@/components/magic/reveal";
import { Medallion } from "@/components/numerology/medallion";
import { NUMBERS } from "@/data/numerology";

export const dynamicParams = false;

export function generateStaticParams() {
  return NUMBERS.map((m) => ({ number: m.slug }));
}

const find = (slug: string) => NUMBERS.find((m) => m.slug === slug);

export async function generateMetadata({ params }: { params: Promise<{ number: string }> }): Promise<Metadata> {
  const m = find((await params).number);
  if (!m) return {};
  return {
    title: `Number ${m.n} in Numerology: ${m.title}`,
    description: `The meaning of ${m.n} in numerology as a Life Path, Expression, Soul Urge and Personality number: ${m.keywords.join(", ").toLowerCase()}.`,
    alternates: { canonical: `/grimoire/numerology/${m.slug}` },
  };
}

export default async function NumberPage({ params }: { params: Promise<{ number: string }> }) {
  const m = find((await params).number);
  if (!m) notFound();
  const i = NUMBERS.indexOf(m);
  const prev = NUMBERS[(i - 1 + NUMBERS.length) % NUMBERS.length];
  const next = NUMBERS[(i + 1) % NUMBERS.length];

  const roles = [
    { title: "As a Life Path", text: m.lifePath },
    { title: "As an Expression number", text: m.expression },
    { title: "As a Soul Urge", text: m.soulUrge },
    { title: "As a Personality number", text: m.personality },
  ];

  return (
    <article className="px-6 pb-16 pt-14 md:pt-20">
      <div className="mx-auto max-w-4xl">
        <Link href="/grimoire/numerology" className="eyebrow mb-10 transition-colors hover:text-bright">
          <ArrowLeft size={14} /> Numerology
        </Link>

        <header className="mt-6 flex flex-col items-center gap-8 text-center sm:flex-row sm:text-left">
          <Reveal><Medallion n={m.n} size="lg" /></Reveal>
          <div>
            <Reveal delay={0.06}><p className="eyebrow mb-2 justify-center sm:justify-start">{m.master ? "Master number" : `Number ${m.n}`}</p></Reveal>
            <Reveal delay={0.1}><h1 className="text-gilded text-5xl font-semibold leading-tight md:text-6xl">{m.title}</h1></Reveal>
            <Reveal delay={0.14}>
              <ul className="mt-4 flex flex-wrap justify-center gap-2 sm:justify-start">
                {m.keywords.map((k) => <li key={k} className="rounded-full border border-signal/30 bg-signal/5 px-3 py-1 text-sm text-foreground/90">{k}</li>)}
              </ul>
            </Reveal>
          </div>
        </header>

        <Reveal className="mt-12">
          <p className="font-display text-2xl leading-relaxed text-foreground/90 md:text-[1.7rem]">{m.essence}</p>
        </Reveal>

        <div className="mt-12 grid gap-5 md:grid-cols-2">
          <Reveal>
            <section className="arcane-card static h-full p-6">
              <h2 className="mb-4 font-display text-2xl text-foreground">Gifts</h2>
              <ul className="space-y-2 text-muted">{m.gifts.map((g) => <li key={g} className="flex gap-3"><span className="text-signal">✦</span>{g}</li>)}</ul>
            </section>
          </Reveal>
          <Reveal delay={0.06}>
            <section className="arcane-card static h-full p-6">
              <h2 className="mb-4 font-display text-2xl text-foreground">Shadows</h2>
              <ul className="space-y-2 text-muted">{m.shadows.map((g) => <li key={g} className="flex gap-3"><span className="text-faint">◇</span>{g}</li>)}</ul>
            </section>
          </Reveal>
        </div>

        <section className="mt-14">
          <Reveal><h2 className="mb-6 font-display text-3xl font-semibold text-foreground">{m.n} in your chart</h2></Reveal>
          <div className="space-y-4">
            {roles.map((r, k) => (
              <Reveal key={r.title} delay={k * 0.04}>
                <div className="border-l-2 border-signal/40 pl-5">
                  <h3 className="font-display text-xl text-signal">{r.title}</h3>
                  <p className="mt-1 text-lg text-muted">{r.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        <div className="mt-14 grid gap-5 md:grid-cols-2">
          <Reveal><section className="arcane-card static h-full p-6"><h2 className="mb-3 font-display text-2xl text-foreground">In love</h2><p className="text-muted">{m.love}</p></section></Reveal>
          <Reveal delay={0.06}><section className="arcane-card static h-full p-6"><h2 className="mb-3 font-display text-2xl text-foreground">In work</h2><p className="text-muted">{m.work}</p></section></Reveal>
        </div>

        {m.year ? (
          <Reveal className="mt-5">
            <section className="arcane-card static p-6">
              <h2 className="mb-3 font-display text-2xl text-foreground">A {m.n} Personal Year</h2>
              <p className="text-muted">{m.year}</p>
            </section>
          </Reveal>
        ) : null}

        <Reveal className="mt-14">
          <section className="arcane-card static px-6 py-10 text-center">
            <p className="eyebrow mb-3 justify-center">A question to sit with</p>
            <p className="font-display text-2xl italic text-foreground md:text-3xl">&ldquo;{m.question}&rdquo;</p>
            <p className="mt-6 text-sm uppercase tracking-[0.2em] text-signal">{m.affirmation}</p>
          </section>
        </Reveal>

        <Reveal className="mt-8">
          <dl className="grid gap-4 text-sm sm:grid-cols-2">
            <div className="rounded-xl border border-border/70 p-4"><dt className="eyebrow mb-1">Tarot</dt><dd className="text-foreground/90">{m.tarot}</dd></div>
            {m.planet ? <div className="rounded-xl border border-border/70 p-4"><dt className="eyebrow mb-1">Planet (Cheiro)</dt><dd className="text-foreground/90">{m.planet}</dd></div> : null}
          </dl>
        </Reveal>

        <nav aria-label="Other numbers" className="mt-14 flex flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-8">
          <Link href={`/grimoire/numerology/${prev.slug}`} className="btn-ghost btn-sm"><ArrowLeft size={14} aria-hidden /> {prev.n} · {prev.title}</Link>
          <Link href="/grimoire/numerology/calculator" className="btn-gold btn-sm"><Calculator size={14} aria-hidden /> Find your numbers</Link>
          <Link href={`/grimoire/numerology/${next.slug}`} className="btn-ghost btn-sm">{next.n} · {next.title} <ArrowRight size={14} aria-hidden /></Link>
        </nav>
      </div>
    </article>
  );
}
