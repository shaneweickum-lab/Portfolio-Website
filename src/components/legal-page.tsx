import type { ReactNode } from "react";
import { Reveal } from "@/components/magic/reveal";
import { LEGAL_UPDATED } from "@/lib/legal";

/** A readable long-form page: a heading, a plain summary, and numbered sections. */
export function LegalPage({ eyebrow, title, summary, children }: { eyebrow: ReactNode; title: string; summary: string; children: ReactNode }) {
  return (
    <article className="mx-auto max-w-3xl px-6 py-16 md:py-28">
      <header className="mb-12">
        <Reveal><span className="eyebrow">{eyebrow}</span></Reveal>
        <Reveal delay={0.08}>
          <h1 className="mt-4 mb-4 font-display text-5xl font-semibold leading-[1.05] text-gilded sm:text-6xl">{title}</h1>
        </Reveal>
        <Reveal delay={0.16}>
          <p className="text-xl text-muted">{summary}</p>
          <p className="mt-3 text-sm text-faint">Last updated {LEGAL_UPDATED}</p>
        </Reveal>
      </header>
      <div className="space-y-12 text-lg leading-relaxed text-muted">{children}</div>
    </article>
  );
}

export function Section({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={`s${n}`} className="space-y-4">
      <h2 id={`s${n}`} className="font-display text-3xl font-semibold text-foreground"><span className="mr-3 text-faint">{n}.</span>{title}</h2>
      {children}
    </section>
  );
}

export const Bullets = ({ items }: { items: ReactNode[] }) => (
  <ul className="space-y-2">
    {items.map((x, i) => (
      <li key={i} className="flex gap-3"><span className="flex-shrink-0 text-signal" aria-hidden>✦</span><span>{x}</span></li>
    ))}
  </ul>
);
