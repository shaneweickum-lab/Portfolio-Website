import type { EntryKind, Frequency } from "@/lib/accounting-constants";
export type { EntryKind, Frequency };

export interface LedgerRow {
  id: string;
  date: string;
  kind: EntryKind;
  source: "session" | "course" | "manual";
  category: string;
  title: string;
  party: string | null;
  method: string | null;
  note: string | null;
  cents: number;
  ref: string;
  reference: string | null;
  voided: boolean;
  void_reason: string | null;
  reconciled: boolean;
  flag?: string;
}
export interface Totals { income: number; refunds: number; expenses: number; net: number; taxes_paid: number }
export interface Breakdown { label: string; group: string; cents: number; count: number }
export interface MonthPoint extends Totals { month: string }
export interface PnlLine { label: string; cents: number; prev: number }
export interface Pnl {
  income: PnlLine[]; refunds: PnlLine; net_revenue: PnlLine;
  expenses: PnlLine[]; total_expenses: PnlLine; net_income: PnlLine;
}

export interface AccountingData {
  range: { from: string; to: string; key: string; label: string };
  totals: Totals;
  previous: Totals;
  set_aside_percent: number;
  set_aside_cents: number;
  closed_through: string | null;
  months: MonthPoint[];
  income_by: Breakdown[];
  expenses_by: Breakdown[];
  pnl: Pnl;
  schedule_c: { line: string; cents: number; categories: string[] }[];
  top_clients: { name: string; cents: number; count: number }[];
  receivables: { sessions: { count: number; cents: number }; courses: { count: number; cents: number } };
  attention: {
    unreconciled: number; voided: number; flagged: number; recurring_due: number;
    next_tax: { q: number; due: string; remaining: number; status: string; days: number; year: number } | null;
  };
  ledger: LedgerRow[];
  ledger_total: number;
}

export interface TaxQuarter {
  q: number; from: string; to: string; due: string;
  net: number; set_aside: number; paid: number; remaining: number;
  status: "paid" | "due" | "overdue" | "upcoming" | "nothing_due";
  days_until_due: number;
}
export interface TaxYear { year: number; percent: number; quarters: TaxQuarter[]; total_set_aside: number; total_paid: number; net: number }

export interface RecurringItem {
  id: string; name: string; kind: "income" | "expense"; category: string; amount_usd: number | string;
  party: string | null; payment_method: string | null; frequency: Frequency; next_date: string; end_date: string | null; active: boolean; due: boolean;
}

export interface AuditItem { id: number; at: string; admin_email: string | null; action: string; summary: string }

export const usd = (cents: number) =>
  (cents / 100).toLocaleString("en-US", { style: "currency", currency: "USD" });
/** Accounting style: negatives in parentheses. */
export const acct = (cents: number) => (cents < 0 ? `(${usd(-cents)})` : usd(cents));
export const usdCompact = (cents: number) => {
  const d = Math.abs(cents) / 100;
  const s = d >= 1000 ? `$${(d / 1000).toFixed(d >= 10000 ? 0 : 1).replace(/\.0$/, "")}k` : `$${Math.round(d)}`;
  return cents < 0 ? `-${s}` : s;
};
export const prettyDate = (d: string) =>
  new Date(`${d}T12:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
