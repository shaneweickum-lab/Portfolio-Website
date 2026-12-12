import { NextRequest, NextResponse } from "next/server";
import { getAdminSession, requireAdmin } from "@/lib/admin-auth";
import { supabaseServer } from "@/lib/supabase/server";
import { audit, closedMessage, describeEntry, loadSettings, parseEntry } from "@/lib/accounting";

const COLUMNS = "id, ref_no, kind, entry_date, amount_usd, category, party, description, payment_method, reference";

export async function POST(request: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const parsed = parseEntry(body);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
  const closed = closedMessage(parsed.value.entry_date as string, await loadSettings());
  if (closed) return NextResponse.json({ error: closed }, { status: 409 });

  const session = await getAdminSession();
  const { data, error } = await supabaseServer()
    .from("accounting_entries").insert({ ...parsed.value, created_by: session?.sub ?? null }).select(COLUMNS).single();
  if (error || !data) {
    console.error("Accounting entry create error:", error);
    return NextResponse.json({ error: "Could not save the entry" }, { status: 500 });
  }
  await audit("entry.create", `JE-${String(data.ref_no).padStart(4, "0")} added: ${describeEntry(data)}`);
  return NextResponse.json(data, { status: 201 });
}
