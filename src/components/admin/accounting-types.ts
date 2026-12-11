export type EntryKind = "income" | "expense" | "refund";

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
  flag?: string;
}
export interface Totals { income: number; refunds: number; expenses: number; net: number }
export interface Breakdown { label: string; group: string; cents: number; count: number }
export interface MonthPoint extends Totals { month: string }

export interface AccountingData {
  range: { from: string; to: string; key: string; label: string };
  totals: Totals;
  previous: Totals;
  set_aside_percent: number;
  set_aside_cents: number;
  months: MonthPoint[];
  income_by: Breakdown[];
  expenses_by: Breakdown[];
  receivables: { sessions: { count: number; cents: number }; courses: { count: number; cents: number } };
  ledger: LedgerRow[];
  ledger_total: number;
}

export const usd = (cents: number) =>
  (cents / 100).toLocaleString("en-US", { style: "currency", currency: "USD" });
export const usdCompact = (cents: number) => {
  const d = Math.abs(cents) / 100;
  const s = d >= 1000 ? `$${(d / 1000).toFixed(d >= 10000 ? 0 : 1).replace(/\.0$/, "")}k` : `$${Math.round(d)}`;
  return cents < 0 ? `-${s}` : s;
};
