"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, CalendarRange, HeartHandshake, Lock, Printer, RotateCcw, Sparkles, Type } from "lucide-react";
import { Medallion } from "@/components/numerology/medallion";
import { sparkleBurst } from "@/lib/magic-events";
import { BRING_KEY, readChartLink } from "@/lib/numerology-booking";
import {
  CHALLENGE_TEXT, CORE_PARTS, HARMONY_TEXT, KARMIC_DEBT_TEXT, KARMIC_LESSON_TEXT, meaning,
} from "@/data/numerology";
import {
  ageOn, analyseLetters, chainText, expressionNumber, fullChart, harmony, lifePath, parseDate, personalDay,
  personalMonth, personalYear, pinnaclesAndChallenges, reduce, rootOf, universalYear,
  type Chart, type Cycles, type NameNumber, type Reduction, type YMD, type YMode,
} from "@/lib/numerology";

export interface SavedProfile { id: string; label: string; birth_name: string; birth_date: string }
export interface SanctuaryProps { profiles: SavedProfile[] }

type Mode = "chart" | "cycles" | "compatibility" | "name";
const MODES: { id: Mode; label: string; Icon: typeof Sparkles }[] = [
  { id: "chart", label: "Full chart", Icon: Sparkles },
  { id: "cycles", label: "Year & cycles", Icon: CalendarRange },
  { id: "compatibility", label: "Compatibility", Icon: HeartHandshake },
  { id: "name", label: "Name & word", Icon: Type },
];
const isMode = (v: string | null): v is Mode => MODES.some((m) => m.id === v);

// ── Helpers ──────────────────────────────────────────────────────────────────────────

function today(): YMD {
  const d = new Date();
  return { y: d.getFullYear(), m: d.getMonth() + 1, d: d.getDate() };
}
const cmp = (a: YMD, b: YMD) => a.y - b.y || a.m - b.m || a.d - b.d;
const fmt = (b: YMD) => new Date(Date.UTC(b.y, b.m - 1, b.d)).toLocaleDateString(undefined, { timeZone: "UTC", day: "numeric", month: "long", year: "numeric" });
const MONTH = (m: number) => new Date(Date.UTC(2000, m - 1, 1)).toLocaleDateString(undefined, { timeZone: "UTC", month: "long" });

/** "13/4" for karmic debt, "11/2" for masters. */
function compoundOf(value: number, debt: number | null): string | undefined {
  // Only when the debt is the compound this number came from (a 13 inside one name of a 9 Expression is not "13/9").
  if (debt && rootOf(debt) === value) return `${debt}/${value}`;
  if (value > 9) return `${value}/${rootOf(value)}`;
  return undefined;
}

function checkBirth(s: string): { b: YMD } | { error: string } {
  const b = parseDate(s);
  if (!b) return { error: "Please enter a valid date of birth." };
  if (b.y < 1000) return { error: "Please check the year." };
  if (cmp(b, today()) > 0) return { error: "That date is in the future." };
  return { b };
}

const nameWorking = (n: NameNumber) => (
  <>
    {n.words.map((w) => (
      <li key={w.word + w.total}>{w.word}: {w.letters.map((l) => `${l.letter}${l.value}`).join(" ")} = {chainText(w.reduced)}</li>
    ))}
    <li className="text-foreground">Total: {n.words.map((w) => w.reduced.value).join(" + ")} = {chainText(n.final)}</li>
  </>
);

// ── Small pieces ─────────────────────────────────────────────────────────────────────

function PrivacyNote() {
  return (
    <p className="mt-4 flex items-start gap-2 text-xs text-faint">
      <Lock size={13} className="mt-0.5 shrink-0" aria-hidden />
      Calculated in your browser. Nothing you type is sent anywhere or saved.
    </p>
  );
}

function NumberCard({ label, from, value, compound, text, working, delay = 0 }: {
  label: string; from?: string; value: number; compound?: string; text: string; working?: ReactNode; delay?: number;
}) {
  const m = meaning(value);
  return (
    <motion.article initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay }}
      className="arcane-card static flex h-full flex-col p-5 sm:p-6">
      <div className="flex items-center gap-4">
        <Medallion n={value} compound={compound} />
        <div className="min-w-0">
          <p className="eyebrow">{label}</p>
          <h3 className="font-display text-2xl font-semibold leading-tight text-foreground">{m.title}</h3>
          {from ? <p className="text-xs text-faint">{from}</p> : null}
        </div>
      </div>
      <p className="mt-4 text-muted">{text}</p>
      <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-4">
        {working ? (
          <details className="group text-sm">
            <summary className="cursor-pointer list-none text-signal hover:text-bright">
              <span className="group-open:hidden">Show the working</span><span className="hidden group-open:inline">Hide the working</span>
            </summary>
            <ul className="mt-2 space-y-1 break-words font-mono text-xs text-muted">{working}</ul>
          </details>
        ) : <span />}
        <Link href={`/grimoire/numerology/${m.slug}`} className="text-sm text-signal hover:text-bright">More about {m.n} →</Link>
      </div>
    </motion.article>
  );
}

function SectionHeading({ eyebrow, title, children }: { eyebrow: string; title: string; children?: ReactNode }) {
  return (
    <div className="mb-5 mt-14">
      <p className="eyebrow mb-1">{eyebrow}</p>
      <h2 className="font-display text-3xl font-semibold text-foreground">{title}</h2>
      {children ? <p className="mt-2 max-w-3xl text-muted">{children}</p> : null}
    </div>
  );
}

function Timeline({ cycles, age }: { cycles: Cycles; age: number }) {
  return (
    <ol className="space-y-3">
      {cycles.pinnacles.map((p, i) => {
        const c = cycles.challenges[i];
        const now = age >= p.from && (p.to === null || age <= p.to);
        const pm = meaning(p.number);
        return (
          <li key={i} className={`arcane-card static grid gap-4 p-5 sm:grid-cols-[8rem_1fr_1fr] ${now ? "!border-signal/70 shadow-[0_0_30px_-10px_rgb(var(--signal-rgb)/0.6)]" : ""}`}>
            <div>
              <p className="eyebrow">Chapter {i + 1}</p>
              <p className="font-display text-xl text-foreground">{p.to === null ? `Age ${p.from}+` : `Ages ${p.from}–${p.to}`}</p>
              {now ? <p className="mt-1 text-xs font-medium uppercase tracking-wider text-signal">You are here</p> : null}
            </div>
            <div className="flex gap-3">
              <Medallion n={p.number} size="sm" />
              <div><p className="text-sm text-foreground">Pinnacle {p.number} · {pm.title}</p><p className="text-sm text-muted">{pm.keywords.slice(0, 3).join(", ")}</p></div>
            </div>
            <div className="flex gap-3">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-border font-display text-2xl text-muted">{c.number}</span>
              <p className="text-sm text-muted"><span className="text-foreground">Challenge {c.number}.</span> {CHALLENGE_TEXT[c.number]}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

function NowCycle({ b, on }: { b: YMD; on: YMD }) {
  const py = personalYear(b, on.y);
  const pm = personalMonth(py.value, on.m);
  const pd = personalDay(pm, on.d);
  const items = [
    { label: `Personal Year ${on.y}`, n: py.value, text: meaning(py.value).year ?? "", working: `${py.parts.join(" + ")} = ${chainText(reduce(py.total, false))}` },
    { label: `Personal Month · ${MONTH(on.m)}`, n: pm, text: `A month coloured by ${meaning(pm).keywords.slice(0, 2).join(" and ").toLowerCase()}.`, working: `${py.value} + ${on.m} = ${chainText(reduce(py.value + on.m, false))}` },
    { label: `Personal Day · ${fmt(on)}`, n: pd, text: `A day for ${meaning(pd).keywords.slice(0, 2).join(" and ").toLowerCase()}.`, working: `${pm} + ${on.d} = ${chainText(reduce(pm + on.d, false))}` },
  ];
  return (
    <div className="grid gap-4 md:grid-cols-3">
      {items.map((it, i) => (
        <NumberCard key={it.label} label={it.label} value={it.n} text={it.text} working={<li>{it.working}</li>} delay={i * 0.06} />
      ))}
    </div>
  );
}

function YearStrip({ b, year }: { b: YMD; year: number }) {
  const years = Array.from({ length: 9 }, (_, i) => year - 2 + i);
  return (
    <ol className="grid grid-cols-3 gap-2 sm:grid-cols-9" aria-label="Your nine-year cycle">
      {years.map((y) => {
        const n = personalYear(b, y).value;
        const here = y === year;
        return (
          <li key={y} className={`arcane-card static flex flex-col items-center p-3 text-center ${here ? "!border-signal/70 bg-signal/10" : ""}`} aria-current={here ? "true" : undefined}>
            <span className="text-[11px] text-faint">{y}</span>
            <span className={`font-display text-3xl ${here ? "text-bright" : "text-foreground/80"}`}>{n}</span>
            <span className="text-[10px] uppercase tracking-wider text-muted">{meaning(n).keywords[0]}</span>
          </li>
        );
      })}
    </ol>
  );
}

function Results({ children, onReset, title, sub }: { children: ReactNode; onReset: () => void; title: string; sub?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    ref.current?.focus({ preventScroll: true });
  }, []);
  return (
    <section ref={ref} tabIndex={-1} aria-live="polite" className="mt-12 scroll-mt-24 outline-none">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-signal/30 pb-5">
        <div>
          <p className="eyebrow mb-1">Your reading</p>
          <h2 className="text-gilded font-display text-4xl font-semibold">{title}</h2>
          {sub ? <p className="mt-1 text-muted">{sub}</p> : null}
        </div>
        <div className="num-no-print flex gap-2">
          <button type="button" className="btn-ghost btn-sm" onClick={() => window.print()}><Printer size={14} aria-hidden /> Print or save PDF</button>
          <button type="button" className="btn-ghost btn-sm" onClick={onReset}><RotateCcw size={14} aria-hidden /> Start again</button>
        </div>
      </div>
      {children}
    </section>
  );
}

function burst(e: React.FormEvent<HTMLFormElement>) {
  const btn = e.currentTarget.querySelector<HTMLButtonElement>("button[type=submit]");
  if (!btn) return;
  const r = btn.getBoundingClientRect();
  sparkleBurst(r.left + r.width / 2, r.top + r.height / 2, 22);
}

// ── Full chart ───────────────────────────────────────────────────────────────────────

/** A chart opened from a link (e.g. from a booking): details travel in the #fragment, never to the server. */
function chartFromLink() {
  if (typeof window === "undefined") return null;
  const input = readChartLink(window.location.hash);
  const b = input ? parseDate(input.birth_date) : null;
  const chart = input && b ? fullChart(input.birth_name, b, { currentName: input.current_name ?? undefined }) : null;
  return input && chart ? { input, chart } : null;
}

function ChartMode({ sanctuary }: { sanctuary?: SanctuaryProps }) {
  // The calculator renders only in the browser (it sits behind a Suspense boundary), so reading the URL here is safe.
  const [linked] = useState(chartFromLink);
  const [name, setName] = useState(linked?.input.birth_name ?? "");
  const [date, setDate] = useState(linked?.input.birth_date ?? "");
  const [current, setCurrent] = useState(linked?.input.current_name ?? "");
  const [yMode, setYMode] = useState<YMode>("auto");
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<SavedProfile[]>(sanctuary?.profiles ?? []);
  const [result, setResult] = useState<{ chart: Chart; on: YMD; key: number; current: string } | null>(() =>
    linked ? { chart: linked.chart, on: today(), key: 1, current: linked.input.current_name ?? "" } : null);

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    if (!expressionNumber(name)) return setError("Please enter your name using the letters A to Z (accents are fine).");
    const d = checkBirth(date);
    if ("error" in d) return setError(d.error);
    const chart = fullChart(name, d.b, { yMode, currentName: current });
    if (!chart) return setError("Please enter your name using the letters A to Z (accents are fine).");
    burst(e);
    setResult({ chart, on: today(), key: Date.now(), current: current.trim() });
  }

  return (
    <>
      <form onSubmit={submit} className="arcane-card static num-no-print p-6 sm:p-8" noValidate>
        {sanctuary && saved.length ? (
          <div className="mb-5">
            <label htmlFor="nc-saved" className="label">Use someone you have saved</label>
            <select id="nc-saved" className="field" defaultValue="" onChange={(e) => {
              const p = saved.find((x) => x.id === e.target.value);
              if (p) { setName(p.birth_name); setDate(p.birth_date); setResult(null); }
            }}>
              <option value="">Choose a person…</option>
              {saved.map((p) => (<option key={p.id} value={p.id}>{p.label} · {p.birth_name}</option>))}
            </select>
          </div>
        ) : null}
        <div className="grid gap-5 md:grid-cols-[1.4fr_1fr]">
          <div>
            <label htmlFor="nc-name" className="label">Full name at birth</label>
            <input id="nc-name" className="field" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="First, middle and last names" required />
            <p className="mt-1 text-xs text-faint">As written on your birth certificate, including middle names.</p>
          </div>
          <div>
            <label htmlFor="nc-date" className="label">Date of birth</label>
            <input id="nc-date" type="date" className="field" value={date} onChange={(e) => setDate(e.target.value)} required min="1000-01-01" />
          </div>
        </div>
        <details className="mt-5 text-sm">
          <summary className="cursor-pointer text-signal hover:text-bright">More options</summary>
          <div className="mt-4 grid gap-5 md:grid-cols-2">
            <div>
              <label htmlFor="nc-current" className="label">Name you use now (optional)</label>
              <input id="nc-current" className="field" value={current} onChange={(e) => setCurrent(e.target.value)} placeholder="A married, chosen or shortened name" />
            </div>
            <fieldset>
              <legend className="label">Treat the letter Y as</legend>
              <div className="flex flex-wrap gap-2">
                {(["auto", "vowel", "consonant"] as const).map((v) => (
                  <label key={v} className={`inline-flex min-h-10 cursor-pointer items-center rounded-full border px-3.5 py-1.5 text-sm ${yMode === v ? "border-signal bg-signal/15 text-bright" : "border-border text-muted"}`}>
                    <input type="radio" name="ymode" value={v} checked={yMode === v} onChange={() => setYMode(v)} className="sr-only" />
                    {v === "auto" ? "Decide by sound" : v === "vowel" ? "Always a vowel" : "Always a consonant"}
                  </label>
                ))}
              </div>
            </fieldset>
          </div>
        </details>
        {error ? <p role="alert" className="mt-4 text-sm text-danger">{error}</p> : null}
        <button type="submit" className="btn-gold mt-6 w-full sm:w-auto"><Sparkles size={16} aria-hidden /> Reveal my numbers</button>
        <PrivacyNote />
      </form>

      {result ? <ChartResults key={result.key} chart={result.chart} on={result.on} currentName={result.current} savable={sanctuary ? { exists: saved.some((p) => p.birth_name.trim().toLowerCase() === result.chart.name.trim().toLowerCase() && p.birth_date === `${result.chart.birth.y}-${String(result.chart.birth.m).padStart(2, "0")}-${String(result.chart.birth.d).padStart(2, "0")}`), onSaved: (p) => setSaved((l) => [...l, p]) } : undefined} onReset={() => { setResult(null); window.scrollTo({ top: 0, behavior: "smooth" }); }} /> : null}
    </>
  );
}

function ChartResults({ chart, on, currentName, onReset, savable }: { chart: Chart; on: YMD; currentName: string; onReset: () => void; savable?: { exists: boolean; onSaved: (p: SavedProfile) => void } }) {
  const router = useRouter();
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | string>("idle");
  async function saveToPeople() {
    setSaveState("saving");
    const d = `${chart.birth.y}-${String(chart.birth.m).padStart(2, "0")}-${String(chart.birth.d).padStart(2, "0")}`;
    try {
      const res = await fetch("/api/client/codex", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ label: chart.name.trim().split(/\s+/)[0].slice(0, 60), birth_name: chart.name.trim(), birth_date: d }) });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) return setSaveState(body.error || "Could not save");
      savable?.onSaved(body); setSaveState("saved");
    } catch { setSaveState("Could not save"); }
  }
  // Hand the details to the booking form in this tab only, then go and book.
  function bring() {
    const d = `${chart.birth.y}-${String(chart.birth.m).padStart(2, "0")}-${String(chart.birth.d).padStart(2, "0")}`;
    try { sessionStorage.setItem(BRING_KEY, JSON.stringify({ n: chart.name.trim(), d, c: currentName || undefined })); } catch {}
    router.push("/appointments");
  }
  const lp = chart.lifePath;
  const part = (k: string) => CORE_PARTS.find((p) => p.key === k)!;
  const age = ageOn(chart.birth, on);
  const core = [
    { k: "lifePath", value: lp.value, debt: lp.karmicDebt, text: meaning(lp.value).lifePath,
      working: <><li>Month {chart.birth.m}: {chainText(lp.month)}</li><li>Day {chart.birth.d}: {chainText(lp.day)}</li><li>Year {chart.birth.y}: {chainText(lp.year)}</li><li className="text-foreground">{lp.month.value} + {lp.day.value} + {lp.year.value} = {chainText(lp.final)}</li></> },
    { k: "expression", value: chart.expression.value, debt: chart.expression.karmicDebt, text: meaning(chart.expression.value).expression, working: nameWorking(chart.expression) },
    chart.soulUrge ? { k: "soulUrge", value: chart.soulUrge.value, debt: chart.soulUrge.karmicDebt, text: meaning(chart.soulUrge.value).soulUrge, working: nameWorking(chart.soulUrge) } : null,
    chart.personality ? { k: "personality", value: chart.personality.value, debt: chart.personality.karmicDebt, text: meaning(chart.personality.value).personality, working: nameWorking(chart.personality) } : null,
    { k: "birthday", value: chart.birthday.value, debt: chart.birthday.karmicDebt, text: `${part("birthday").what} Yours carries the gifts of ${meaning(chart.birthday.value).title.replace(/^The /, "the ")}: ${meaning(chart.birthday.value).gifts[0].toLowerCase()}.`, working: <li>Day {chart.birth.d}: {chainText(chart.birthday)}</li> },
    { k: "maturity", value: chart.maturity.value, debt: chart.maturity.karmicDebt, text: `${part("maturity").what} You are growing into ${meaning(chart.maturity.value).title.replace(/^The /, "the ")}: ${meaning(chart.maturity.value).keywords.slice(0, 3).join(", ").toLowerCase()}.`, working: <li>{lp.value} + {chart.expression.value} = {chainText(chart.maturity)}</li> },
  ].filter(Boolean) as { k: string; value: number; debt: number | null; text: string; working: ReactNode }[];

  const max = Math.max(...chart.inclusion.slice(1));
  const valueOf = (where: string) => core.find((c) => part(c.k).title.startsWith(where))?.value;
  return (
    <Results title={chart.name.trim()} sub={`Born ${fmt(chart.birth)}`} onReset={onReset}>
      <SectionHeading eyebrow="The heart of the chart" title="Core numbers" />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {core.map((c, i) => (
          <NumberCard key={c.k} label={part(c.k).title} from={part(c.k).from} value={c.value} compound={compoundOf(c.value, c.debt)} text={c.text} working={c.working} delay={i * 0.06} />
        ))}
      </div>

      {chart.current ? (
        <div className="mt-4">
          <NumberCard label="Current name expression" from={`From “${chart.current.words.map((w) => w.word).join(" ")}”`} value={chart.current.value}
            compound={compoundOf(chart.current.value, chart.current.karmicDebt)}
            text={chart.current.value === chart.expression.value
              ? "Your current name carries the same number as your birth name: the way you show up now matches your original blueprint."
              : `Your birth name gives ${chart.expression.value}, while the name you use now gives ${chart.current.value}. The birth name is the deeper blueprint; the current name colours how you express it day to day. ${meaning(chart.current.value).expression}`}
            working={nameWorking(chart.current)} />
        </div>
      ) : null}

      <SectionHeading eyebrow="Beneath the surface" title="Deeper patterns">
        Lessons, passions and the balance of numbers in your name.
      </SectionHeading>
      <div className="grid gap-4 lg:grid-cols-2">
        <article className="arcane-card static p-6">
          <h3 className="mb-3 font-display text-2xl text-foreground">Karmic debt</h3>
          {chart.karmicDebts.length ? (
            <ul className="space-y-3">
              {chart.karmicDebts.map((d) => (
                <li key={d.where + d.number}>
                  <p className="font-display text-lg text-signal">{KARMIC_DEBT_TEXT[d.number].title} <span className="text-sm text-faint">in your {d.where}{d.number && rootOf(d.number) !== valueOf(d.where) ? " (within one of your names)" : ""}</span></p>
                  <p className="text-sm text-muted">{KARMIC_DEBT_TEXT[d.number].text}</p>
                </li>
              ))}
            </ul>
          ) : <p className="text-muted">None of 13, 14, 16 or 19 appears in your core numbers.</p>}
        </article>
        <article className="arcane-card static p-6">
          <h3 className="mb-3 font-display text-2xl text-foreground">Karmic lessons</h3>
          {chart.karmicLessons.length ? (
            <ul className="space-y-2">
              {chart.karmicLessons.map((n) => (
                <li key={n} className="flex gap-3"><span className="font-display text-xl text-signal">{n}</span><span className="text-sm text-muted">{KARMIC_LESSON_TEXT[n]}</span></li>
              ))}
            </ul>
          ) : <p className="text-muted">Every number from 1 to 9 appears in your name. You have no karmic lessons: a broad set of resources to draw on.</p>}
        </article>
        <article className="arcane-card static p-6">
          <h3 className="mb-1 font-display text-2xl text-foreground">Inclusion chart</h3>
          <p className="mb-4 text-sm text-muted">How many letters of your name carry each number.</p>
          <div className="num-inclusion max-w-xs">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => {
              const c = chart.inclusion[n];
              return (
                <div key={n} className={`flex flex-col items-center rounded-xl border p-2 ${c === 0 ? "border-dashed border-border/70 opacity-60" : c === max ? "border-signal/70 bg-signal/15" : "border-border"}`}
                  aria-label={`${n}: ${c} letter${c === 1 ? "" : "s"}`}>
                  <span className="text-xs text-faint">{n}</span>
                  <span className={`font-display text-2xl ${c === max ? "text-bright" : "text-foreground"}`}>{c}</span>
                </div>
              );
            })}
          </div>
        </article>
        <article className="arcane-card static space-y-4 p-6">
          {chart.hiddenPassion ? (
            <div>
              <h3 className="font-display text-xl text-foreground">Hidden Passion: {chart.hiddenPassion.numbers.join(" & ")}</h3>
              <p className="text-sm text-muted">
                {chart.hiddenPassion.numbers.map((n) => meaning(n).title).join(" and ")} appears most often in your name ({chart.hiddenPassion.count} letters):
                a strong pull towards {meaning(chart.hiddenPassion.numbers[0]).keywords.slice(0, 2).join(" and ").toLowerCase()}.
              </p>
            </div>
          ) : null}
          <div>
            <h3 className="font-display text-xl text-foreground">Balance: {chart.balance.value}</h3>
            <p className="text-sm text-muted">
              From your initials {chart.balance.initials.split("").join(".")}. Under pressure, lean on {meaning(chart.balance.value).keywords.slice(0, 2).join(" and ").toLowerCase()}:
              {" "}{meaning(chart.balance.value).gifts[0].toLowerCase()}.
            </p>
          </div>
          <div>
            <h3 className="font-display text-xl text-foreground">Subconscious Self: {chart.subconsciousSelf}</h3>
            <p className="text-sm text-muted">
              {chart.subconsciousSelf >= 8 ? "You have many inner resources to draw on, and tend to stay steady in a crisis."
                : chart.subconsciousSelf >= 6 ? "You generally cope well, with a few areas where you may need to reach for support or skills consciously."
                  : "You may feel thrown by sudden change at times; knowing your karmic lessons helps you prepare."}
            </p>
          </div>
        </article>
      </div>

      <SectionHeading eyebrow="Timing" title="Where you are now">
        Your cycles today, {fmt(on)}, and the four great chapters of your life.
      </SectionHeading>
      <NowCycle b={chart.birth} on={on} />
      <div className="mt-6"><YearStrip b={chart.birth} year={on.y} /></div>
      <h3 className="mb-4 mt-10 font-display text-2xl text-foreground">Pinnacles and challenges</h3>
      <Timeline cycles={chart.cycles} age={age} />

      <p className="mx-auto mt-12 max-w-2xl text-center font-display text-lg italic text-muted">
        Numbers describe tendencies, not certainties. Keep what rings true, question what does not, and let it start a conversation with yourself.
      </p>
      <div className="num-no-print mt-6 flex flex-wrap justify-center gap-3">
        <button type="button" className="btn-gold" onClick={bring}><Sparkles size={16} aria-hidden /> Bring these numbers to a reading</button>
        {savable && !savable.exists && saveState !== "saved" ? <button type="button" className="btn-ghost" disabled={saveState === "saving"} onClick={saveToPeople}>{saveState === "saving" ? "Saving…" : "Save to my people"}</button> : null}
        {savable && (savable.exists || saveState === "saved") ? <Link href="/client/codex" className="btn-ghost">Saved: see my people</Link> : null}
        {saveState !== "idle" && saveState !== "saving" && saveState !== "saved" ? <p role="alert" className="w-full text-center text-sm text-danger">{saveState}</p> : null}
        <Link href="/grimoire/numerology" className="btn-ghost">Read the numerology guide <ArrowRight size={16} aria-hidden /></Link>
      </div>
    </Results>
  );
}

// ── Cycles ───────────────────────────────────────────────────────────────────────────

function CyclesMode() {
  const [date, setDate] = useState("");
  const [onDate, setOnDate] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ b: YMD; on: YMD; key: number } | null>(null);

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const d = checkBirth(date);
    if ("error" in d) return setError(d.error);
    const on = onDate ? parseDate(onDate) : today();
    if (!on) return setError("Please enter a valid date to look at.");
    if (cmp(on, d.b) < 0) return setError("Choose a date after your birth.");
    burst(e);
    setResult({ b: d.b, on, key: Date.now() });
  }

  return (
    <>
      <form onSubmit={submit} className="arcane-card static num-no-print p-6 sm:p-8" noValidate>
        <div className="grid gap-5 md:grid-cols-2">
          <div>
            <label htmlFor="cy-date" className="label">Date of birth</label>
            <input id="cy-date" type="date" className="field" value={date} onChange={(e) => setDate(e.target.value)} required />
          </div>
          <div>
            <label htmlFor="cy-on" className="label">Date to look at (optional)</label>
            <input id="cy-on" type="date" className="field" value={onDate} onChange={(e) => setOnDate(e.target.value)} />
            <p className="mt-1 text-xs text-faint">Leave empty for today. Try a birthday, a move or a new year.</p>
          </div>
        </div>
        {error ? <p role="alert" className="mt-4 text-sm text-danger">{error}</p> : null}
        <button type="submit" className="btn-gold mt-6 w-full sm:w-auto"><CalendarRange size={16} aria-hidden /> Show my cycles</button>
        <PrivacyNote />
      </form>
      {result ? (
        <Results key={result.key} title={`Your cycles on ${fmt(result.on)}`} sub={`Born ${fmt(result.b)} · Universal Year ${universalYear(result.on.y)}`} onReset={() => setResult(null)}>
          <SectionHeading eyebrow="Personal cycles" title="Year, month and day" />
          <NowCycle b={result.b} on={result.on} />
          <SectionHeading eyebrow="The nine-year rhythm" title="Your years around this one">
            Each year moves one step through the cycle, from beginnings at 1 to completion at 9.
          </SectionHeading>
          <YearStrip b={result.b} year={result.on.y} />
          <SectionHeading eyebrow="Life chapters" title="Pinnacles and challenges">
            Your Life Path is {lifePath(result.b).value}. You are {ageOn(result.b, result.on)} on this date.
          </SectionHeading>
          <Timeline cycles={pinnaclesAndChallenges(result.b)} age={ageOn(result.b, result.on)} />
        </Results>
      ) : null}
    </>
  );
}

// ── Compatibility ────────────────────────────────────────────────────────────────────

interface Person { name: string; date: string }

function CompatibilityMode() {
  const [p, setP] = useState<[Person, Person]>([{ name: "", date: "" }, { name: "", date: "" }]);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ people: { label: string; b: YMD; lp: number; ex: NameNumber | null }[]; key: number } | null>(null);
  const set = (i: 0 | 1, k: keyof Person, v: string) => setP((cur) => { const n = [...cur] as [Person, Person]; n[i] = { ...n[i], [k]: v }; return n; });

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const people = [];
    for (const [i, person] of p.entries()) {
      const d = checkBirth(person.date);
      if ("error" in d) return setError(`${person.name.trim() || `Person ${i + 1}`}: ${d.error}`);
      people.push({ label: person.name.trim() || `Person ${i + 1}`, b: d.b, lp: lifePath(d.b).value, ex: person.name.trim() ? expressionNumber(person.name) : null });
    }
    burst(e);
    setResult({ people, key: Date.now() });
  }

  const label = { same: "Same root", family: "Same family", complement: "Complementary" } as const;
  return (
    <>
      <form onSubmit={submit} className="arcane-card static num-no-print p-6 sm:p-8" noValidate>
        <div className="grid gap-8 md:grid-cols-2">
          {([0, 1] as const).map((i) => (
            <fieldset key={i} className="space-y-4">
              <legend className="mb-2 font-display text-xl text-foreground">{i === 0 ? "First person" : "Second person"}</legend>
              <div>
                <label htmlFor={`cp-name-${i}`} className="label">Full name at birth (optional)</label>
                <input id={`cp-name-${i}`} className="field" value={p[i].name} onChange={(e) => set(i, "name", e.target.value)} />
              </div>
              <div>
                <label htmlFor={`cp-date-${i}`} className="label">Date of birth</label>
                <input id={`cp-date-${i}`} type="date" className="field" value={p[i].date} onChange={(e) => set(i, "date", e.target.value)} required />
              </div>
            </fieldset>
          ))}
        </div>
        {error ? <p role="alert" className="mt-4 text-sm text-danger">{error}</p> : null}
        <button type="submit" className="btn-gold mt-6 w-full sm:w-auto"><HeartHandshake size={16} aria-hidden /> Compare</button>
        <PrivacyNote />
      </form>
      {result ? (() => {
        const [a, b] = result.people;
        const h = harmony(a.lp, b.lp);
        const hx = a.ex && b.ex ? harmony(a.ex.value, b.ex.value) : null;
        return (
          <Results key={result.key} title={`${a.label} & ${b.label}`} onReset={() => setResult(null)}>
            <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.5 }}
              className="arcane-card static mt-8 flex flex-col items-center gap-6 p-8 text-center sm:flex-row sm:justify-center sm:gap-10">
              <div className="flex flex-col items-center gap-2"><Medallion n={a.lp} size="lg" compound={compoundOf(a.lp, null)} /><p className="mt-2 text-sm text-muted">{a.label}</p></div>
              <div>
                <p className="font-display text-5xl text-signal" aria-hidden>&amp;</p>
                <p className="mt-2 rounded-full border border-signal/50 bg-signal/10 px-4 py-1 text-sm text-bright">{label[h]}</p>
              </div>
              <div className="flex flex-col items-center gap-2"><Medallion n={b.lp} size="lg" compound={compoundOf(b.lp, null)} /><p className="mt-2 text-sm text-muted">{b.label}</p></div>
            </motion.div>
            <p className="mx-auto mt-6 max-w-3xl text-center text-lg text-muted">{HARMONY_TEXT[h]}</p>
            <div className="mt-8 grid gap-4 md:grid-cols-2">
              {[a, b].map((x, i) => (
                <NumberCard key={i} label={`${x.label} · Life Path in love`} value={x.lp} text={meaning(x.lp).love} delay={i * 0.06} />
              ))}
            </div>
            {hx && a.ex && b.ex ? (
              <div className="arcane-card static mt-4 p-6">
                <h3 className="font-display text-2xl text-foreground">Expression numbers: {a.ex.value} &amp; {b.ex.value} <span className="text-base text-signal">· {label[hx]}</span></h3>
                <p className="mt-2 text-muted">How you each act on the world. {HARMONY_TEXT[hx]}</p>
              </div>
            ) : null}
            <p className="mx-auto mt-10 max-w-2xl text-center font-display text-lg italic text-muted">
              Any pairing can thrive. Numbers describe the dynamics between you; care, honesty and choice decide the rest.
            </p>
          </Results>
        );
      })() : null}
    </>
  );
}

// ── Name & word ──────────────────────────────────────────────────────────────────────

function NameMode() {
  const [text, setText] = useState("");
  const [result, setResult] = useState<{ text: string; key: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!expressionNumber(text)) return setError("Enter a name or word using the letters A to Z.");
    setError(null);
    burst(e);
    setResult({ text, key: Date.now() });
  }

  return (
    <>
      <form onSubmit={submit} className="arcane-card static num-no-print p-6 sm:p-8" noValidate>
        <label htmlFor="nm-text" className="label">Any name or word</label>
        <input id="nm-text" className="field" value={text} onChange={(e) => setText(e.target.value)} placeholder="A business, a pen name, a house, a baby name…" />
        <p className="mt-1 text-xs text-faint">See its number in both the Pythagorean and Chaldean systems, letter by letter.</p>
        {error ? <p role="alert" className="mt-4 text-sm text-danger">{error}</p> : null}
        <button type="submit" className="btn-gold mt-6 w-full sm:w-auto"><Type size={16} aria-hidden /> Find its number</button>
        <PrivacyNote />
      </form>
      {result ? (() => {
        const py = expressionNumber(result.text)!;
        const pyLetters = analyseLetters(result.text);
        const chLetters = analyseLetters(result.text, "chaldean");
        const chTotal = chLetters.flat().reduce((t, l) => t + l.value, 0);
        const ch: Reduction = reduce(chTotal, false);
        const systems = [
          { title: "Pythagorean", value: py.value, compound: compoundOf(py.value, py.karmicDebt), letters: pyLetters, line: `${py.words.map((w) => w.reduced.value).join(" + ")} = ${chainText(py.final)}`, note: "The modern Western standard." },
          { title: "Chaldean", value: ch.value, compound: chTotal > 9 ? `${chTotal}/${ch.value}` : undefined, letters: chLetters, line: `${chLetters.flat().map((l) => l.value).join(" + ")} = ${chainText(ch)}`, note: "Cheiro read meaning in the compound number (before reducing) as well as the final digit." },
        ];
        return (
          <Results key={result.key} title={`“${result.text.trim()}”`} onReset={() => setResult(null)}>
            <div className="mt-8 grid gap-4 md:grid-cols-2">
              {systems.map((s, i) => (
                <motion.article key={s.title} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }} className="arcane-card static p-6">
                  <div className="flex items-center gap-4">
                    <Medallion n={s.value} compound={s.compound} />
                    <div>
                      <p className="eyebrow">{s.title}</p>
                      <h3 className="font-display text-2xl text-foreground">{meaning(s.value).title}</h3>
                      <p className="text-xs text-faint">{s.note}</p>
                    </div>
                  </div>
                  <div className="mt-5 flex flex-wrap gap-x-4 gap-y-3">
                    {s.letters.map((w, wi) => (
                      <div key={wi} className="flex gap-1">
                        {w.map((l, li) => (
                          <span key={li} className="flex w-7 flex-col items-center rounded-md border border-border/70 py-1 text-center">
                            <span className="text-sm text-foreground">{l.letter}</span>
                            <span className="text-[11px] text-signal">{l.value}</span>
                          </span>
                        ))}
                      </div>
                    ))}
                  </div>
                  <p className="mt-4 break-words font-mono text-xs text-muted">{s.line}</p>
                </motion.article>
              ))}
            </div>
            <div className="arcane-card static mt-4 p-6">
              <h3 className="font-display text-2xl text-foreground">The energy of {py.value}</h3>
              <p className="mt-2 text-muted">{meaning(py.value).essence}</p>
              <p className="mt-3 text-muted"><span className="text-foreground">As a name:</span> {meaning(py.value).expression}</p>
              <Link href={`/grimoire/numerology/${meaning(py.value).slug}`} className="mt-4 inline-block text-sm text-signal hover:text-bright">More about {py.value} →</Link>
            </div>
          </Results>
        );
      })() : null}
    </>
  );
}

// ── Shell ────────────────────────────────────────────────────────────────────────────

export function NumerologyCalculator({ sanctuary }: { sanctuary?: SanctuaryProps } = {}) {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const fromUrl = params.get("mode");
  const mode: Mode = isMode(fromUrl) ? fromUrl : "chart";
  const choose = (m: Mode) => router.replace(m === "chart" ? pathname : `${pathname}?mode=${m}`, { scroll: false });

  return (
    <div>
      <div role="tablist" aria-label="Calculator" className="num-no-print mb-6 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
        {MODES.map(({ id, label, Icon }) => (
          <button key={id} type="button" role="tab" id={`tab-${id}`} aria-controls={`panel-${id}`} aria-selected={mode === id} onClick={() => choose(id)}
            className={`press inline-flex min-h-11 items-center justify-center gap-2 rounded-full border px-4 py-2 text-sm transition-colors ${mode === id ? "border-signal bg-signal/15 text-bright" : "border-border text-muted hover:border-signal/50 hover:text-foreground"}`}>
            <Icon size={15} aria-hidden /> {label}
          </button>
        ))}
      </div>
      <AnimatePresence mode="wait">
        <motion.div key={mode} id={`panel-${mode}`} role="tabpanel" aria-labelledby={`tab-${mode}`}
          initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.25 }}>
          {mode === "chart" ? <ChartMode sanctuary={sanctuary} /> : mode === "cycles" ? <CyclesMode /> : mode === "compatibility" ? <CompatibilityMode /> : <NameMode />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
