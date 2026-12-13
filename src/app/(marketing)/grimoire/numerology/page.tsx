import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Calculator, Sparkles } from "lucide-react";
import { Reveal } from "@/components/magic/reveal";
import { Medallion } from "@/components/numerology/medallion";
import { NumberWheel } from "@/components/numerology/number-wheel";
import {
  CORE_PARTS, CYCLE_PARTS, DEEPER_PARTS, FAMILY_TEXT, FAQ, KARMIC_DEBT_TEXT, NUMBERS, type ChartPart,
} from "@/data/numerology";
import {
  CHALDEAN_CHART, PYTHAGOREAN_CHART, expressionNumber, lifePath, parseDate, chainText,
} from "@/lib/numerology";

export const metadata: Metadata = {
  title: "Numerology: Meanings, Numbers & Calculator",
  description:
    "A complete guide to numerology: what each number means, how to find your Life Path, Expression and Soul Urge numbers, master numbers, karmic debt, personal years and a free calculator.",
  alternates: { canonical: "/grimoire/numerology" },
};

const HISTORY = [
  { when: "c. 500 BCE", title: "Pythagoras and his school", text: "The Pythagoreans taught that number underlies the order of the cosmos, from musical harmony to the heavens. They gave numbers qualities, such as 1 as unity and 10 as completeness. The letter system now called \"Pythagorean\" was named in their honour much later." },
  { when: "Antiquity", title: "Letters as numbers", text: "In Hebrew, Greek and Arabic, letters doubled as numerals, so every word had a value. Hebrew gematria and Greek isopsephy used this to find links between words and sacred names." },
  { when: "Early 1900s", title: "Modern numerology is born", text: "L. Dow Balliett published books linking names, numbers and vibration, and Cheiro (William John Warner) popularised a \"Chaldean\" system. The word numerology itself came into use around this time." },
  { when: "Mid 1900s", title: "The chart takes shape", text: "Writers such as Juno Jordan refined the approach into the chart used today: Life Path, Expression, Soul Urge, cycles and more." },
];

const EXAMPLE = { name: "Ada Grace Morgan", date: "1990-07-14" };

function PartCard({ p, i }: { p: ChartPart; i: number }) {
  return (
    <Reveal delay={(i % 3) * 0.06}>
      <article className="arcane-card static flex h-full flex-col p-6">
        <p className="eyebrow mb-2">{p.from}</p>
        <h3 className="mb-3 font-display text-2xl font-semibold text-foreground">{p.title}</h3>
        <p className="mb-4 text-muted">{p.what}</p>
        <p className="mt-auto border-t border-border/60 pt-4 text-sm text-faint"><span className="text-signal">How:</span> {p.how}</p>
      </article>
    </Reveal>
  );
}

function SectionTitle({ eyebrow, title, intro }: { eyebrow: string; title: string; intro?: string }) {
  return (
    <Reveal className="mb-10 text-center">
      <p className="eyebrow mb-3 justify-center">{eyebrow}</p>
      <h2 className="text-gilded text-4xl font-semibold md:text-5xl">{title}</h2>
      {intro ? <p className="mx-auto mt-4 max-w-2xl text-lg text-muted">{intro}</p> : null}
    </Reveal>
  );
}

export default function NumerologyPage() {
  const b = parseDate(EXAMPLE.date)!;
  const lp = lifePath(b);
  const ex = expressionNumber(EXAMPLE.name)!;
  const faqLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQ.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };

  return (
    <div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />

      {/* Hero */}
      <section className="relative overflow-hidden px-6 pb-16 pt-14 md:pt-20">
        <div className="mx-auto grid max-w-6xl items-center gap-12 md:grid-cols-[1.1fr_1fr]">
          <div>
            <Link href="/grimoire" className="eyebrow mb-8 transition-colors hover:text-bright">
              <ArrowLeft size={14} /> The Grimoire
            </Link>
            <Reveal>
              <h1 className="text-gilded mt-4 text-5xl font-semibold leading-[1.05] md:text-7xl">Numerology</h1>
            </Reveal>
            <Reveal delay={0.08}>
              <p className="mt-6 max-w-xl text-xl leading-relaxed text-muted">
                The ancient art of reading meaning in numbers. Your name and birth date become a small set of numbers, each
                describing a part of who you are and the season you are in.
              </p>
            </Reveal>
            <Reveal delay={0.16} className="mt-8 flex flex-wrap gap-3">
              <Link href="/grimoire/numerology/calculator" className="btn-gold">
                <Calculator size={16} aria-hidden /> Calculate your numbers
              </Link>
              <a href="#numbers" className="btn-ghost">Explore the numbers</a>
            </Reveal>
          </div>
          <Reveal delay={0.2} className="mx-auto w-full max-w-[26rem]">
            <NumberWheel className="aspect-square w-full" />
          </Reveal>
        </div>
      </section>

      {/* What it is */}
      <section className="px-6 py-16">
        <div className="mx-auto max-w-3xl space-y-6 text-lg leading-relaxed text-muted">
          <Reveal>
            <h2 className="mb-6 font-display text-4xl font-semibold text-foreground">What numerology is</h2>
            <p>
              Numerology treats numbers as symbols with character, not just quantities. One is a beginning; two is a meeting;
              nine is a completion. By turning the letters of your name and the date of your birth into numbers, it offers a
              vocabulary for your strengths, longings, lessons and the rhythm of your years.
            </p>
          </Reveal>
          <Reveal>
            <p>
              Like tarot or the runes, it works best as a mirror. A number does not decide who you are. It names a pattern,
              and gives you a question to sit with. If a description fits, use it. If it does not, that is useful too.
            </p>
          </Reveal>
        </div>
      </section>

      {/* History */}
      <section className="px-6 py-16">
        <div className="mx-auto max-w-5xl">
          <SectionTitle eyebrow="Roots" title="A short, honest history" intro="Numerology draws on very old ideas, but the system most people use today is surprisingly modern." />
          <ol className="grid gap-5 md:grid-cols-2">
            {HISTORY.map((h, i) => (
              <Reveal as="li" key={h.title} delay={(i % 2) * 0.06}>
                <div className="arcane-card static h-full p-6">
                  <p className="eyebrow mb-2">{h.when}</p>
                  <h3 className="mb-2 font-display text-2xl text-foreground">{h.title}</h3>
                  <p className="text-muted">{h.text}</p>
                </div>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      {/* The numbers */}
      <section id="numbers" className="scroll-mt-24 px-6 py-16">
        <div className="mx-auto max-w-6xl">
          <SectionTitle eyebrow="The numbers" title="One to nine, and the masters" intro="Every chart is written with these twelve numbers. Choose one to read its full meaning." />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {NUMBERS.map((m, i) => (
              <Reveal key={m.n} delay={(i % 3) * 0.05}>
                <Link href={`/grimoire/numerology/${m.slug}`} className="arcane-card group flex h-full items-center gap-5 p-5">
                  <Medallion n={m.n} className="transition-transform duration-500 group-hover:scale-105" />
                  <div className="min-w-0">
                    <p className="eyebrow mb-1">{m.master ? "Master number" : `Number ${m.n}`}</p>
                    <h3 className="font-display text-2xl font-semibold text-foreground">{m.title}</h3>
                    <p className="text-sm text-muted">{m.keywords.slice(0, 3).join(" · ")}</p>
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Chart parts */}
      <section className="px-6 py-16">
        <div className="mx-auto max-w-6xl">
          <SectionTitle eyebrow="Your chart" title="The core numbers" intro="Six numbers form the heart of a chart. Three come from your birth date, three from your name." />
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">{CORE_PARTS.map((p, i) => <PartCard key={p.key} p={p} i={i} />)}</div>
        </div>
      </section>

      {/* Worked example */}
      <section className="px-6 py-16">
        <div className="mx-auto max-w-4xl">
          <SectionTitle eyebrow="Worked example" title="Doing the sums" intro={`For an imaginary person, ${EXAMPLE.name}, born 14 July 1990.`} />
          <div className="grid gap-5 md:grid-cols-2">
            <Reveal>
              <div className="arcane-card static h-full p-6">
                <div className="mb-4 flex items-center gap-4"><Medallion n={lp.value} size="sm" /><h3 className="font-display text-2xl text-foreground">Life Path</h3></div>
                <ul className="space-y-1.5 font-mono text-sm text-muted">
                  <li>Month: {chainText(lp.month)}</li>
                  <li>Day: {chainText(lp.day)}</li>
                  <li>Year: {String(b.y).split("").join(" + ")} = {chainText(lp.year)}</li>
                  <li className="border-t border-border/60 pt-2 text-foreground">{lp.month.value} + {lp.day.value} + {lp.year.value} = {chainText(lp.final)}</li>
                </ul>
              </div>
            </Reveal>
            <Reveal delay={0.06}>
              <div className="arcane-card static h-full p-6">
                <div className="mb-4 flex items-center gap-4"><Medallion n={ex.value} size="sm" /><h3 className="font-display text-2xl text-foreground">Expression</h3></div>
                <ul className="space-y-1.5 font-mono text-sm text-muted">
                  {ex.words.map((w) => (
                    <li key={w.word}>{w.word}: {w.letters.map((l) => l.value).join("+")} = {chainText(w.reduced)}</li>
                  ))}
                  <li className="border-t border-border/60 pt-2 text-foreground">{ex.words.map((w) => w.reduced.value).join(" + ")} = {chainText(ex.final)}</li>
                </ul>
              </div>
            </Reveal>
          </div>
          <Reveal className="mt-6 text-center">
            <Link href="/grimoire/numerology/calculator" className="btn-ghost">Let the calculator do it for you <ArrowRight size={16} aria-hidden /></Link>
          </Reveal>
        </div>
      </section>

      {/* Letter charts */}
      <section className="px-6 py-16">
        <div className="mx-auto max-w-5xl">
          <SectionTitle eyebrow="Letters to numbers" title="The two alphabets" />
          <Reveal>
            <div className="arcane-card static overflow-x-auto p-6">
              <h3 className="mb-1 font-display text-2xl text-foreground">Pythagorean</h3>
              <p className="mb-4 text-sm text-muted">The standard for modern charts. Letters run 1 to 9 in order, then start again.</p>
              <table className="w-full min-w-[30rem] border-collapse text-center">
                <thead>
                  <tr>{PYTHAGOREAN_CHART.map((_, i) => <th key={i} scope="col" className="border-b border-signal/40 pb-2 font-display text-2xl text-signal">{i + 1}</th>)}</tr>
                </thead>
                <tbody>
                  {[0, 1, 2].map((r) => (
                    <tr key={r}>{PYTHAGOREAN_CHART.map((col, i) => <td key={i} className="py-1.5 font-mono text-foreground/90">{col[r] ?? ""}</td>)}</tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Reveal>
          <Reveal delay={0.06} className="mt-5">
            <div className="arcane-card static overflow-x-auto p-6">
              <h3 className="mb-1 font-display text-2xl text-foreground">Chaldean</h3>
              <p className="mb-4 text-sm text-muted">Popularised by Cheiro. Values follow sound rather than order, and 9 is held sacred and never assigned to a letter.</p>
              <table className="w-full min-w-[30rem] border-collapse text-center">
                <thead>
                  <tr>{CHALDEAN_CHART.map((_, i) => <th key={i} scope="col" className="border-b border-signal/40 pb-2 font-display text-2xl text-signal">{i + 1}</th>)}</tr>
                </thead>
                <tbody>
                  {[0, 1, 2, 3, 4].map((r) => (
                    <tr key={r}>{CHALDEAN_CHART.map((col, i) => <td key={i} className="py-1.5 font-mono text-foreground/90">{col[r] ?? ""}</td>)}</tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Master numbers & karmic debt */}
      <section className="px-6 py-16">
        <div className="mx-auto grid max-w-6xl gap-6 lg:grid-cols-2">
          <Reveal>
            <div className="arcane-card static h-full p-7">
              <p className="eyebrow mb-2">11 · 22 · 33</p>
              <h2 className="mb-4 font-display text-3xl font-semibold text-foreground">Master numbers</h2>
              <p className="mb-4 text-muted">
                When a calculation lands on 11, 22 or 33, it is not reduced further. These doubled numbers carry the qualities of
                their root (2, 4 and 6) at a higher intensity, with greater potential and greater pressure.
              </p>
              <p className="text-muted">
                Many people with a master number live it as its root for long stretches of life. That is not failure; the
                higher octave tends to open with maturity.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                {NUMBERS.filter((m) => m.master).map((m) => (
                  <Link key={m.n} href={`/grimoire/numerology/${m.slug}`} className="btn-ghost btn-sm">{m.n} · {m.title}</Link>
                ))}
              </div>
            </div>
          </Reveal>
          <Reveal delay={0.06}>
            <div className="arcane-card static h-full p-7">
              <p className="eyebrow mb-2">13 · 14 · 16 · 19</p>
              <h2 className="mb-4 font-display text-3xl font-semibold text-foreground">Karmic debt</h2>
              <p className="mb-5 text-muted">
                Four compound numbers are watched for on the way to a core number. Each points to a lesson that asks for
                conscious effort.
              </p>
              <dl className="space-y-3">
                {Object.entries(KARMIC_DEBT_TEXT).map(([k, v]) => (
                  <div key={k}>
                    <dt className="font-display text-lg text-signal">{v.title}</dt>
                    <dd className="text-sm text-muted">{v.text}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Deeper + cycles */}
      <section className="px-6 py-16">
        <div className="mx-auto max-w-6xl">
          <SectionTitle eyebrow="Going deeper" title="Hidden patterns in the name" />
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">{DEEPER_PARTS.map((p, i) => <PartCard key={p.key} p={p} i={i} />)}</div>
        </div>
      </section>

      <section className="px-6 py-16">
        <div className="mx-auto max-w-6xl">
          <SectionTitle eyebrow="Timing" title="Cycles and seasons" intro="Numerology also describes time: the nine-year cycle you move through, and four great chapters of life." />
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">{CYCLE_PARTS.map((p, i) => <PartCard key={p.key} p={p} i={i} />)}</div>
          <Reveal className="mt-10">
            <ol className="grid grid-cols-3 gap-2 sm:grid-cols-9" aria-label="The nine-year cycle">
              {NUMBERS.filter((m) => m.year).map((m) => (
                <li key={m.n} className="arcane-card static flex flex-col items-center p-3 text-center">
                  <span className="font-display text-3xl text-bright">{m.n}</span>
                  <span className="text-[11px] uppercase tracking-wider text-muted">{m.keywords[0]}</span>
                </li>
              ))}
            </ol>
          </Reveal>
        </div>
      </section>

      {/* Families */}
      <section className="px-6 py-16">
        <div className="mx-auto max-w-5xl">
          <SectionTitle eyebrow="Compatibility" title="The number families" intro="Traditionally the numbers fall into three families that share values and pace. Matching families tend to find rapport easily; different families tend to complete each other." />
          <div className="grid gap-5 md:grid-cols-3">
            {FAMILY_TEXT.map((f, i) => (
              <Reveal key={f.numbers} delay={i * 0.06}>
                <div className="arcane-card static h-full p-6 text-center">
                  <p className="font-display text-3xl text-bright">{f.numbers}</p>
                  <h3 className="mt-2 font-display text-xl text-foreground">{f.title}</h3>
                  <p className="mt-2 text-sm text-muted">{f.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
          <Reveal className="mt-8 text-center">
            <Link href="/grimoire/numerology/calculator?mode=compatibility" className="btn-ghost">Compare two people <ArrowRight size={16} aria-hidden /></Link>
          </Reveal>
        </div>
      </section>

      {/* FAQ */}
      <section className="px-6 py-16">
        <div className="mx-auto max-w-3xl">
          <SectionTitle eyebrow="Questions" title="Good to know" />
          <div className="space-y-3">
            {FAQ.map((f) => (
              <Reveal key={f.q}>
                <details className="arcane-card static group p-5">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-display text-xl text-foreground">
                    {f.q}
                    <span className="text-signal transition-transform group-open:rotate-45" aria-hidden>+</span>
                  </summary>
                  <p className="mt-3 text-muted">{f.a}</p>
                </details>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="px-6 pb-10 pt-16">
        <Reveal>
          <div className="arcane-card static mx-auto max-w-3xl px-6 py-12 text-center md:px-12">
            <Sparkles size={32} className="mx-auto mb-4 text-signal" aria-hidden />
            <h2 className="mb-3 text-3xl font-semibold text-foreground md:text-4xl">Find your numbers</h2>
            <p className="mx-auto mb-8 max-w-xl text-muted">
              The calculator builds your full chart in seconds, shows every step of the working, and runs entirely in your
              browser: nothing you type is sent or saved.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <Link href="/grimoire/numerology/calculator" className="btn-gold"><Calculator size={16} aria-hidden /> Open the calculator</Link>
              <Link href="/appointments" className="btn-ghost">Reserve a reading</Link>
            </div>
          </div>
        </Reveal>
        <p className="mx-auto mt-10 max-w-2xl text-center font-display text-lg italic text-muted">
          Numbers are a language for reflection, not a fixed fate. Take what resonates and leave the rest.
        </p>
      </section>
    </div>
  );
}

