import { supabaseServer } from "@/lib/supabase/server";
import { BUSINESS_TIMEZONE } from "@/lib/slots";
import { businessToday } from "@/lib/agenda";

import { categoriesFor, KIND_LABEL, SCHEDULE_C, type EntryKind, type Frequency } from "@/lib/accounting-constants";
import { getAdminSession } from "@/lib/admin-auth";
export type { EntryKind };

/** One line of the books. `amount` is in whole cents and always positive; `kind` says which way it goes. */
export interface LedgerRow {
  id: string;
  date: string; // YYYY-MM-DD on the business clock
  kind: EntryKind;
  source: "session" | "course" | "manual";
  category: string;
  title: string;
  party: string | null;
  method: string | null;
  note: string | null;
  cents: number;
  /** journal number shown in the ledger: JE-0007, S-1A2B3C, C-4D5E6F */
  ref: string;
  /** receipt / invoice number the admin typed (manual entries only) */
  reference: string | null;
  voided: boolean;
  void_reason: string | null;
  reconciled: boolean;
  /** session paid, then cancelled: money may need refunding */
  flag?: string;
}

/** A ledger id: a manual entry's uuid, or "appt:<uuid>" / "enr:<uuid>" for automatic income. */
export const ROW_KEY_RE = /^(?:(?:appt|enr):)?[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface Range { from: string; to: string; key: string; label: string }

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
export const isDate = (v: unknown): v is string => {
  if (typeof v !== "string" || !DATE_RE.test(v)) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
};
const ymd = (y: number, m: number, d: number) => new Date(Date.UTC(y, m - 1, d)).toISOString().slice(0, 10);
const addDays = (date: string, n: number) => {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
const daysBetween = (a: string, b: string) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);

/** The business-clock calendar date of an instant. */
export function localDate(iso: string): string {
  const p = new Intl.DateTimeFormat("en-CA", { timeZone: BUSINESS_TIMEZONE, year: "numeric", month: "2-digit", day: "2-digit" })
    .formatToParts(new Date(iso));
  const g = (t: string) => p.find((x) => x.type === t)?.value ?? "";
  return `${g("year")}-${g("month")}-${g("day")}`;
}

const MAX_SPAN_DAYS = 366 * 5;

/** Resolves ?preset= or ?from=&to= to an inclusive date range on the business clock. */
export function resolveRange(params: URLSearchParams): Range | { error: string } {
  const { y, m, d } = businessToday();
  const today = ymd(y, m, d);
  const preset = params.get("preset") ?? "";
  const monthRange = (yy: number, mm: number, label: string, key: string): Range => ({
    from: ymd(yy, mm, 1), to: ymd(yy, mm + 1, 0), label, key,
  });
  const q = Math.floor((m - 1) / 3);
  switch (preset) {
    case "this_month": return { ...monthRange(y, m, "This month", preset), to: today };
    case "last_month": { const lm = new Date(Date.UTC(y, m - 2, 1)); return monthRange(lm.getUTCFullYear(), lm.getUTCMonth() + 1, "Last month", preset); }
    case "this_quarter": return { from: ymd(y, q * 3 + 1, 1), to: today, label: "This quarter", key: preset };
    case "last_quarter": { const s = new Date(Date.UTC(y, q * 3 - 3, 1)); return { from: s.toISOString().slice(0, 10), to: ymd(s.getUTCFullYear(), s.getUTCMonth() + 4, 0), label: "Last quarter", key: preset }; }
    case "last_year": return { from: ymd(y - 1, 1, 1), to: ymd(y - 1, 12, 31), label: `${y - 1}`, key: preset };
    case "last_12": return { from: ymd(y, m - 11, 1), to: today, label: "Last 12 months", key: preset };
    case "all": return { from: "2020-01-01", to: today, label: "All time", key: preset };
    case "custom": {
      const from = params.get("from"), to = params.get("to");
      if (!isDate(from) || !isDate(to)) return { error: "Choose a valid start and end date" };
      if (from > to) return { error: "The start date must be on or before the end date" };
      if (daysBetween(from, to) > MAX_SPAN_DAYS) return { error: "Choose a range of five years or less" };
      return { from, to, label: `${from} to ${to}`, key: `custom:${from}:${to}` };
    }
    default: return { from: ymd(y, 1, 1), to: today, label: "Year to date", key: "ytd" };
  }
}

/** The period of equal length immediately before `r`, for "vs previous" comparisons. */
export function previousRange(r: Range): Range {
  const len = daysBetween(r.from, r.to) + 1;
  const to = addDays(r.from, -1);
  return { from: addDays(to, -(len - 1)), to, label: "Previous period", key: "prev" };
}

const cents = (v: unknown) => Math.round(Number(v ?? 0) * 100);
const one = <T,>(v: T | T[] | null | undefined): T | null => (Array.isArray(v) ? v[0] ?? null : v ?? null);

/** Pages through a query so a long history is never cut off at the API's row limit. */
async function fetchAll<T>(page: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>): Promise<T[]> {
  const out: T[] = [];
  for (let i = 0; i < 20; i++) {
    const { data, error } = await page(i * 1000, i * 1000 + 999);
    if (error) throw error;
    out.push(...(data ?? []));
    if (!data || data.length < 1000) break;
  }
  return out;
}

/** Every money movement dated inside the range, newest first. Cash basis: money counts the day it arrived. */
export async function loadLedger(range: Range): Promise<LedgerRow[]> {
  const supabase = supabaseServer();
  // Instants are fetched with a day of slack either side, then filtered by business-clock date.
  const lo = `${addDays(range.from, -1)}T00:00:00Z`;
  const hi = `${addDays(range.to, 2)}T00:00:00Z`;

  const [appts, courses, manual, states] = await Promise.all([
    fetchAll<{ id: string; status: string; amount_usd: number | string; payment_received_at: string; payment_method: string | null; client: unknown; service: unknown }>((a, b) =>
      supabase.from("appointments")
        .select("id, status, amount_usd, payment_received_at, payment_method, client:clients(name), service:services(name)")
        .not("payment_received_at", "is", null).gte("payment_received_at", lo).lt("payment_received_at", hi)
        .order("payment_received_at", { ascending: false }).range(a, b)),
    fetchAll<{ id: string; amount_usd: number | string; paid_at: string; payment_method: string | null; client: unknown; course: unknown }>((a, b) =>
      supabase.from("enrollments")
        .select("id, amount_usd, paid_at, payment_method, client:clients(name), course:courses(title)")
        .eq("status", "active").gt("amount_usd", 0).not("paid_at", "is", null).gte("paid_at", lo).lt("paid_at", hi)
        .order("paid_at", { ascending: false }).range(a, b)),
    fetchAll<{ id: string; ref_no: number; kind: EntryKind; entry_date: string; amount_usd: number | string; category: string; party: string | null; description: string | null; payment_method: string | null; reference: string | null }>((a, b) =>
      supabase.from("accounting_entries")
        .select("id, ref_no, kind, entry_date, amount_usd, category, party, description, payment_method, reference")
        .gte("entry_date", range.from).lte("entry_date", range.to)
        .order("entry_date", { ascending: false }).range(a, b)),
    fetchAll<{ row_key: string; voided_at: string | null; void_reason: string | null; reconciled_at: string | null }>((a, b) =>
      supabase.from("accounting_row_state").select("row_key, voided_at, void_reason, reconciled_at").order("row_key").range(a, b)),
  ]);
  const stateOf = new Map(states.map((s) => [s.row_key, s]));
  const st = (key: string) => {
    const s = stateOf.get(key);
    return { voided: !!s?.voided_at, void_reason: s?.voided_at ? s.void_reason : null, reconciled: !!s?.reconciled_at };
  };
  const short = (uuid: string) => uuid.replace(/-/g, "").slice(0, 6).toUpperCase();

  const rows: LedgerRow[] = [];
  for (const a of appts) {
    const date = localDate(a.payment_received_at);
    if (date < range.from || date > range.to) continue;
    rows.push({
      id: `appt:${a.id}`, date, kind: "income", source: "session", category: "Sessions",
      title: one(a.service as { name: string } | null)?.name ?? "Session",
      party: one(a.client as { name: string } | null)?.name ?? null, method: a.payment_method === "stripe" ? "Card" : "Cash App", note: null,
      cents: cents(a.amount_usd), ref: `S-${short(a.id)}`, reference: null, ...st(`appt:${a.id}`),
      ...(a.status === "cancelled" ? { flag: "Cancelled after payment. Record a refund if you returned the money." } : {}),
    });
  }
  for (const e of courses) {
    const date = localDate(e.paid_at);
    if (date < range.from || date > range.to) continue;
    rows.push({
      id: `enr:${e.id}`, date, kind: "income", source: "course", category: "Courses",
      title: one(e.course as { title: string } | null)?.title ?? "Course",
      party: one(e.client as { name: string } | null)?.name ?? null, method: e.payment_method === "stripe" ? "Card" : "Cash App", note: null,
      cents: cents(e.amount_usd), ref: `C-${short(e.id)}`, reference: null, ...st(`enr:${e.id}`),
    });
  }
  for (const m of manual) {
    rows.push({
      id: m.id, date: m.entry_date, kind: m.kind, source: "manual", category: m.category,
      title: m.description?.trim() || m.category, party: m.party, method: m.payment_method, note: m.description, cents: cents(m.amount_usd),
      ref: `JE-${String(m.ref_no).padStart(4, "0")}`, reference: m.reference, ...st(m.id),
    });
  }
  return rows.sort((x, y) => (x.date === y.date ? x.id.localeCompare(y.id) : x.date < y.date ? 1 : -1));
}

export interface Totals { income: number; refunds: number; expenses: number; net: number; taxes_paid: number }

/** Voided lines never count; tax payments are tracked separately and are not part of profit. */
const live = (rows: LedgerRow[]) => rows.filter((r) => !r.voided);

export function totalsOf(rows: LedgerRow[]): Totals {
  let income = 0, refunds = 0, expenses = 0, taxes_paid = 0;
  for (const r of live(rows)) {
    if (r.kind === "income") income += r.cents;
    else if (r.kind === "refund") refunds += r.cents;
    else if (r.kind === "tax") taxes_paid += r.cents;
    else expenses += r.cents;
  }
  return { income, refunds, expenses, net: income - refunds - expenses, taxes_paid };
}

/** Money in is positive, money out negative (tax payments are money out of the account too). */
export const signed = (r: LedgerRow) => (r.kind === "income" ? r.cents : -r.cents);

export interface Breakdown { label: string; group: string; cents: number; count: number }

function tally(rows: LedgerRow[], key: (r: LedgerRow) => { label: string; group: string }): Breakdown[] {
  const m = new Map<string, Breakdown>();
  for (const r of rows) {
    const { label, group } = key(r);
    const k = `${group}|${label}`;
    const cur = m.get(k) ?? { label, group, cents: 0, count: 0 };
    cur.cents += r.cents;
    cur.count += 1;
    m.set(k, cur);
  }
  return [...m.values()].sort((a, b) => b.cents - a.cents);
}

export const incomeBreakdown = (rows: LedgerRow[]) =>
  tally(live(rows).filter((r) => r.kind === "income"), (r) =>
    r.source === "session" ? { label: r.title, group: "Sessions" } : r.source === "course" ? { label: r.title, group: "Courses" } : { label: r.category, group: "Other income" });
export const expenseBreakdown = (rows: LedgerRow[]) =>
  tally(live(rows).filter((r) => r.kind === "expense"), (r) => ({ label: r.category, group: "Expenses" }));

export interface MonthPoint extends Totals { month: string }

/** One point per calendar month touched by the range (at most 61). */
export function monthSeries(rows: LedgerRow[], range: Range): MonthPoint[] {
  const out: MonthPoint[] = [];
  let y = Number(range.from.slice(0, 4)), m = Number(range.from.slice(5, 7));
  const ey = Number(range.to.slice(0, 4)), em = Number(range.to.slice(5, 7));
  while ((y < ey || (y === ey && m <= em)) && out.length < 61) {
    const key = `${y}-${String(m).padStart(2, "0")}`;
    out.push({ month: key, ...totalsOf(rows.filter((r) => r.date.startsWith(key))) });
    m += 1;
    if (m > 12) { m = 1; y += 1; }
  }
  return out;
}

/** Money still to come in: unpaid session holds and unpaid course requests (right now, not date-limited). */
export async function loadReceivables() {
  const supabase = supabaseServer();
  const [appts, enr] = await Promise.all([
    supabase.from("appointments").select("amount_usd").eq("status", "pending_payment"),
    supabase.from("enrollments").select("amount_usd").eq("status", "pending_payment").gt("amount_usd", 0),
  ]);
  const sum = (rows: { amount_usd: number | string }[] | null) => (rows ?? []).reduce((t, r) => t + cents(r.amount_usd), 0);
  return {
    sessions: { count: appts.data?.length ?? 0, cents: sum(appts.data) },
    courses: { count: enr.data?.length ?? 0, cents: sum(enr.data) },
  };
}

export interface Settings { tax_set_aside_percent: number; closed_through: string | null }

export async function loadSettings(): Promise<Settings> {
  const { data } = await supabaseServer().from("accounting_settings").select("tax_set_aside_percent, closed_through").eq("id", true).maybeSingle();
  return { tax_set_aside_percent: Number(data?.tax_set_aside_percent ?? 25), closed_through: data?.closed_through ?? null };
}

/** The refusal message when a date falls in a closed period, else null. */
export function closedMessage(date: string, s: Settings): string | null {
  if (!s.closed_through || date > s.closed_through) return null;
  return `The books are closed through ${s.closed_through}. Reopen the period in Accounting → Settings to change it.`;
}

/** Appends a line to the audit trail. Never throws: a failed log must not undo the change it describes. */
export async function audit(action: string, summary: string) {
  try {
    const session = await getAdminSession();
    await supabaseServer().from("accounting_audit").insert({ admin_email: session?.email ?? null, action, summary: summary.slice(0, 500) });
  } catch (err) {
    console.error("Accounting audit error:", err);
  }
}

export const describeEntry = (e: { kind: string; amount_usd: unknown; entry_date: string; category: string; party?: string | null }) =>
  `${KIND_LABEL[e.kind as EntryKind] ?? e.kind} ${usdText(cents(e.amount_usd))} on ${e.entry_date} · ${e.category}${e.party ? ` · ${e.party}` : ""}`;
export const usdText = (c: number) => `$${(c / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/* ---------- Reports ---------- */

export interface PnlLine { label: string; cents: number; prev: number }
export interface Pnl {
  income: PnlLine[]; refunds: PnlLine; net_revenue: PnlLine;
  expenses: PnlLine[]; total_expenses: PnlLine; net_income: PnlLine;
}

/** A profit-and-loss statement for `rows` with the matching figures from `prevRows`. */
export function profitAndLoss(rows: LedgerRow[], prevRows: LedgerRow[]): Pnl {
  const incomeKey = (r: LedgerRow) => (r.source === "session" ? "Session income" : r.source === "course" ? "Course income" : r.category);
  const sumBy = (list: LedgerRow[], kind: EntryKind, key: (r: LedgerRow) => string) => {
    const m = new Map<string, number>();
    for (const r of live(list)) if (r.kind === kind) m.set(key(r), (m.get(key(r)) ?? 0) + r.cents);
    return m;
  };
  const lines = (kind: EntryKind, key: (r: LedgerRow) => string) => {
    const now = sumBy(rows, kind, key), before = sumBy(prevRows, kind, key);
    return [...new Set([...now.keys(), ...before.keys()])]
      .map((label) => ({ label, cents: now.get(label) ?? 0, prev: before.get(label) ?? 0 }))
      .sort((a, b) => b.cents - a.cents || b.prev - a.prev);
  };
  const t = totalsOf(rows), p = totalsOf(prevRows);
  return {
    income: lines("income", incomeKey),
    refunds: { label: "Less refunds", cents: t.refunds, prev: p.refunds },
    net_revenue: { label: "Net revenue", cents: t.income - t.refunds, prev: p.income - p.refunds },
    expenses: lines("expense", (r) => r.category),
    total_expenses: { label: "Total expenses", cents: t.expenses, prev: p.expenses },
    net_income: { label: "Net income", cents: t.net, prev: p.net },
  };
}

export interface ScheduleCLine { line: string; cents: number; categories: string[] }

/** Expenses grouped by the Schedule C line they usually belong on. */
export function scheduleC(rows: LedgerRow[]): ScheduleCLine[] {
  const m = new Map<string, ScheduleCLine>();
  for (const r of live(rows)) {
    if (r.kind !== "expense") continue;
    const line = SCHEDULE_C[r.category] ?? "Line 27a · Other expenses";
    const cur = m.get(line) ?? { line, cents: 0, categories: [] };
    cur.cents += r.cents;
    if (!cur.categories.includes(r.category)) cur.categories.push(r.category);
    m.set(line, cur);
  }
  const num = (l: string) => parseFloat(l.replace(/^Line (\d+)([ab]?).*/, (_, n, s) => `${n}.${s === "b" ? 2 : s === "a" ? 1 : 0}`));
  return [...m.values()].sort((a, b) => num(a.line) - num(b.line));
}

export interface ClientTotal { name: string; cents: number; count: number }

/** Clients by money received in the period, after refunds paid back to them. */
export function topClients(rows: LedgerRow[], limit = 10): ClientTotal[] {
  const m = new Map<string, ClientTotal>();
  for (const r of live(rows)) {
    if (!r.party || (r.kind !== "income" && r.kind !== "refund")) continue;
    const k = r.party.trim().toLowerCase();
    const cur = m.get(k) ?? { name: r.party.trim(), cents: 0, count: 0 };
    cur.cents += r.kind === "income" ? r.cents : -r.cents;
    if (r.kind === "income") cur.count += 1;
    m.set(k, cur);
  }
  return [...m.values()].filter((c) => c.cents > 0).sort((a, b) => b.cents - a.cents).slice(0, limit);
}

/* ---------- Estimated taxes ---------- */

export interface TaxQuarter {
  q: number; from: string; to: string; due: string;
  net: number; set_aside: number; paid: number; remaining: number;
  status: "paid" | "due" | "overdue" | "upcoming" | "nothing_due";
  days_until_due: number;
}

/** The four IRS estimated-tax periods of a year, with what to set aside and what has been paid.
 *  The set-aside is cumulative (year-to-date profit × rate, less earlier quarters' estimates), so a
 *  loss in one quarter offsets profit in another. Payments count toward the first due date on or after them. */
export async function loadTaxYear(year: number, s: Settings) {
  const periods: [string, string, string][] = [
    [ymd(year, 1, 1), ymd(year, 3, 31), ymd(year, 4, 15)],
    [ymd(year, 4, 1), ymd(year, 5, 31), ymd(year, 6, 15)],
    [ymd(year, 6, 1), ymd(year, 8, 31), ymd(year, 9, 15)],
    [ymd(year, 9, 1), ymd(year, 12, 31), ymd(year + 1, 1, 15)],
  ];
  const rows = await loadLedger({ from: ymd(year, 1, 1), to: ymd(year + 1, 1, 31), key: "tax", label: "tax" });
  const inYear = rows.filter((r) => r.date <= ymd(year, 12, 31));
  const payments = live(rows).filter((r) => r.kind === "tax");
  const today = ymdToday();
  let estimatedSoFar = 0, paidSoFar = 0;
  const quarters: TaxQuarter[] = periods.map(([from, to, due], i) => {
    const net = totalsOf(inYear.filter((r) => r.date >= from && r.date <= to)).net;
    const ytdNet = totalsOf(inYear.filter((r) => r.date <= to)).net;
    const target = Math.round(Math.max(0, ytdNet) * (s.tax_set_aside_percent / 100));
    const set_aside = Math.max(0, target - estimatedSoFar);
    estimatedSoFar = Math.max(estimatedSoFar, target);
    // January's first two weeks still belong to last year's fourth payment.
    const prevDue = i === 0 ? ymd(year, 1, 15) : periods[i - 1][2];
    const paid = payments
      .filter((r) => r.date > prevDue && (i === 3 || r.date <= due))
      .reduce((t, r) => t + r.cents, 0);
    // An overpayment in one quarter carries forward as a credit toward the next.
    paidSoFar += paid;
    const remaining = Math.max(0, estimatedSoFar - paidSoFar);
    const days = daysBetween(today, due);
    const status: TaxQuarter["status"] =
      set_aside === 0 && remaining === 0 ? (paid > 0 ? "paid" : "nothing_due") : remaining === 0 ? "paid" : today > due ? "overdue" : today >= from ? "due" : "upcoming";
    return { q: i + 1, from, to, due, net, set_aside, paid, remaining, status, days_until_due: days };
  });
  return {
    year,
    percent: s.tax_set_aside_percent,
    quarters,
    total_set_aside: quarters.reduce((t, q) => t + q.set_aside, 0),
    total_paid: quarters.reduce((t, q) => t + q.paid, 0),
    net: totalsOf(inYear).net,
  };
}

/* ---------- Recurring entries ---------- */

export interface Recurring {
  id: string; name: string; kind: "income" | "expense"; category: string; amount_usd: number | string;
  party: string | null; payment_method: string | null; frequency: Frequency; next_date: string; end_date: string | null; active: boolean;
}
export const RECURRING_COLUMNS = "id, name, kind, category, amount_usd, party, payment_method, frequency, next_date, end_date, active";

/** The next occurrence after `date`. Month-based steps keep the day of month, clamped to short months. */
export function advance(date: string, f: Frequency, anchorDay = Number(date.slice(8, 10))): string {
  if (f === "weekly") return addDays(date, 7);
  const months = f === "monthly" ? 1 : f === "quarterly" ? 3 : 12;
  const y = Number(date.slice(0, 4)), m = Number(date.slice(5, 7)) + months;
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return ymd(y, m, Math.min(anchorDay, last));
}

export const isDue = (r: Recurring, today = ymdToday()) =>
  r.active && r.next_date <= today && (!r.end_date || r.next_date <= r.end_date);

export async function loadRecurring(): Promise<Recurring[]> {
  const { data, error } = await supabaseServer().from("accounting_recurring").select(RECURRING_COLUMNS).order("next_date");
  if (error) throw error;
  return (data ?? []) as Recurring[];
}

export function parseRecurring(body: Record<string, unknown>, partial = false): ParsedEntry {
  const v: Record<string, unknown> = {};
  const has = (k: string) => body[k] !== undefined;
  if (!partial || has("name")) {
    if (typeof body.name !== "string" || !body.name.trim() || body.name.trim().length > 120) return { ok: false, error: "Give it a name" };
    v.name = body.name.trim();
  }
  if (!partial || has("kind")) {
    if (body.kind !== "income" && body.kind !== "expense") return { ok: false, error: "Choose income or expense" };
    v.kind = body.kind;
  }
  if (!partial || has("frequency")) {
    if (!["weekly", "monthly", "quarterly", "yearly"].includes(body.frequency as string)) return { ok: false, error: "Choose how often it repeats" };
    v.frequency = body.frequency;
  }
  if (!partial || has("next_date")) {
    if (!isDate(body.next_date)) return { ok: false, error: "Enter a valid next date" };
    v.next_date = body.next_date;
  }
  if (has("end_date")) {
    if (body.end_date !== null && body.end_date !== "" && !isDate(body.end_date)) return { ok: false, error: "Enter a valid end date" };
    v.end_date = body.end_date || null;
  }
  if (has("active")) {
    if (typeof body.active !== "boolean") return { ok: false, error: "Invalid active flag" };
    v.active = body.active;
  }
  const base = parseEntry({ ...body, entry_date: undefined, description: undefined }, true);
  if (!base.ok) return base;
  for (const k of ["amount_usd", "category", "party", "payment_method"]) if (base.value[k] !== undefined) v[k] = base.value[k];
  if (!partial && (v.amount_usd === undefined || v.category === undefined)) return { ok: false, error: "Enter an amount and category" };
  return { ok: true, value: v };
}

/** CSV cell; text that a spreadsheet could read as a formula is neutralised. */
const csvCell = (v: string | null) => {
  let s = v ?? "";
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const dollars = (c: number) => (c / 100).toFixed(2);

export function ledgerCsv(rows: LedgerRow[]): string {
  const head = ["Date", "Ref", "Type", "Source", "Category", "Description", "Client / Vendor", "Method", "Receipt / invoice #", "Status", "Amount (USD)", "Signed amount (USD)"];
  const lines = [head.join(",")];
  for (const r of [...rows].reverse()) {
    const status = r.voided ? "Void" : r.reconciled ? "Reconciled" : "Open";
    lines.push([
      r.date, r.ref, r.kind, r.source, csvCell(r.category), csvCell(r.title), csvCell(r.party), csvCell(r.method), csvCell(r.reference),
      status, dollars(r.cents), r.voided ? "0.00" : dollars(signed(r)),
    ].join(","));
  }
  return "﻿" + lines.join("\r\n") + "\r\n";
}

export type ParsedEntry = { ok: true; value: Record<string, unknown> } | { ok: false; error: string };

/** Validates a manual entry. With `partial`, only fields present are checked and returned. */
export function parseEntry(body: Record<string, unknown>, partial = false): ParsedEntry {
  const v: Record<string, unknown> = {};
  const has = (k: string) => body[k] !== undefined;
  if (!partial || has("kind")) {
    if (!["income", "expense", "refund", "tax"].includes(body.kind as string)) return { ok: false, error: "Choose income, expense, refund or tax payment" };
    v.kind = body.kind;
  }
  if (!partial || has("entry_date")) {
    if (!isDate(body.entry_date)) return { ok: false, error: "Enter a valid date" };
    if (body.entry_date > addDays(ymdToday(), 1)) return { ok: false, error: "The date can't be in the future" };
    v.entry_date = body.entry_date;
  }
  if (!partial || has("amount_usd")) {
    const n = Number(body.amount_usd);
    if (body.amount_usd === "" || body.amount_usd === null || !Number.isFinite(n) || n <= 0 || n > 1_000_000) return { ok: false, error: "Enter an amount greater than $0" };
    v.amount_usd = Math.round(n * 100) / 100;
  }
  if (!partial || has("category")) {
    if (typeof body.category !== "string" || !body.category.trim() || body.category.length > 60) return { ok: false, error: "Choose a category" };
    v.category = body.category.trim();
  }
  for (const [k, max] of [["party", 200], ["description", 1000], ["payment_method", 40], ["reference", 80]] as const) {
    if (has(k)) {
      if (body[k] !== null && typeof body[k] !== "string") return { ok: false, error: `Invalid ${k.replace("_", " ")}` };
      const s = ((body[k] as string | null) ?? "").trim();
      if (s.length > max) return { ok: false, error: `${{ party: "Name", description: "Notes", payment_method: "Method", reference: "Reference" }[k]} is too long` };
      v[k] = s || null;
    }
  }
  if (v.kind && v.category && !categoriesFor(v.kind as EntryKind).includes(v.category as string)) {
    return { ok: false, error: "That category doesn't belong to this type of entry" };
  }
  return { ok: true, value: v };
}

export function ymdToday() {
  const { y, m, d } = businessToday();
  return ymd(y, m, d);
}
