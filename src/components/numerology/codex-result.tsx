import { CLASS_LABEL } from "@/lib/codex";
import type { CalculationResult } from "@/lib/codex";

export function Result({ r, open }: { r: CalculationResult; open?: boolean }) {
  return (
    <details className="arcane-card static p-5" open={open}>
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

