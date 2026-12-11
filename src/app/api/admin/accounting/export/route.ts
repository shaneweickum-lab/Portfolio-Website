import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { ledgerCsv, loadLedger, resolveRange } from "@/lib/accounting";

/** The full ledger for a range as a spreadsheet-ready CSV (for a bookkeeper or tax time). */
export async function GET(request: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const range = resolveRange(request.nextUrl.searchParams);
  if ("error" in range) return NextResponse.json({ error: range.error }, { status: 400 });
  try {
    const csv = ledgerCsv(await loadLedger(range));
    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="accounting-${range.from}-to-${range.to}.csv"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    console.error("Admin accounting export error:", err);
    return NextResponse.json({ error: "Failed to build the export" }, { status: 500 });
  }
}
