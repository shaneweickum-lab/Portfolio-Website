"use client";

import Link from "next/link";
import { AlertTriangle, CalendarClock, CheckCircle2, ChevronRight, Repeat, Scale } from "lucide-react";
import { EmptyState } from "@/components/admin/ui";
import { MonthlyChart } from "@/components/admin/accounting-chart";
import { prettyDate, usd, type AccountingData, type Breakdown } from "@/components/admin/accounting-types";
import type { AcctTab } from "@/components/admin/accounting-view";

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

function Attention({ data, onGo }: { data: AccountingData; onGo: (t: AcctTab) => void }) {
  const a = data.attention;
  const items: { icon: React.ReactNode; text: React.ReactNode; tab: AcctTab; tone: string }[] = [];
  if (a.next_tax) {
    const late = a.next_tax.status === "overdue";
    items.push({
      icon: <CalendarClock size={16} aria-hidden />, tab: "taxes", tone: late ? "text-danger" : "text-[#e6c86e]",
      text: <>{a.next_tax.year} Q{a.next_tax.q} estimated tax {late ? "was due" : "is due"} {prettyDate(a.next_tax.due)}{late ? ` (${-a.next_tax.days} days late)` : ` (in ${a.next_tax.days} days)`}: about <b>{usd(a.next_tax.remaining)}</b> still to pay</>,
    });
  }
  if (a.recurring_due) items.push({ icon: <Repeat size={16} aria-hidden />, tab: "recurring", tone: "text-[#e6c86e]", text: <>{a.recurring_due} recurring {a.recurring_due === 1 ? "entry is" : "entries are"} due to post</> });
  if (a.flagged) items.push({ icon: <AlertTriangle size={16} aria-hidden />, tab: "ledger", tone: "text-[#e6c86e]", text: <>{a.flagged} paid {a.flagged === 1 ? "session was" : "sessions were"} cancelled afterwards: refund or void</> });
  if (a.unreconciled) items.push({ icon: <Scale size={16} aria-hidden />, tab: "ledger", tone: "text-muted", text: <>{a.unreconciled} {a.unreconciled === 1 ? "line isn't" : "lines aren't"} reconciled with your statement yet</> });
  return (
    <section className="arcane-card static p-4 sm:p-6">
      <h2 className="eyebrow mb-3">✦ Needs attention</h2>
      {items.length === 0 ? (
        <p className="flex items-center gap-2 text-sm text-ok"><CheckCircle2 size={16} aria-hidden /> All caught up. Everything is reconciled and nothing is due.</p>
      ) : (
        <ul className="divide-y divide-border/60">
          {items.map((it, i) => (
            <li key={i}>
              <button type="button" onClick={() => onGo(it.tab)} className="flex w-full items-center gap-3 py-2.5 text-left text-sm hover:text-foreground">
                <span className={`shrink-0 ${it.tone}`}>{it.icon}</span>
                <span className="min-w-0 flex-1 text-foreground">{it.text}</span>
                <ChevronRight size={15} className="shrink-0 text-faint" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function AccountingOverview({ data, onGo }: { data: AccountingData; onGo: (t: AcctTab) => void }) {
  const { totals, previous, receivables } = data;
  const empty = data.ledger_total === 0;
  const waiting = receivables.sessions.cents + receivables.courses.cents;
  const margin = totals.income > 0 ? Math.round((totals.net / totals.income) * 100) : null;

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
          <span className="text-xs text-faint">{data.set_aside_percent}% of net profit{totals.taxes_paid ? ` · ${usd(totals.taxes_paid)} paid` : ""}</span>
        </Kpi>
      </div>

      <Attention data={data} onGo={onGo} />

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
          <h2 className="eyebrow mb-3">✦ Key numbers</h2>
          <dl className="space-y-2 text-sm">
            {[
              ["Paid transactions", String(data.ledger.filter((r) => !r.voided && r.kind === "income").length)],
              ["Average sale", (() => { const n = data.ledger.filter((r) => !r.voided && r.kind === "income"); return n.length ? usd(Math.round(totals.income / n.length)) : "—"; })()],
              ["Expense ratio", totals.income > 0 ? `${Math.round((totals.expenses / totals.income) * 100)}% of income` : "—"],
              ["Refund rate", totals.income > 0 ? `${((totals.refunds / totals.income) * 100).toFixed(1)}%` : "—"],
              ["Top client", data.top_clients[0] ? `${data.top_clients[0].name} · ${usd(data.top_clients[0].cents)}` : "—"],
            ].map(([k, v]) => (
              <div key={k} className="flex items-baseline justify-between gap-3 border-b border-border/50 pb-2 last:border-0">
                <dt className="text-muted">{k}</dt><dd className="min-w-0 break-words text-right tabular-nums text-foreground">{v}</dd>
              </div>
            ))}
          </dl>
          <button type="button" className="mt-3 text-xs text-signal underline-offset-4 hover:underline" onClick={() => onGo("reports")}>Open the profit &amp; loss statement →</button>
        </section>
      </div>
    </div>
  );
}
