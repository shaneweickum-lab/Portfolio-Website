"use client";

import { useMemo, useState } from "react";
import { fingerprint, mandala, polar, wheelOfTime } from "@/lib/codex/visual";
import { parseDate } from "@/lib/numerology";

const DIGIT_STYLE = { fontFamily: "var(--font-display)", fontVariantNumeric: "lining-nums tabular-nums" } as const;

function Fingerprint({ name, b }: { name: string; b: NonNullable<ReturnType<typeof parseDate>> }) {
  const f = useMemo(() => fingerprint(name, b), [name, b]);
  return (
    <figure className="space-y-3">
      <svg viewBox="-170 -170 340 340" className="mx-auto w-full max-w-sm text-signal" role="img" aria-label={`Numerical fingerprint: ${f.points.map((p) => `${p.label} ${p.value}`).join(", ")}`}>
        {[1, 3, 5, 7, 9].map((n) => <circle key={n} r={30 + ((n - 1) / 8) * 90} fill="none" stroke="currentColor" strokeWidth="0.4" opacity="0.35" />)}
        {f.points.map((p) => { const e = polar(p.angle, 120); return <line key={p.label} x1="0" y1="0" x2={e.x} y2={e.y} stroke="currentColor" strokeWidth="0.4" opacity="0.35" />; })}
        <path d={f.path} fill="currentColor" fillOpacity="0.08" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
        {f.points.map((p) => {
          const l = polar(p.angle, 148);
          return (
            <g key={p.label}>
              <circle cx={p.x} cy={p.y} r={p.master ? 6 : 4} fill="var(--background)" stroke="currentColor" strokeWidth="1.2" />
              <text x={l.x} y={l.y} textAnchor="middle" dy="0.3em" fontSize="15" fill="var(--accent-bright)" style={DIGIT_STYLE}>{p.value}</text>
            </g>
          );
        })}
      </svg>
      <figcaption className="text-center text-sm text-muted">
        Seven core numbers, one per spoke: {f.points.map((p) => p.label).join(", ")}. Distance from the centre is the number; masters sit at the outer ring.
      </figcaption>
    </figure>
  );
}

function Mandala({ name, b }: { name: string; b: NonNullable<ReturnType<typeof parseDate>> }) {
  const m = useMemo(() => mandala(name, b), [name, b]);
  return (
    <figure className="space-y-3">
      <svg viewBox="-170 -170 340 340" className="mx-auto w-full max-w-sm text-signal" role="img" aria-label={`Numerical mandala. Letters by value: ${m.petals.map((p) => `${p.digit} ×${p.name}`).join(", ")}. Birth date digits: ${m.petals.map((p) => `${p.digit} ×${p.birth}`).join(", ")}.`}>
        <circle r="150" fill="none" stroke="currentColor" strokeWidth="0.4" opacity="0.4" />
        {m.petals.map((p) => {
          const len = 30 + (p.name / m.maxName) * 90;
          const tip = polar(p.angle, len), l = polar(p.angle - 14, len * 0.55), r = polar(p.angle + 14, len * 0.55);
          const lab = polar(p.angle, 150);
          return (
            <g key={p.digit}>
              <path d={`M0,0 Q${l.x},${l.y} ${tip.x},${tip.y} Q${r.x},${r.y} 0,0 Z`} fill="currentColor" fillOpacity={p.name ? 0.14 : 0.02} stroke="currentColor" strokeWidth="0.8" opacity={p.name ? 1 : 0.35} />
              {Array.from({ length: p.birth }, (_, k) => { const d = polar(p.angle, 22 + k * 9); return <circle key={k} cx={d.x} cy={d.y} r="2.6" fill="var(--accent-bright)" />; })}
              <text x={lab.x} y={lab.y} textAnchor="middle" dy="0.3em" fontSize="13" fill="var(--accent-bright)" style={DIGIT_STYLE}>{p.digit}</text>
            </g>
          );
        })}
        <circle r="14" fill="var(--background)" stroke="currentColor" strokeWidth="0.8" />
        <text textAnchor="middle" dy="0.3em" fontSize="15" fill="var(--accent-bright)" style={DIGIT_STYLE}>{m.lifePath}</text>
      </svg>
      <figcaption className="text-center text-sm text-muted">
        Each petal is a digit 1–9. Its length counts the letters of the name worth that value; the dots count that digit in the birth date. The centre is the Life Path.
      </figcaption>
    </figure>
  );
}

function Wheel({ b }: { b: NonNullable<ReturnType<typeof parseDate>> }) {
  const [on] = useState(() => { const d = new Date(); return { y: d.getFullYear(), m: d.getMonth() + 1, d: d.getDate() }; });
  const w = useMemo(() => wheelOfTime(b, on), [b, on]);
  return (
    <figure className="space-y-3">
      <svg viewBox="-180 -180 360 360" className="mx-auto w-full max-w-sm text-signal" role="img" aria-label={`Wheel of Time. Personal Year ${w.personalYear}, Personal Month ${w.personalMonth}, Universal Year ${w.universalYear}.`}>
        <circle r="95" fill="none" stroke="currentColor" strokeWidth="0.4" opacity="0.4" />
        <circle r="150" fill="none" stroke="currentColor" strokeWidth="0.4" opacity="0.4" />
        {w.years.map((s) => { const p = polar(s.angle, 70), l = polar(s.angle, 105); return (
          <g key={s.label}>
            <circle cx={p.x} cy={p.y} r={s.current ? 17 : 13} fill={s.current ? "currentColor" : "var(--background)"} fillOpacity={s.current ? 0.2 : 1} stroke="currentColor" strokeWidth={s.current ? 1.4 : 0.6} />
            <text x={p.x} y={p.y} textAnchor="middle" dy="0.3em" fontSize="14" fill="var(--accent-bright)" style={DIGIT_STYLE}>{s.value}</text>
            <text x={l.x} y={l.y} textAnchor="middle" dy="0.3em" fontSize="8" fill="currentColor" opacity="0.8">{s.label}</text>
          </g>); })}
        {w.months.map((s) => { const p = polar(s.angle, 132), l = polar(s.angle, 164); return (
          <g key={s.label}>
            <circle cx={p.x} cy={p.y} r={s.current ? 11 : 9} fill={s.current ? "currentColor" : "var(--background)"} fillOpacity={s.current ? 0.2 : 1} stroke="currentColor" strokeWidth={s.current ? 1.2 : 0.5} />
            <text x={p.x} y={p.y} textAnchor="middle" dy="0.3em" fontSize="10" fill="var(--accent-bright)" style={DIGIT_STYLE}>{s.value}</text>
            <text x={l.x} y={l.y} textAnchor="middle" dy="0.3em" fontSize="7" fill="currentColor" opacity="0.8">{s.label}</text>
          </g>); })}
        <text textAnchor="middle" dy="-0.2em" fontSize="9" fill="currentColor" opacity="0.8">Personal Year</text>
        <text textAnchor="middle" dy="1.2em" fontSize="26" fill="var(--accent-bright)" style={DIGIT_STYLE}>{w.personalYear}</text>
      </svg>
      <figcaption className="text-center text-sm text-muted">
        Inner ring: the nine-year cycle of Personal Years around this one. Outer ring: this year&apos;s twelve Personal Months. The highlighted marks are now. {w.note}
      </figcaption>
    </figure>
  );
}

export function CodexVisuals() {
  const [name, setName] = useState("");
  const [dob, setDob] = useState("");
  const b = parseDate(dob);
  const ready = !!b && name.trim().length > 0;
  return (
    <div className="space-y-8">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block"><span className="eyebrow mb-2">Name</span><input className="field" value={name} onChange={(e) => setName(e.target.value)} /></label>
        <label className="block"><span className="eyebrow mb-2">Date of birth</span><input className="field" type="date" value={dob} onChange={(e) => setDob(e.target.value)} /></label>
      </div>
      {ready && b ? (
        <div className="grid gap-10 lg:grid-cols-3">
          <Mandala name={name} b={b} />
          <Fingerprint name={name} b={b} />
          <Wheel b={b} />
        </div>
      ) : <p className="text-muted">Enter a name and date of birth. Each drawing is the same numbers the calculator shows, laid out as a figure. They are generated from your input and nothing is stored.</p>}
      {ready ? <p className="num-no-print text-center"><button type="button" className="btn-ghost btn-sm" onClick={() => window.print()}>Print or save as PDF</button></p> : null}
    </div>
  );
}
