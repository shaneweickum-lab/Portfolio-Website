import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { loadSettings, loadTaxYear, ymdToday } from "@/lib/accounting";

/** Quarterly estimated-tax tracker for one calendar year (?year=YYYY, default this year). */
export async function GET(request: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const thisYear = Number(ymdToday().slice(0, 4));
  const raw = request.nextUrl.searchParams.get("year");
  const year = raw === null ? thisYear : Number(raw);
  if (!Number.isInteger(year) || year < 2020 || year > thisYear + 1) return NextResponse.json({ error: "Choose a year from 2020 on" }, { status: 400 });
  try {
    return NextResponse.json(await loadTaxYear(year, await loadSettings()));
  } catch (err) {
    console.error("Accounting taxes error:", err);
    return NextResponse.json({ error: "Failed to load the tax estimate" }, { status: 500 });
  }
}
