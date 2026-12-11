import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { supabaseServer } from "@/lib/supabase/server";
import { parseEntry } from "@/lib/accounting";
import { UUID_RE } from "@/lib/validate";

type Ctx = { params: Promise<{ id: string }> };
const COLUMNS = "id, kind, entry_date, amount_usd, category, party, description, payment_method";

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
  // Kind and category are validated together, so fill in whichever one the edit leaves out.
  const { data: current } = await supabase.from("accounting_entries").select("kind, category").eq("id", id).maybeSingle();
  if (!current) return NextResponse.json({ error: "Entry not found" }, { status: 404 });
  const parsed = parseEntry({ kind: current.kind, category: current.category, ...body }, true);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });

  const { data, error } = await supabase
    .from("accounting_entries").update({ ...parsed.value, updated_at: new Date().toISOString() }).eq("id", id).select(COLUMNS).maybeSingle();
  if (error) {
    console.error("Accounting entry update error:", error);
    return NextResponse.json({ error: "Could not save the entry" }, { status: 500 });
  }
  if (!data) return NextResponse.json({ error: "Entry not found" }, { status: 404 });
  return NextResponse.json(data);
}

export async function DELETE(_req: NextRequest, { params }: Ctx) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const { id } = await params;
  if (!UUID_RE.test(id)) return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  const { error } = await supabaseServer().from("accounting_entries").delete().eq("id", id);
  if (error) {
    console.error("Accounting entry delete error:", error);
    return NextResponse.json({ error: "Could not delete the entry" }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
