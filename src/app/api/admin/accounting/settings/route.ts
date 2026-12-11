import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { supabaseServer } from "@/lib/supabase/server";

/** The share of net profit to set aside for taxes (an estimate shown on the dashboard). */
export async function PATCH(request: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;
  let body: { tax_set_aside_percent?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const p = Number(body.tax_set_aside_percent);
  if (body.tax_set_aside_percent === "" || body.tax_set_aside_percent === null || !Number.isFinite(p) || p < 0 || p > 60) {
    return NextResponse.json({ error: "Enter a percentage from 0 to 60" }, { status: 400 });
  }
  const value = Math.round(p * 10) / 10;
  const { error } = await supabaseServer()
    .from("accounting_settings").upsert({ id: true, tax_set_aside_percent: value, updated_at: new Date().toISOString() });
  if (error) {
    console.error("Accounting settings error:", error);
    return NextResponse.json({ error: "Could not save the setting" }, { status: 500 });
  }
  return NextResponse.json({ tax_set_aside_percent: value });
}
