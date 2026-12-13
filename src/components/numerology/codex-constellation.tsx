"use client";

import { useState } from "react";
import { ASPECT_LABEL, constellation, type Aspect } from "@/lib/codex/visual";
import { parseDate } from "@/lib/numerology";
import { HARMONY_TEXT } from "@/data/numerology";

const DIGIT_STYLE = { fontFamily: "var(--font-display)", fontVariantNumeric: "lining-nums tabular-nums" } as const;
interface Person { name: string; dob: string }
const KIND_LABEL = { same: "Same number", family: "Same family", complement: "Different families" } as const;

export function CodexConstellation({ initial }: { initial?: Person[] } = {}) {
  const [people, setPeople] = useState<Person[]>(initial && initial.length >= 2 ? initial : [{ name: "", dob: "" }, { name: "", dob: "" }]);
  const [aspect, setAspect] = useState<Aspect>("pythagorean.life-path");
  const valid = people.map((p) => ({ name: p.name.trim(), birth: parseDate(p.dob) })).filter((p): p is { name: string; birth: NonNullable<ReturnType<typeof parseDate>> } => !!p.name && !!p.birth);
  const c = valid.length >= 2 ? constellation(valid, aspect) : null;
  const set = (i: number, k: keyof Person, v: string) => setPeople((ps) => ps.map((p, j) => (j === i ? { ...p, [k]: v } : p)));

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        {people.map((p, i) => (
          <div key={i} className="grid gap-3 sm:grid-cols-[1fr_12rem_auto]">
            <label className="block"><span className="eyebrow mb-1">Person {i + 1}</span><input className="field" value={p.name} onChange={(e) => set(i, "name", e.target.value)} placeholder="Full birth name" /></label>
            <label className="block"><span className="eyebrow mb-1">Date of birth</span><input className="field" type="date" value={p.dob} onChange={(e) => set(i, "dob", e.target.value)} /></label>
            {people.length > 2 ? <button type="button" className="btn-ghost btn-sm self-end" onClick={() => setPeople((ps) => ps.filter((_, j) => j !== i))} aria-label={`Remove person ${i + 1}`}>Remove</button> : <span />}
          </div>
        ))}
        {people.length < 6 ? <button type="button" className="btn-ghost btn-sm" onClick={() => setPeople((ps) => [...ps, { name: "", dob: "" }])}>Add a person</button> : null}
      </div>
      <label className="flex items-center gap-2 text-sm text-muted">Compare by
        <select className="field !w-auto" value={aspect} onChange={(e) => setAspect(e.target.value as Aspect)}>
          {(Object.keys(ASPECT_LABEL) as Aspect[]).map((a) => (<option key={a} value={a}>{ASPECT_LABEL[a]}</option>))}
        </select>
      </label>

      {c ? (
        <>
          <svg viewBox="-170 -170 340 340" className="mx-auto w-full max-w-md text-signal" role="img" aria-label={`Relationship constellation by ${ASPECT_LABEL[aspect]}: ${c.nodes.map((n) => `${n.name} ${n.value}`).join(", ")}`}>
            {c.links.map((l, i) => (
              <line key={i} x1={c.nodes[l.a].x} y1={c.nodes[l.a].y} x2={c.nodes[l.b].x} y2={c.nodes[l.b].y} stroke="currentColor"
                strokeWidth={l.kind === "same" ? 1.8 : l.kind === "family" ? 1 : 0.7} strokeDasharray={l.kind === "complement" ? "4 4" : undefined} opacity={l.kind === "complement" ? 0.6 : 0.9} />
            ))}
            {c.nodes.map((n, i) => (
              <g key={i}>
                <circle cx={n.x} cy={n.y} r={n.master ? 22 : 18} fill="var(--background)" stroke="currentColor" strokeWidth="1.2" />
                <text x={n.x} y={n.y} textAnchor="middle" dy="0.34em" fontSize="17" fill="var(--accent-bright)" style={DIGIT_STYLE}>{n.value}</text>
                <text x={n.x * 1.32} y={n.y * 1.32} textAnchor="middle" dy="0.3em" fontSize="10" fill="currentColor">{n.name.split(" ")[0]}</text>
              </g>
            ))}
          </svg>
          <p className="text-center text-sm text-muted">Solid thick line: same number. Solid thin: same family. Dashed: different families. Families are a traditional convention (1·5·7, 2·4·8, 3·6·9); nothing here scores or ranks a relationship.</p>
          <table className="w-full text-left text-sm text-muted">
            <caption className="sr-only">Pairs and how their numbers relate</caption>
            <thead><tr className="text-faint"><th className="py-1 font-normal">Pair</th><th className="font-normal">Numbers</th><th className="font-normal">Relation</th></tr></thead>
            <tbody>
              {c.links.map((l, i) => (
                <tr key={i} className="border-t border-border/50 align-top">
                  <td className="py-2 pr-3 text-foreground">{c.nodes[l.a].name} · {c.nodes[l.b].name}</td>
                  <td className="pr-3">{c.nodes[l.a].value} · {c.nodes[l.b].value}</td>
                  <td>{KIND_LABEL[l.kind]}. <span className="text-faint">{HARMONY_TEXT[l.kind]}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      ) : <p className="text-muted">Add at least two people, each with a name and date of birth. Nothing is stored.</p>}
    </div>
  );
}
