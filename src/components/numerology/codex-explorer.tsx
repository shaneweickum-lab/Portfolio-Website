"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { chaldeanName, CLASS_LABEL, METHODOLOGIES, parseRunes, resolveRunes, ROW_LIST, ROWS, RUNE_HISTORY, runicResults, transliterate } from "@/lib/codex";
import type { CalculationResult, RowId } from "@/lib/codex";

type Tab = "pythagorean" | "chaldean" | "runic" | "soon";
const TABS: { id: Tab; label: string }[] = [
  { id: "pythagorean", label: "Pythagorean" },
  { id: "chaldean", label: "Chaldean" },
  { id: "runic", label: "Runic" },
  { id: "soon", label: "In preparation" },
];

function Result({ r }: { r: CalculationResult }) {
  return (
    <details className="arcane-card static p-5">
      <summary className="flex cursor-pointer flex-wrap items-baseline justify-between gap-3">
        <span className="font-display text-xl text-foreground">{r.label}</span>
        <span className="text-sm text-faint">
          {r.rawTotal != null ? <>total {r.rawTotal}{r.reductionChain.length > 1 ? ` → ${r.reductionChain.slice(1).join(" → ")}` : ""}</> : "—"}
          {r.compound ? <> · compound {r.compound}</> : null}
        </span>
      </summary>
      <div className="mt-4 space-y-3 text-sm text-muted">
        <p>{r.formula}</p>
        {r.assignments.length ? (
          <p className="flex flex-wrap gap-x-3 gap-y-1">
            {r.assignments.map((a, i) => (<span key={i} title={a.note}><span className="text-foreground">{a.unit}</span> <span className="text-faint">{a.value}</span></span>))}
          </p>
        ) : null}
        {r.intermediate.length ? (
          <ul className="space-y-1">{r.intermediate.map((x, i) => (<li key={i}><span className="text-faint">{x.label}:</span> {x.value}</li>))}</ul>
        ) : null}
        <p className="text-faint">{CLASS_LABEL[r.classification]} · {r.methodology} v{r.methodologyVersion}</p>
        {r.warnings.map((w, i) => (<p key={i} className="text-signal">{w}</p>))}
      </div>
    </details>
  );
}

function Chaldean() {
  const [name, setName] = useState("");
  const [join, setJoin] = useState(false);
  const r = useMemo(() => (name.trim() ? chaldeanName(name, "Name number", { apostrophe: join ? "join" : "split", hyphen: join ? "join" : "split" }) : null), [name, join]);
  return (
    <div className="space-y-4">
      <label className="block">
        <span className="eyebrow mb-2">Name</span>
        <input className="field" value={name} onChange={(e) => setName(e.target.value)} placeholder="Name as you wish it read" />
      </label>
      <label className="flex items-center gap-2 text-sm text-muted">
        <input type="checkbox" checked={join} onChange={(e) => setJoin(e.target.checked)} /> Join names across apostrophes and hyphens (O&apos;Brien as one word)
      </label>
      {r ? <Result r={r} /> : <p className="text-muted">Enter a name to see its compound number. Chaldean numerology reads the compound total, so it is shown before the reduction.</p>}
    </div>
  );
}

function Runic() {
  const [row, setRow] = useState<RowId>("elder");
  const [name, setName] = useState("");
  const [direct, setDirect] = useState("");
  const [mode, setMode] = useState<"phonetic" | "orthographic">("phonetic");
  const [reduce, setReduce] = useState<"none" | "digits" | "mod9" | "mod24">("none");
  const [choices, setChoices] = useState<Record<number, number>>({});
  const r = ROWS[row];
  const t = useMemo(() => (name.trim() ? transliterate(name, row, { mode }) : null), [name, row, mode]);
  const glyphs = r.runes.map((x) => x.char);
  const parsed = useMemo(() => (direct.trim() ? parseRunes(direct, glyphs) : null), [direct, glyphs]);
  const runes = parsed ? parsed.runes : t ? resolveRunes(t, choices) : [];
  const results = runes.length ? runicResults(runes, parsed ? direct : name, t?.normalized ?? "", { row, reduce }) : [];
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Rune row">
        {ROW_LIST.map((x) => (
          <button key={x.id} type="button" role="radio" aria-checked={row === x.id} onClick={() => { setRow(x.id); setChoices({}); }} className={`${row === x.id ? "btn-gold" : "btn-ghost"} btn-sm`}>{x.label} ({x.runes.length})</button>
        ))}
      </div>
      <p className="text-sm text-muted">{r.summary} <span className="text-faint">{r.period}.</span> {r.groupsNote}</p>
      <p className="font-display text-2xl tracking-[0.3em] text-foreground" aria-label={`${r.label} runes`}>{glyphs.join(" ")}</p>

      <label className="block">
        <span className="eyebrow mb-2">Name</span>
        <input className="field" value={name} onChange={(e) => { setName(e.target.value); setChoices({}); }} placeholder="A modern name, transliterated for you" />
      </label>
      <div className="flex flex-wrap items-center gap-4 text-sm text-muted">
        <label className="flex items-center gap-2">Reading
          <select className="field !w-auto" value={mode} onChange={(e) => { setMode(e.target.value as "phonetic" | "orthographic"); setChoices({}); }}>
            <option value="phonetic">By sound</option><option value="orthographic">Letter by letter</option>
          </select>
        </label>
        <label className="flex items-center gap-2">Reduction
          <select className="field !w-auto" value={reduce} onChange={(e) => setReduce(e.target.value as typeof reduce)}>
            <option value="none">None: raw total only</option>
            <option value="digits">Add digits (modern)</option>
            <option value="mod9">Remainder of 9 (modern)</option>
            <option value="mod24">Wrap to the row (modern)</option>
          </select>
        </label>
      </div>

      {t ? (
        <div className="arcane-card static space-y-3 p-5">
          <p className="eyebrow">Transliteration · approximate</p>
          <p className="text-sm text-faint">Read as: {t.reading}</p>
          <ul className="space-y-2">
            {t.units.filter((u) => u.phoneme !== "space").map((u) => {
              const i = t.units.indexOf(u);
              return (
                <li key={i} className="flex flex-wrap items-center gap-3 text-sm">
                  <span className="w-10 text-foreground">{u.text}</span>
                  <select className="field !w-auto" aria-label={`Rune for ${u.text}`} value={Math.min(choices[i] ?? 0, u.options.length - 1)} onChange={(e) => setChoices({ ...choices, [i]: Number(e.target.value) })}>
                    {u.options.map((o, k) => (<option key={k} value={k}>{o.runes.join("") || "(none)"} — {o.reason}</option>))}
                  </select>
                </li>
              );
            })}
          </ul>
          {t.warnings.map((w, i) => (<p key={i} className="text-sm text-signal">{w}</p>))}
        </div>
      ) : null}

      <label className="block">
        <span className="eyebrow mb-2">Or paste runes directly</span>
        <input className="field" value={direct} onChange={(e) => setDirect(e.target.value)} placeholder={glyphs.slice(0, 5).join("")} />
        {parsed?.ignored.length ? <span className="mt-1 block text-sm text-signal">Not in this row and left out: {parsed.ignored.join(" ")}</span> : null}
      </label>

      {runes.length ? <p className="font-display text-3xl tracking-[0.25em] text-foreground">{runes.join("")}</p> : null}
      <div className="space-y-3">{results.map((x) => (<Result key={x.id} r={x} />))}</div>

      <div className="space-y-3 border-t border-border/60 pt-6">
        <p className="eyebrow">About the sources</p>
        {RUNE_HISTORY.map((h) => (
          <p key={h.id} className="text-sm text-muted"><span className="text-foreground">{h.title}.</span> {h.text} <span className="text-faint">({CLASS_LABEL[h.classification]}{h.verified ? "" : "; citation check pending"})</span></p>
        ))}
      </div>
    </div>
  );
}

export function CodexExplorer() {
  const [tab, setTab] = useState<Tab>("runic");
  return (
    <div className="space-y-8">
      <div className="flex flex-wrap justify-center gap-2" role="tablist" aria-label="Tradition">
        {TABS.map((t) => (
          <button key={t.id} role="tab" aria-selected={tab === t.id} type="button" onClick={() => setTab(t.id)} className={`${tab === t.id ? "btn-gold" : "btn-ghost"} btn-sm`}>{t.label}</button>
        ))}
      </div>
      <div role="tabpanel">
        {tab === "pythagorean" ? (
          <div className="space-y-4 text-muted">
            <p>{METHODOLOGIES.find((m) => m.tradition === "pythagorean")?.summary}</p>
            <p>The Pythagorean chart, with every working shown, lives in the calculator.</p>
            <Link href="/grimoire/numerology/calculator" className="btn-gold btn-sm">Open the calculator</Link>
          </div>
        ) : tab === "chaldean" ? <Chaldean /> : tab === "runic" ? <Runic /> : (
          <ul className="space-y-2 text-muted">
            <li>Hebrew gematria: in preparation.</li>
            <li>Lo Shu grid: in preparation.</li>
            <li>Comparative view across traditions: in preparation.</li>
          </ul>
        )}
      </div>
    </div>
  );
}
