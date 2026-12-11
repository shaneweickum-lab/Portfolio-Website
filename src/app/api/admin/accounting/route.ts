import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import {
  expenseBreakdown, incomeBreakdown, loadLedger, loadReceivables, loadSettings, monthSeries, previousRange, resolveRange, totalsOf,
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
    const [rows, prevRows, receivables, settings] = await Promise.all([
      loadLedger(range), loadLedger(prev), loadReceivables(), loadSettings(),
    ]);
    const totals = totalsOf(rows);
    return NextResponse.json({
      range,
      totals,
      previous: totalsOf(prevRows),
      set_aside_percent: settings.tax_set_aside_percent,
      set_aside_cents: Math.round(Math.max(0, totals.net) * (settings.tax_set_aside_percent / 100)),
      months: monthSeries(rows, range),
      income_by: incomeBreakdown(rows),
      expenses_by: expenseBreakdown(rows),
      receivables,
      ledger: rows.slice(0, LEDGER_LIMIT),
      ledger_total: rows.length,
    });
  } catch (err) {
    console.error("Admin accounting error:", err);
    return NextResponse.json({ error: "Failed to load the accounting data" }, { status: 500 });
  }
}
