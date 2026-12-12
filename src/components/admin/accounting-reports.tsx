"use client";

import { Printer } from "lucide-react";
import { acct, usd, type AccountingData, type PnlLine } from "@/components/admin/accounting-types";

function Change({ line, goodWhenUp = true }: { line: PnlLine; goodWhenUp?: boolean }) {
  const d = line.cents - line.prev;
  if (d === 0) return <span className="text-faint">—</span>;
  const pct = line.prev !== 0 ? Math.round((d / Math.abs(line.prev)) * 100) : null;
  const good = (d > 0) === goodWhenUp;
  return <span className={good ? "text-ok" : "text-danger"}>{d > 0 ? "+" : "−"}{usd(Math.abs(d))}{pct !== null ? ` (${pct > 0 ? "+" : ""}${pct}%)` : ""}</span>;
}

function Row({ line, indent, strong, total, goodWhenUp, negate }: { line: PnlLine; indent?: boolean; strong?: boolean; total?: boolean; goodWhenUp?: boolean; negate?: boolean }) {
  const show = (c: number) => acct(negate && c ? -c : c);
  return (
    <tr className={`${total ? "border-t border-border" : ""} ${strong ? "font-semibold text-foreground" : "text-muted"}`}>
      <td className={`py-1.5 pr-3 ${indent ? "pl-4" : ""}`}>{line.label}</td>
      <td className="whitespace-nowrap py-1.5 pl-3 text-right tabular-nums">{show(line.cents)}</td>
      <td className="hidden whitespace-nowrap py-1.5 pl-3 text-right tabular-nums text-faint sm:table-cell">{show(line.prev)}</td>
      <td className="hidden whitespace-nowrap py-1.5 pl-3 text-right text-xs tabular-nums sm:table-cell"><Change line={line} goodWhenUp={goodWhenUp} /></td>
    </tr>
  );
}

const Section = ({ title }: { title: string }) => (
  <tr><td colSpan={4} className="pb-1 pt-5 text-xs uppercase tracking-wider text-signal">{title}</td></tr>
);

export function AccountingReports({ data }: { data: AccountingData }) {
  const { pnl } = data;
  const grossIncome: PnlLine = { label: "Total income", cents: pnl.income.reduce((t, l) => t + l.cents, 0), prev: pnl.income.reduce((t, l) => t + l.prev, 0) };
  const expenseTotal = data.schedule_c.reduce((t, l) => t + l.cents, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <p className="text-sm text-muted">Financial statements for {data.range.label.toLowerCase()} ({data.range.from} to {data.range.to}), compared with the period just before it.</p>
        <button type="button" className="btn-ghost btn-sm" onClick={() => window.print()}><Printer size={14} aria-hidden /> Print / save PDF</button>
      </div>

      <section className="arcane-card static print-sheet p-4 sm:p-6">
        <header className="mb-2 text-center">
          <p className="eyebrow">Shane Weickum</p>
          <h2 className="mt-1 text-2xl text-foreground">Profit and loss statement</h2>
          <p className="text-sm text-muted">{data.range.from} to {data.range.to} · cash basis</p>
        </header>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-[11px] uppercase tracking-wider text-faint">
              <th className="py-2 text-left font-normal">Account</th>
              <th className="py-2 pl-3 text-right font-normal">This period</th>
              <th className="hidden py-2 pl-3 text-right font-normal sm:table-cell">Previous</th>
              <th className="hidden py-2 pl-3 text-right font-normal sm:table-cell">Change</th>
            </tr>
          </thead>
          <tbody>
            <Section title="Income" />
            {pnl.income.length ? pnl.income.map((l) => <Row key={l.label} line={l} indent />) : <tr><td colSpan={4} className="py-1.5 pl-4 text-faint">No income</td></tr>}
            <Row line={grossIncome} strong total />
            {pnl.refunds.cents || pnl.refunds.prev ? <Row line={pnl.refunds} indent negate goodWhenUp={false} /> : null}
            <Row line={pnl.net_revenue} strong total />

            <Section title="Operating expenses" />
            {pnl.expenses.length ? pnl.expenses.map((l) => <Row key={l.label} line={l} indent goodWhenUp={false} />) : <tr><td colSpan={4} className="py-1.5 pl-4 text-faint">No expenses</td></tr>}
            <Row line={pnl.total_expenses} strong total goodWhenUp={false} />

            <tr><td colSpan={4} className="pt-4" /></tr>
            <tr className="border-y-2 border-double border-signal/60 text-base font-semibold">
              <td className="py-2.5">Net income</td>
              <td className={`py-2.5 pl-3 text-right tabular-nums ${pnl.net_income.cents < 0 ? "text-danger" : "text-bright"}`}>{acct(pnl.net_income.cents)}</td>
              <td className="hidden py-2.5 pl-3 text-right tabular-nums text-faint sm:table-cell">{acct(pnl.net_income.prev)}</td>
              <td className="hidden py-2.5 pl-3 text-right text-xs sm:table-cell"><Change line={pnl.net_income} /></td>
            </tr>
          </tbody>
        </table>
        {data.totals.taxes_paid ? (
          <p className="mt-3 text-xs text-faint">Estimated tax payments of {usd(data.totals.taxes_paid)} in this period are not business expenses and are not included above.</p>
        ) : null}
        {data.attention.voided ? <p className="mt-1 text-xs text-faint">{data.attention.voided} voided {data.attention.voided === 1 ? "line is" : "lines are"} excluded.</p> : null}
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="arcane-card static print-sheet p-4 sm:p-6">
          <h2 className="eyebrow mb-1">✦ Schedule C expense summary</h2>
          <p className="mb-4 text-xs text-faint">Where each expense category usually goes on IRS Schedule C. A starting point for your tax preparer, not tax advice.</p>
          {data.schedule_c.length === 0 ? <p className="text-sm text-muted">No expenses in this period.</p> : (
            <table className="w-full text-sm">
              <tbody>
                {data.schedule_c.map((l) => (
                  <tr key={l.line} className="border-b border-border/50 last:border-0 align-top">
                    <td className="py-2 pr-3">
                      <p className="text-foreground">{l.line}</p>
                      <p className="text-xs text-faint">{l.categories.join(", ")}</p>
                    </td>
                    <td className="py-2 text-right tabular-nums text-muted">{usd(l.cents)}</td>
                  </tr>
                ))}
                <tr className="border-t border-border font-semibold text-foreground">
                  <td className="py-2">Line 28 · Total expenses</td>
                  <td className="py-2 text-right tabular-nums">{usd(expenseTotal)}</td>
                </tr>
              </tbody>
            </table>
          )}
        </section>

        <section className="arcane-card static print-sheet p-4 sm:p-6">
          <h2 className="eyebrow mb-4">✦ Top clients by revenue</h2>
          {data.top_clients.length === 0 ? <p className="text-sm text-muted">No client payments in this period.</p> : (
            <ol className="space-y-2.5">
              {data.top_clients.map((c, i) => (
                <li key={c.name} className="flex items-baseline gap-3 text-sm">
                  <span className="w-5 shrink-0 text-right font-display text-signal">{i + 1}</span>
                  <span className="min-w-0 flex-1 break-words text-foreground">{c.name} <span className="text-faint">· {c.count} {c.count === 1 ? "payment" : "payments"}</span></span>
                  <span className="shrink-0 tabular-nums text-muted">{usd(c.cents)}</span>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </div>
  );
}
