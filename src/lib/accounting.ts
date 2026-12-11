import { supabaseServer } from "@/lib/supabase/server";
import { BUSINESS_TIMEZONE } from "@/lib/slots";
import { businessToday } from "@/lib/agenda";

import { categoriesFor, type EntryKind } from "@/lib/accounting-constants";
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
  /** session paid, then cancelled: money may need refunding */
  flag?: string;
}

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

  const [appts, courses, manual] = await Promise.all([
    fetchAll<{ id: string; status: string; amount_usd: number | string; payment_received_at: string; client: unknown; service: unknown }>((a, b) =>
      supabase.from("appointments")
        .select("id, status, amount_usd, payment_received_at, client:clients(name), service:services(name)")
        .not("payment_received_at", "is", null).gte("payment_received_at", lo).lt("payment_received_at", hi)
        .order("payment_received_at", { ascending: false }).range(a, b)),
    fetchAll<{ id: string; amount_usd: number | string; paid_at: string; client: unknown; course: unknown }>((a, b) =>
      supabase.from("enrollments")
        .select("id, amount_usd, paid_at, client:clients(name), course:courses(title)")
        .eq("status", "active").gt("amount_usd", 0).not("paid_at", "is", null).gte("paid_at", lo).lt("paid_at", hi)
        .order("paid_at", { ascending: false }).range(a, b)),
    fetchAll<{ id: string; kind: EntryKind; entry_date: string; amount_usd: number | string; category: string; party: string | null; description: string | null; payment_method: string | null }>((a, b) =>
      supabase.from("accounting_entries")
        .select("id, kind, entry_date, amount_usd, category, party, description, payment_method")
        .gte("entry_date", range.from).lte("entry_date", range.to)
        .order("entry_date", { ascending: false }).range(a, b)),
  ]);

  const rows: LedgerRow[] = [];
  for (const a of appts) {
    const date = localDate(a.payment_received_at);
    if (date < range.from || date > range.to) continue;
    rows.push({
      id: `appt:${a.id}`, date, kind: "income", source: "session", category: "Sessions",
      title: one(a.service as { name: string } | null)?.name ?? "Session",
      party: one(a.client as { name: string } | null)?.name ?? null, method: "Cash App", note: null,
      cents: cents(a.amount_usd),
      ...(a.status === "cancelled" ? { flag: "Cancelled after payment. Record a refund if you returned the money." } : {}),
    });
  }
  for (const e of courses) {
    const date = localDate(e.paid_at);
    if (date < range.from || date > range.to) continue;
    rows.push({
      id: `enr:${e.id}`, date, kind: "income", source: "course", category: "Courses",
      title: one(e.course as { title: string } | null)?.title ?? "Course",
      party: one(e.client as { name: string } | null)?.name ?? null, method: "Cash App", note: null,
      cents: cents(e.amount_usd),
    });
  }
  for (const m of manual) {
    rows.push({
      id: m.id, date: m.entry_date, kind: m.kind, source: "manual", category: m.category,
      title: m.description?.trim() || m.category, party: m.party, method: m.payment_method, note: m.description, cents: cents(m.amount_usd),
    });
  }
  return rows.sort((x, y) => (x.date === y.date ? x.id.localeCompare(y.id) : x.date < y.date ? 1 : -1));
}

export interface Totals { income: number; refunds: number; expenses: number; net: number }

export function totalsOf(rows: LedgerRow[]): Totals {
  let income = 0, refunds = 0, expenses = 0;
  for (const r of rows) {
    if (r.kind === "income") income += r.cents;
    else if (r.kind === "refund") refunds += r.cents;
    else expenses += r.cents;
  }
  return { income, refunds, expenses, net: income - refunds - expenses };
}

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
  tally(rows.filter((r) => r.kind === "income"), (r) =>
    r.source === "session" ? { label: r.title, group: "Sessions" } : r.source === "course" ? { label: r.title, group: "Courses" } : { label: r.category, group: "Other income" });
export const expenseBreakdown = (rows: LedgerRow[]) =>
  tally(rows.filter((r) => r.kind === "expense"), (r) => ({ label: r.category, group: "Expenses" }));

export interface MonthPoint { month: string; income: number; refunds: number; expenses: number; net: number }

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

export async function loadSettings(): Promise<{ tax_set_aside_percent: number }> {
  const { data } = await supabaseServer().from("accounting_settings").select("tax_set_aside_percent").eq("id", true).maybeSingle();
  return { tax_set_aside_percent: Number(data?.tax_set_aside_percent ?? 25) };
}

/** CSV cell; text that a spreadsheet could read as a formula is neutralised. */
const csvCell = (v: string | null) => {
  let s = v ?? "";
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const dollars = (c: number) => (c / 100).toFixed(2);

export function ledgerCsv(rows: LedgerRow[]): string {
  const head = ["Date", "Type", "Source", "Category", "Description", "Client / Vendor", "Method", "Amount (USD)", "Signed amount (USD)"];
  const lines = [head.join(",")];
  for (const r of [...rows].reverse()) {
    const signed = r.kind === "income" ? r.cents : -r.cents;
    lines.push([
      r.date, r.kind, r.source, csvCell(r.category), csvCell(r.title), csvCell(r.party), csvCell(r.method),
      dollars(r.cents), dollars(signed),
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
    if (body.kind !== "income" && body.kind !== "expense" && body.kind !== "refund") return { ok: false, error: "Choose income, expense or refund" };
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
  for (const [k, max] of [["party", 200], ["description", 1000], ["payment_method", 40]] as const) {
    if (has(k)) {
      if (body[k] !== null && typeof body[k] !== "string") return { ok: false, error: `Invalid ${k.replace("_", " ")}` };
      const s = ((body[k] as string | null) ?? "").trim();
      if (s.length > max) return { ok: false, error: `${k === "party" ? "Name" : k === "description" ? "Notes" : "Method"} is too long` };
      v[k] = s || null;
    }
  }
  if (v.kind && v.category && !categoriesFor(v.kind as EntryKind).includes(v.category as string)) {
    return { ok: false, error: "That category doesn't belong to this type of entry" };
  }
  return { ok: true, value: v };
}

function ymdToday() {
  const { y, m, d } = businessToday();
  return ymd(y, m, d);
}
