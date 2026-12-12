import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { supabaseServer } from "@/lib/supabase/server";
import { RECURRING_COLUMNS, audit, isDue, loadRecurring, parseRecurring, usdText, ymdToday } from "@/lib/accounting";

export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const today = ymdToday();
    const items = await loadRecurring();
    return NextResponse.json({ items: items.map((r) => ({ ...r, due: isDue(r, today) })), today });
  } catch (err) {
    console.error("Recurring load error:", err);
    return NextResponse.json({ error: "Failed to load recurring entries" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const parsed = parseRecurring(body);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
  const { data, error } = await supabaseServer().from("accounting_recurring").insert(parsed.value).select(RECURRING_COLUMNS).single();
  if (error || !data) {
    console.error("Recurring create error:", error);
    return NextResponse.json({ error: "Could not save" }, { status: 500 });
  }
  await audit("recurring.create", `Recurring ${data.kind} "${data.name}" ${usdText(Math.round(Number(data.amount_usd) * 100))} ${data.frequency}, next ${data.next_date}`);
  return NextResponse.json(data, { status: 201 });
}
