import { Reveal } from "@/components/magic/reveal";
import { getPublicTestimonials, type PublicTestimonial } from "@/lib/testimonials";

function Stars({ n }: { n: number }) {
  return (
    <p className="mb-4 flex gap-1 text-signal" aria-label={`${n} out of 5`}>
      {Array.from({ length: 5 }, (_, i) => (
        <svg key={i} viewBox="0 0 20 20" className={`h-4 w-4 ${i < n ? "opacity-100 drop-shadow-[0_0_6px_rgb(var(--signal-rgb)/0.7)]" : "opacity-25"}`} fill="currentColor" aria-hidden>
          <path d="M10 1.5l2.6 5.6 6.1.7-4.5 4.2 1.2 6-5.4-3-5.4 3 1.2-6L1.3 7.8l6.1-.7L10 1.5z" />
        </svg>
      ))}
    </p>
  );
}

function Card({ t, large = false }: { t: PublicTestimonial; large?: boolean }) {
  return (
    <figure className={`arcane-card static relative flex h-full flex-col overflow-hidden ${large ? "p-8 md:p-12" : "p-7"}`}>
      <span aria-hidden className={`pointer-events-none absolute right-5 top-1 font-display leading-none text-signal/15 ${large ? "text-[9rem]" : "text-8xl"}`}>&rdquo;</span>
      {t.rating ? <Stars n={t.rating} /> : null}
      <blockquote className={`relative flex-1 font-display italic leading-relaxed text-foreground/90 ${large ? "text-2xl md:text-3xl" : "text-xl"}`}>
        <p>&ldquo;{t.quote}&rdquo;</p>
      </blockquote>
      <figcaption className="mt-6 flex items-center gap-3 border-t border-signal/15 pt-4 text-sm">
        <span aria-hidden className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-signal/40 bg-signal/10 font-display text-base text-bright">
          {t.name.trim()[0]?.toUpperCase() ?? "✦"}
        </span>
        <span>
          <span className="block text-foreground">{t.name}</span>
          {t.detail ? <span className="block text-xs text-muted">{t.detail}</span> : null}
        </span>
      </figcaption>
    </figure>
  );
}

/** "Words from seekers": approved testimonials. Renders nothing until at least one is approved. */
export async function Testimonials({ limit = 6, title = "Words from Seekers" }: { limit?: number; title?: string }) {
  const list = await getPublicTestimonials(limit);
  if (!list.length) return null;
  return (
    <section className="px-6 py-16 md:py-24" aria-labelledby="testimonials-title">
      <div className="mx-auto max-w-6xl">
        <Reveal>
          <p className="eyebrow mb-3 justify-center">✦ Kind words</p>
          <h2 id="testimonials-title" className="mb-12 text-center text-4xl font-semibold text-foreground md:text-5xl">{title}</h2>
        </Reveal>
        {list.length === 1 ? (
          <Reveal className="mx-auto max-w-3xl"><Card t={list[0]} large /></Reveal>
        ) : (
          <div className={`grid gap-6 ${list.length === 2 || list.length === 4 ? "md:grid-cols-2" : "md:grid-cols-2 lg:grid-cols-3"}`}>
            {list.map((t, i) => (
              <Reveal key={t.id} delay={(i % 3) * 0.08}><Card t={t} /></Reveal>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
