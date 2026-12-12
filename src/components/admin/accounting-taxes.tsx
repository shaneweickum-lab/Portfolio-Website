"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { useAdminData } from "@/components/admin/api";
import { ErrorState, LoadingState } from "@/components/admin/ui";
import { EntryForm, blankEntry, type EntryFormState } from "@/components/admin/accounting-ledger";
import { prettyDate, usd, type TaxQuarter, type TaxYear } from "@/components/admin/accounting-types";

const STATUS: Record<TaxQuarter["status"], [string, string]> = {
  paid: ["Paid", "badge-confirmed"],
  due: ["Due", "badge-pending"],
  overdue: ["Overdue", "badge-cancelled"],
  upcoming: ["Upcoming", "badge-completed"],
  nothing_due: ["Nothing due", "badge-completed"],
};

export function AccountingTaxes({ closedThrough, onChanged }: { closedThrough: string | null; onChanged: () => void }) {
  const thisYear = new Date().getFullYear();
  const [year, setYear] = useState(thisYear);
  const { data, error, loading, reload } = useAdminData<TaxYear>(`/api/admin/accounting/taxes?year=${year}`);
  const [form, setForm] = useState<EntryFormState | null>(null);

  const years = Array.from({ length: Math.max(1, thisYear - 2024 + 1) }, (_, i) => thisYear - i);

  function record(q: TaxQuarter) {
    setForm({ ...blankEntry("tax"), category: "Federal estimated tax", amount: q.remaining ? (q.remaining / 100).toFixed(2) : "", party: "IRS", notes: `${year} Q${q.q} estimated tax` });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <label className="label" htmlFor="tax-year">Tax year</label>
          <select id="tax-year" className="field !w-auto" value={year} onChange={(e) => setYear(Number(e.target.value))}>
            {years.map((y) => <option key={y}>{y}</option>)}
          </select>
        </div>
        {!form ? <button type="button" className="btn-gold btn-sm" onClick={() => setForm({ ...blankEntry("tax"), party: "IRS" })}><Plus size={14} aria-hidden /> Record a tax payment</button> : null}
      </div>

      {form ? <EntryForm key="tax-form" initial={form} closedThrough={closedThrough} onCancel={() => setForm(null)} onSaved={() => { reload(); onChanged(); }} /> : null}

      {loading && !data ? <LoadingState /> : error && !data ? <ErrorState message={error} onRetry={reload} /> : data ? (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[
              ["Net profit", usd(data.net), data.net < 0 ? "text-danger" : "text-foreground"],
              [`Set aside (${data.percent}%)`, usd(data.total_set_aside), "text-foreground"],
              ["Paid so far", usd(data.total_paid), "text-ok"],
              ["Still to pay", usd(Math.max(0, data.total_set_aside - data.total_paid)), data.total_set_aside > data.total_paid ? "text-[#e6c86e]" : "text-ok"],
            ].map(([l, v, tone]) => (
              <div key={l} className="arcane-card static p-4">
                <p className="eyebrow">{l}</p>
                <p className={`mt-1.5 font-display text-2xl font-semibold tabular-nums sm:text-3xl ${tone}`}>{v}</p>
              </div>
            ))}
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {data.quarters.map((q) => {
              const [label, badge] = STATUS[q.status];
              return (
                <section key={q.q} className={`arcane-card static p-4 sm:p-5 ${q.status === "overdue" ? "!border-danger/50" : q.status === "due" ? "!border-signal/60" : ""}`}>
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-2xl text-foreground">Q{q.q}</h3>
                    <span className={`badge ${badge}`}>{label}</span>
                  </div>
                  <p className="mt-1 text-xs text-faint">{prettyDate(q.from)} – {prettyDate(q.to)}</p>
                  <p className="mt-0.5 text-sm text-muted">
                    Due <span className="text-foreground">{prettyDate(q.due)}</span>
                    {q.status === "due" || q.status === "upcoming" ? <span className="text-faint"> · in {q.days_until_due} {q.days_until_due === 1 ? "day" : "days"}</span> : null}
                    {q.status === "overdue" ? <span className="text-danger"> · {-q.days_until_due} days late</span> : null}
                  </p>
                  <dl className="mt-4 space-y-1.5 text-sm">
                    <div className="flex justify-between"><dt className="text-muted">Profit this period</dt><dd className={`tabular-nums ${q.net < 0 ? "text-danger" : "text-foreground"}`}>{usd(q.net)}</dd></div>
                    <div className="flex justify-between"><dt className="text-muted">Estimate</dt><dd className="tabular-nums text-foreground">{usd(q.set_aside)}</dd></div>
                    <div className="flex justify-between"><dt className="text-muted">Paid</dt><dd className="tabular-nums text-ok">{usd(q.paid)}</dd></div>
                    <div className="flex justify-between border-t border-border pt-1.5 font-medium"><dt className="text-foreground">Remaining</dt><dd className="tabular-nums text-foreground">{usd(q.remaining)}</dd></div>
                  </dl>
                  {q.remaining > 0 ? (
                    <button type="button" className="btn-ghost btn-sm mt-4 w-full justify-center" onClick={() => record(q)}>Record Q{q.q} payment</button>
                  ) : null}
                </section>
              );
            })}
          </div>

          <p className="text-xs text-faint">
            Estimates use your set-aside rate on year-to-date profit, so a slow quarter lowers the next one. The IRS periods are uneven (Jan–Mar, Apr–May, Jun–Aug, Sep–Dec).
            Payments count toward the next due date on or after the day you pay. A planning aid only, not tax advice: confirm amounts with your tax preparer or IRS Form 1040-ES.
          </p>
        </>
      ) : null}
    </div>
  );
}
