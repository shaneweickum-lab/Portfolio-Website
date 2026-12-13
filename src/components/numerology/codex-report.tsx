"use client";

import { useMemo, useState } from "react";
import { BIBLIOGRAPHY } from "@/lib/codex/bibliography";
import { chaldeanBirth, chaldeanName } from "@/lib/codex/chaldean";
import { gematria } from "@/lib/codex/gematria";
import { LOSHU, loShuGrid, loShuResult } from "@/lib/codex/loshu";
import { pythagoreanProfile } from "@/lib/codex/pythagorean";
import { runicResults } from "@/lib/codex/runic/calculate";
import { resolveRunes, transliterate } from "@/lib/codex/runic/transliterate";
import { METHODOLOGIES } from "@/lib/codex/methodologies";
import { CLASS_LABEL, type CalculationResult } from "@/lib/codex/types";
import { parseDate } from "@/lib/numerology";
import { lifetimeJourney } from "@/lib/codex/visual";
import { Fingerprint, Journey, Mandala, Wheel } from "@/components/numerology/codex-visuals";
import { Result } from "@/components/numerology/codex-result";

const chain = (r: CalculationResult) => (r.reductionChain.length > 1 ? r.reductionChain.join(" → ") : String(r.reductionChain[0] ?? "—"));

function Table({ rows }: { rows: CalculationResult[] }) {
  return (
    <table className="w-full text-left text-sm">
      <thead><tr className="text-faint"><th className="py-1 pr-3 font-normal">Number</th><th className="pr-3 font-normal">Value</th><th className="pr-3 font-normal">Working</th><th className="font-normal">Notes</th></tr></thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.id} className="break-inside-avoid border-t border-border/60 align-top">
            <td className="py-1.5 pr-3 text-foreground">{r.label}</td>
            <td className="pr-3 font-display text-lg text-foreground">{r.value ?? "—"}{r.master ? <span className="ml-1 text-xs text-faint">master</span> : null}</td>
            <td className="pr-3 text-muted">{chain(r)}{r.compound ? ` (compound ${r.compound})` : ""}</td>
            <td className="text-xs text-faint">{CLASS_LABEL[r.classification]}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** The Personal Year for every year of life, ten to a row: readable on paper where the sideways timeline is not. */
function PersonalYears({ b }: { b: NonNullable<ReturnType<typeof parseDate>> }) {
  const j = lifetimeJourney(b, { y: new Date().getFullYear(), m: 1, d: 1 });
  const rows = Array.from({ length: 10 }, (_, d) => j.years.slice(d * 10, d * 10 + 10)).filter((r) => r.length);
  return (
    <div className="mt-6 hidden break-inside-avoid print:block">
      <p className="eyebrow mb-2">Personal Year by age</p>
      <table className="w-full text-center text-xs">
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-t border-border/60">
              <th className="py-1 pr-2 text-left font-normal text-faint">{r[0].age}–{r[r.length - 1].age}</th>
              {r.map((y) => (<td key={y.year} className="py-1"><span className="font-display text-base text-foreground">{y.personalYear}</span><span className="block text-[0.6rem] text-faint">{y.year}</span></td>))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (<section className="report-section mb-10"><h2 className="mb-4 border-b border-border/60 pb-2 text-2xl text-foreground">{title}</h2>{children}</section>);
}

/** `initial` fills the form (a saved profile); `locked` hides the form so the report reads as that person's. */
export function CodexReport({ initial, locked = false }: { initial?: { name: string; dob: string; hebrew?: string | null }; locked?: boolean } = {}) {
  const [name, setName] = useState(initial?.name ?? "");
  const [dob, setDob] = useState(initial?.dob ?? "");
  const [hebrew, setHebrew] = useState(initial?.hebrew ?? "");
  const b = parseDate(dob);
  const ready = !!b && name.trim().length > 0;

  const data = useMemo(() => {
    if (!b || !name.trim()) return null;
    const py = pythagoreanProfile(name, b).filter((r) => r.value != null);
    const ch = [chaldeanName(name), ...chaldeanBirth(b.y, b.m, b.d)];
    const t = transliterate(name, "elder");
    const runes = resolveRunes(t);
    const ru = runes.length ? runicResults(runes, name, t.normalized, { row: "elder" }) : [];
    const heb = hebrew.trim() ? [gematria(hebrew)] : [];
    const ls = loShuResult(b.y, b.m, b.d);
    const all = [...py, ...ch, ...ru, ...heb, ls];
    const sources = Array.from(new Set(all.flatMap((r) => r.sources)));
    const methods = Array.from(new Set(all.map((r) => r.methodology)));
    return { py, ch, ru, heb, ls, runes, sources, methods, grid: loShuGrid(b.y, b.m, b.d) };
  }, [b, name, hebrew]);

  return (
    <div>
      <div className="num-no-print mb-10 space-y-4">
        {locked ? null : <h1 className="text-gilded text-center text-4xl font-semibold md:text-5xl">Codex Report</h1>}
        {locked ? null : <p className="mx-auto max-w-xl text-center text-muted">A printable record of one name and birth date under each tradition, with every step of the working. Use your browser&apos;s Print, then Save as PDF. Nothing is sent or stored.</p>}
        {locked ? null : <div className="grid gap-4 sm:grid-cols-3">
          <label className="block"><span className="eyebrow mb-2">Name</span><input className="field" value={name} onChange={(e) => setName(e.target.value)} /></label>
          <label className="block"><span className="eyebrow mb-2">Date of birth</span><input className="field" type="date" value={dob} onChange={(e) => setDob(e.target.value)} /></label>
          <label className="block"><span className="eyebrow mb-2">Hebrew spelling (optional)</span><input className="field" dir="rtl" lang="he" value={hebrew} onChange={(e) => setHebrew(e.target.value)} /></label>
        </div>}
        {ready ? <p className="text-center"><button type="button" className="btn-gold" onClick={() => window.print()}>Print or save as PDF</button></p> : null}
      </div>

      {ready && b && data ? (
        <article className="codex-report">
          <div className="mb-10 text-center">
            <p className="eyebrow mb-3 justify-center">The Numerology Codex</p>
            <h1 className="text-4xl font-semibold text-foreground">{name.trim()}</h1>
            <p className="mt-2 text-muted">Born {new Date(Date.UTC(b.y, b.m - 1, b.d)).toLocaleDateString("en", { timeZone: "UTC", day: "numeric", month: "long", year: "numeric" })}</p>
            <p className="mt-1 text-xs text-faint">Prepared {new Date().toLocaleDateString("en", { day: "numeric", month: "long", year: "numeric" })} · shaneweickum.com</p>
          </div>

          <Section title="Pythagorean chart"><Table rows={data.py} /></Section>

          <Section title="Figures">
            <div className="grid gap-8 sm:grid-cols-2">
              <div className="break-inside-avoid"><Mandala name={name} b={b} /></div>
              <div className="break-inside-avoid"><Fingerprint name={name} b={b} /></div>
            </div>
          </Section>

          <Section title="Wheel of Time"><div className="mx-auto max-w-md break-inside-avoid"><Wheel b={b} /></div></Section>
          <Section title="Lifetime journey">
            <div className="break-inside-avoid"><Journey b={b} /></div>
            <PersonalYears b={b} />
          </Section>

          <Section title="Lo Shu grid">
            <div className="grid items-start gap-6 sm:grid-cols-[14rem_1fr]">
              <div className="grid w-56 grid-cols-3 gap-1 break-inside-avoid" role="img" aria-label="Lo Shu grid">
                {LOSHU.flat().map((n) => (
                  <div key={n} className={`flex aspect-square flex-col items-center justify-center border ${data.grid.count[n] ? "border-signal text-foreground" : "border-border text-faint"}`}>
                    <span className="font-display text-2xl">{n}</span><span className="text-xs">{data.grid.count[n] ? `×${data.grid.count[n]}` : "—"}</span>
                  </div>
                ))}
              </div>
              <div className="text-sm text-muted">
                <p>Missing digits: {data.grid.missing.join(", ") || "none"}.</p>
                <p className="mt-1">Complete lines: {data.grid.lines.filter((l) => l.complete).map((l) => l.name).join(", ") || "none"}.</p>
                <p className="mt-3 text-xs text-faint">{data.ls.warnings[0]}</p>
              </div>
            </div>
          </Section>

          <Section title="Chaldean"><Table rows={data.ch} /></Section>
          {data.ru.length ? <Section title="Elder Futhark (ordinal)">
            <p className="mb-3 font-display text-2xl tracking-[0.25em] text-foreground">{data.runes.join("")}</p>
            <Table rows={data.ru.slice(0, 1)} />
            <p className="mt-2 text-xs text-faint">A modern name has no single historical runic spelling; this is an approximate transliteration.</p>
          </Section> : null}
          {data.heb.length ? <Section title="Hebrew gematria"><Table rows={data.heb} /></Section> : null}

          <Section title="The working">
            <div className="space-y-3">{[...data.py, ...data.ch, ...data.ru, ...data.heb].map((r) => (<Result key={r.id} r={r} open />))}</div>
          </Section>

          <Section title="About this report">
            <ul className="space-y-1 text-sm text-muted">
              <li>Every number is calculated by fixed rules from the name and date given. The numbers are not predictions.</li>
              <li>Traditions are shown side by side and never averaged. They are not meant to agree.</li>
              <li>Each result is labelled by what it rests on: mathematical fact, historical record, tradition, scholarly reading or modern practice.</li>
              <li>The &ldquo;Pythagorean&rdquo; and &ldquo;Chaldean&rdquo; letter systems are modern; the names are traditional, not historical.</li>
            </ul>
            <p className="mt-4 text-xs text-faint">Methods: {METHODOLOGIES.filter((m) => data.methods.includes(m.id) || data.methods.some((x) => x.startsWith(m.id.split(".")[0]))).map((m) => `${m.name} v${m.version}`).join("; ")}.</p>
            <p className="mt-3 text-xs text-faint">Sources (citation check pending):</p>
            <ul className="mt-1 space-y-0.5 text-xs text-faint">{data.sources.map((s) => (<li key={s}>{BIBLIOGRAPHY[s] ?? s}</li>))}</ul>
          </Section>
        </article>
      ) : <p className="num-no-print text-center text-muted">Enter a name and date of birth to prepare the report.</p>}
    </div>
  );
}
