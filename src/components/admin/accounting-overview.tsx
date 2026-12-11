"use client";

import Link from "next/link";
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { adminRequest } from "@/components/admin/api";
import { EmptyState } from "@/components/admin/ui";
import { MonthlyChart } from "@/components/admin/accounting-chart";
import { usd, type AccountingData, type Breakdown } from "@/components/admin/accounting-types";

function Delta({ now, before, goodWhenUp = true }: { now: number; before: number; goodWhenUp?: boolean }) {
  if (before === 0 && now === 0) return <span className="text-xs text-faint">no change</span>;
  if (before === 0) return <span className="text-xs text-faint">new this period</span>;
  const pct = Math.round(((now - before) / Math.abs(before)) * 100);
  if (pct === 0) return <span className="text-xs text-faint">same as previous period</span>;
  const good = (pct > 0) === goodWhenUp;
  return (
    <span className={`text-xs ${good ? "text-ok" : "text-danger"}`}>
      {pct > 0 ? "▲" : "▼"} {Math.abs(pct)}% <span className="text-faint">vs previous period</span>
    </span>
  );
}

function Kpi({ label, value, tone, children }: { label: string; value: string; tone?: string; children?: React.ReactNode }) {
  return (
    <div className="arcane-card static p-4 sm:p-5">
      <p className="eyebrow">{label}</p>
      <p className={`mt-2 break-words font-display text-3xl font-semibold sm:text-4xl ${tone ?? "text-foreground"}`}>{value}</p>
      <div className="mt-1.5 min-h-4">{children}</div>
    </div>
  );
}

function Bars({ rows, tone }: { rows: Breakdown[]; tone: string }) {
  const total = rows.reduce((t, r) => t + r.cents, 0);
  if (rows.length === 0) return <p className="text-sm text-muted">Nothing in this period.</p>;
  const groups = [...new Set(rows.map((r) => r.group))];
  return (
    <div className="space-y-5">
      {groups.map((g) => {
        const items = rows.filter((r) => r.group === g);
        const sub = items.reduce((t, r) => t + r.cents, 0);
        return (
          <div key={g}>
            {groups.length > 1 || g !== "Expenses" ? (
              <p className="mb-2 flex items-baseline justify-between text-xs uppercase tracking-wider text-faint">
                <span>{g}</span><span>{usd(sub)}</span>
              </p>
            ) : null}
            <ul className="space-y-3">
              {items.map((r) => (
                <li key={`${g}-${r.label}`}>
                  <div className="flex items-baseline justify-between gap-3 text-sm">
                    <span className="min-w-0 break-words text-foreground">{r.label} <span className="text-faint">· {r.count}</span></span>
                    <span className="shrink-0 tabular-nums text-muted">{usd(r.cents)}</span>
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-surface-muted" role="presentation">
                    <div className="h-full rounded-full" style={{ width: `${Math.max(2, (r.cents / total) * 100)}%`, background: tone }} />
                  </div>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </div>
  );
}

export function AccountingOverview({ data, onChanged }: { data: AccountingData; onChanged: () => void }) {
  const { totals, previous, receivables } = data;
  const empty = data.ledger_total === 0;
  const [pct, setPct] = useState(String(data.set_aside_percent));
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const waiting = receivables.sessions.cents + receivables.courses.cents;
  const margin = totals.income > 0 ? Math.round((totals.net / totals.income) * 100) : null;

  async function savePct() {
    setSaving(true);
    setSaveError(null);
    const r = await adminRequest("/api/admin/accounting/settings", { method: "PATCH", body: JSON.stringify({ tax_set_aside_percent: pct }) });
    setSaving(false);
    if (!r.ok) return setSaveError(r.error ?? "Could not save");
    onChanged();
  }

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Kpi label="Income" value={usd(totals.income)} tone="text-ok">
          {totals.refunds > 0 ? <span className="text-xs text-faint">after {usd(totals.refunds)} refunds: {usd(totals.income - totals.refunds)}</span> : <Delta now={totals.income} before={previous.income} />}
        </Kpi>
        <Kpi label="Expenses" value={usd(totals.expenses)} tone="text-danger">
          <Delta now={totals.expenses} before={previous.expenses} goodWhenUp={false} />
        </Kpi>
        <Kpi label="Net profit" value={usd(totals.net)} tone={totals.net < 0 ? "text-danger" : "text-bright"}>
          {margin !== null ? <span className="text-xs text-faint">{margin}% margin · </span> : null}
          <Delta now={totals.net} before={previous.net} />
        </Kpi>
        <Kpi label="Set aside for taxes" value={usd(data.set_aside_cents)}>
          <span className="text-xs text-faint">{data.set_aside_percent}% of net profit</span>
        </Kpi>
      </div>

      {empty ? (
        <EmptyState title="No money recorded in this period" hint="Paid sessions and courses appear here automatically. Add expenses and other income in the Ledger tab." />
      ) : (
        <section className="arcane-card static p-4 sm:p-6">
          <h2 className="eyebrow mb-4">✦ Income and expenses by month</h2>
          <MonthlyChart months={data.months} />
        </section>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="arcane-card static p-4 sm:p-6">
          <h2 className="eyebrow mb-4">✦ Where income comes from</h2>
          <Bars rows={data.income_by} tone="var(--ok)" />
        </section>
        <section className="arcane-card static p-4 sm:p-6">
          <h2 className="eyebrow mb-4">✦ Where money goes</h2>
          <Bars rows={data.expenses_by} tone="var(--danger)" />
        </section>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="arcane-card static p-4 sm:p-6">
          <h2 className="eyebrow mb-3">✦ Waiting on payment</h2>
          <p className="font-display text-3xl font-semibold text-foreground">{usd(waiting)}</p>
          <ul className="mt-3 space-y-1.5 text-sm text-muted">
            <li>
              <Link href="/admin/appointments" className="underline-offset-4 hover:text-foreground hover:underline">
                {receivables.sessions.count} session {receivables.sessions.count === 1 ? "hold" : "holds"}
              </Link>{" "}· {usd(receivables.sessions.cents)}
            </li>
            <li>
              <Link href="/admin/courses" className="underline-offset-4 hover:text-foreground hover:underline">
                {receivables.courses.count} course {receivables.courses.count === 1 ? "request" : "requests"}
              </Link>{" "}· {usd(receivables.courses.cents)}
            </li>
          </ul>
          <p className="mt-3 text-xs text-faint">Not counted as income until you confirm the Cash App payment.</p>
        </section>

        <section className="arcane-card static p-4 sm:p-6">
          <h2 className="eyebrow mb-3">✦ Tax set-aside</h2>
          <label className="label" htmlFor="acct-pct">Percent of net profit to set aside</label>
          <div className="flex items-center gap-3">
            <input id="acct-pct" inputMode="decimal" className="field max-w-[8rem]" value={pct} onChange={(e) => setPct(e.target.value)} />
            <button type="button" className="btn-ghost btn-sm" onClick={savePct} disabled={saving || Number(pct) === data.set_aside_percent}>
              {saving ? <Loader2 size={14} className="animate-spin" aria-hidden /> : null} Save
            </button>
          </div>
          {saveError ? <p role="alert" className="mt-2 text-sm text-danger">{saveError}</p> : null}
          <p className="mt-3 text-xs text-faint">
            A rough planning number only, not tax advice. Ask your tax preparer what percentage to use, including quarterly estimated payments.
          </p>
        </section>
      </div>
    </div>
  );
}
