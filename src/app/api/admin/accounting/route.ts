import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import {
  expenseBreakdown, incomeBreakdown, isDue, loadLedger, loadReceivables, loadRecurring, loadSettings, loadTaxYear, monthSeries,
  previousRange, profitAndLoss, resolveRange, scheduleC, topClients, totalsOf, ymdToday,
} from "@/lib/accounting";

const LEDGER_LIMIT = 1500;

/** Everything the accounting dashboard shows for one date range. Amounts are in whole cents. */
export async function GET(request: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;

  const range = resolveRange(request.nextUrl.searchParams);
  if ("error" in range) return NextResponse.json({ error: range.error }, { status: 400 });

  try {
    const prev = previousRange(range);
    const settings = await loadSettings();
    const today = ymdToday();
    const [rows, prevRows, receivables, recurring, taxYear] = await Promise.all([
      loadLedger(range), loadLedger(prev), loadReceivables(), loadRecurring(), loadTaxYear(Number(today.slice(0, 4)), settings),
    ]);
    const totals = totalsOf(rows);
    // The quarter whose payment is next (or overdue) and still owes something.
    const nextTax = taxYear.quarters.find((q) => q.status === "overdue" || q.status === "due") ?? null;
    return NextResponse.json({
      range,
      totals,
      previous: totalsOf(prevRows),
      set_aside_percent: settings.tax_set_aside_percent,
      set_aside_cents: Math.round(Math.max(0, totals.net) * (settings.tax_set_aside_percent / 100)),
      closed_through: settings.closed_through,
      months: monthSeries(rows, range),
      income_by: incomeBreakdown(rows),
      expenses_by: expenseBreakdown(rows),
      pnl: profitAndLoss(rows, prevRows),
      schedule_c: scheduleC(rows),
      top_clients: topClients(rows),
      receivables,
      attention: {
        unreconciled: rows.filter((r) => !r.voided && !r.reconciled).length,
        voided: rows.filter((r) => r.voided).length,
        flagged: rows.filter((r) => !r.voided && r.flag).length,
        recurring_due: recurring.filter((r) => isDue(r, today)).length,
        next_tax: nextTax ? { q: nextTax.q, due: nextTax.due, remaining: nextTax.remaining, status: nextTax.status, days: nextTax.days_until_due, year: taxYear.year } : null,
      },
      ledger: rows.slice(0, LEDGER_LIMIT),
      ledger_total: rows.length,
    });
  } catch (err) {
    console.error("Admin accounting error:", err);
    return NextResponse.json({ error: "Failed to load the accounting data" }, { status: 500 });
  }
}
