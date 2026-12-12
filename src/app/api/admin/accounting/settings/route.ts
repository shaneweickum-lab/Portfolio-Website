import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { supabaseServer } from "@/lib/supabase/server";
import { audit, isDate, loadSettings, ymdToday } from "@/lib/accounting";

/** Tax set-aside percentage and the "books closed through" date. Send either or both. */
export async function PATCH(request: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;
  let body: { tax_set_aside_percent?: unknown; closed_through?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const update: Record<string, unknown> = {};
  const notes: string[] = [];
  const before = await loadSettings();

  if (body.tax_set_aside_percent !== undefined) {
    const p = Number(body.tax_set_aside_percent);
    if (body.tax_set_aside_percent === "" || body.tax_set_aside_percent === null || !Number.isFinite(p) || p < 0 || p > 60) {
      return NextResponse.json({ error: "Enter a percentage from 0 to 60" }, { status: 400 });
    }
    update.tax_set_aside_percent = Math.round(p * 10) / 10;
    notes.push(`tax set-aside ${before.tax_set_aside_percent}% → ${update.tax_set_aside_percent}%`);
  }
  if (body.closed_through !== undefined) {
    if (body.closed_through === null || body.closed_through === "") {
      update.closed_through = null;
      notes.push(before.closed_through ? `reopened the books (were closed through ${before.closed_through})` : "books left open");
    } else {
      if (!isDate(body.closed_through)) return NextResponse.json({ error: "Enter a valid date" }, { status: 400 });
      if (body.closed_through >= ymdToday()) return NextResponse.json({ error: "You can only close days that have already ended" }, { status: 400 });
      update.closed_through = body.closed_through;
      notes.push(`closed the books through ${body.closed_through}`);
    }
  }
  if (!notes.length) return NextResponse.json({ error: "Nothing to change" }, { status: 400 });

  const { error } = await supabaseServer()
    .from("accounting_settings").upsert({ id: true, ...update, updated_at: new Date().toISOString() });
  if (error) {
    console.error("Accounting settings error:", error);
    return NextResponse.json({ error: "Could not save the setting" }, { status: 500 });
  }
  await audit("settings", notes.join("; "));
  return NextResponse.json(await loadSettings());
}
