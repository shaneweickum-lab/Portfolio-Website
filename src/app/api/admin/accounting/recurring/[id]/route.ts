import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { supabaseServer } from "@/lib/supabase/server";
import { RECURRING_COLUMNS, audit, parseRecurring } from "@/lib/accounting";
import { UUID_RE } from "@/lib/validate";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, { params }: Ctx) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const { id } = await params;
  if (!UUID_RE.test(id)) return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const supabase = supabaseServer();
  const { data: current } = await supabase.from("accounting_recurring").select("kind, category").eq("id", id).maybeSingle();
  if (!current) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const parsed = parseRecurring({ kind: current.kind, category: current.category, ...body }, true);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
  const { data, error } = await supabase
    .from("accounting_recurring").update({ ...parsed.value, updated_at: new Date().toISOString() }).eq("id", id).select(RECURRING_COLUMNS).maybeSingle();
  if (error || !data) {
    console.error("Recurring update error:", error);
    return NextResponse.json({ error: "Could not save" }, { status: 500 });
  }
  await audit("recurring.update", `Recurring "${data.name}" updated${body.active === false ? " (paused)" : body.active === true ? " (resumed)" : ""}`);
  return NextResponse.json(data);
}

/** Deletes the template only; entries it already posted stay in the ledger. */
export async function DELETE(_req: NextRequest, { params }: Ctx) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const { id } = await params;
  if (!UUID_RE.test(id)) return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  const supabase = supabaseServer();
  const { data: current } = await supabase.from("accounting_recurring").select("name").eq("id", id).maybeSingle();
  if (!current) return NextResponse.json({ ok: true });
  const { error } = await supabase.from("accounting_recurring").delete().eq("id", id);
  if (error) {
    console.error("Recurring delete error:", error);
    return NextResponse.json({ error: "Could not delete" }, { status: 500 });
  }
  await audit("recurring.delete", `Recurring "${current.name}" deleted (posted entries kept)`);
  return NextResponse.json({ ok: true });
}
