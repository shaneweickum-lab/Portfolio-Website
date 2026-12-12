import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { supabaseServer } from "@/lib/supabase/server";
import { ROW_KEY_RE, audit, loadSettings, localDate, usdText } from "@/lib/accounting";

const ACTIONS = ["void", "unvoid", "reconcile", "unreconcile", "delete"] as const;
type Action = (typeof ACTIONS)[number];
const PAST: Record<Action, string> = { void: "Voided", unvoid: "Restored", reconcile: "Reconciled", unreconcile: "Un-reconciled", delete: "Deleted" };

/**
 * Acts on many ledger lines at once.
 *  - void / unvoid: any line. A voided line stays in the ledger but is left out of every total, which is how
 *    automatic session and course income (whose source records must stay) is taken off the books.
 *  - reconcile / unreconcile: tick lines off against the bank or Cash App statement.
 *  - delete: manual entries only; automatic lines are skipped (void them instead).
 * Lines dated inside a closed period are skipped, except for reconciling.
 */
export async function POST(request: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;
  let body: { action?: unknown; ids?: unknown; reason?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const action = body.action as Action;
  if (!ACTIONS.includes(action)) return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  if (!Array.isArray(body.ids) || body.ids.length === 0 || body.ids.length > 500 || !body.ids.every((k) => typeof k === "string" && ROW_KEY_RE.test(k))) {
    return NextResponse.json({ error: "Choose between 1 and 500 lines" }, { status: 400 });
  }
  const reason = typeof body.reason === "string" ? body.reason.trim().slice(0, 200) || null : null;
  const keys = [...new Set(body.ids as string[])].map((k) => k.toLowerCase());

  const supabase = supabaseServer();
  const manualIds = keys.filter((k) => !k.includes(":"));
  const apptIds = keys.filter((k) => k.startsWith("appt:")).map((k) => k.slice(5));
  const enrIds = keys.filter((k) => k.startsWith("enr:")).map((k) => k.slice(4));

  const [manual, appts, enrs, settings] = await Promise.all([
    manualIds.length ? supabase.from("accounting_entries").select("id, entry_date, amount_usd, kind").in("id", manualIds) : { data: [] },
    apptIds.length ? supabase.from("appointments").select("id, payment_received_at, amount_usd").in("id", apptIds).not("payment_received_at", "is", null) : { data: [] },
    enrIds.length ? supabase.from("enrollments").select("id, paid_at, amount_usd").in("id", enrIds).not("paid_at", "is", null) : { data: [] },
    loadSettings(),
  ]);

  // key → [date, cents]: only lines that really exist
  const found = new Map<string, { date: string; cents: number; manual: boolean }>();
  for (const m of manual.data ?? []) found.set(m.id, { date: m.entry_date, cents: Math.round(Number(m.amount_usd) * 100), manual: true });
  for (const a of appts.data ?? []) found.set(`appt:${a.id}`, { date: localDate(a.payment_received_at), cents: Math.round(Number(a.amount_usd) * 100), manual: false });
  for (const e of enrs.data ?? []) found.set(`enr:${e.id}`, { date: localDate(e.paid_at), cents: Math.round(Number(e.amount_usd) * 100), manual: false });

  const skipped: string[] = [];
  const targets: string[] = [];
  for (const k of keys) {
    const f = found.get(k);
    if (!f) { skipped.push(`${k}: not found`); continue; }
    if (action !== "reconcile" && action !== "unreconcile" && settings.closed_through && f.date <= settings.closed_through) {
      skipped.push(`${k}: in a closed period`); continue;
    }
    if (action === "delete" && !f.manual) { skipped.push(`${k}: automatic income can be voided, not deleted`); continue; }
    targets.push(k);
  }

  if (targets.length) {
    const now = new Date().toISOString();
    let error: unknown = null;
    if (action === "delete") {
      ({ error } = await supabase.from("accounting_entries").delete().in("id", targets));
      if (!error) await supabase.from("accounting_row_state").delete().in("row_key", targets);
    } else {
      // Keep the other flag as it is: read the current state, then write both columns.
      const { data: cur } = await supabase.from("accounting_row_state").select("row_key, voided_at, void_reason, reconciled_at").in("row_key", targets);
      const curOf = new Map((cur ?? []).map((c) => [c.row_key, c]));
      const rows = targets.map((k) => {
        const c = curOf.get(k);
        const base = { row_key: k, voided_at: c?.voided_at ?? null, void_reason: c?.void_reason ?? null, reconciled_at: c?.reconciled_at ?? null, updated_at: now };
        if (action === "void") return { ...base, voided_at: now, void_reason: reason };
        if (action === "unvoid") return { ...base, voided_at: null, void_reason: null };
        if (action === "reconcile") return { ...base, reconciled_at: c?.reconciled_at ?? now };
        return { ...base, reconciled_at: null };
      });
      ({ error } = await supabase.from("accounting_row_state").upsert(rows));
    }
    if (error) {
      console.error("Accounting bulk error:", error);
      return NextResponse.json({ error: "Could not update the selected lines" }, { status: 500 });
    }
    const total = targets.reduce((t, k) => t + (found.get(k)?.cents ?? 0), 0);
    await audit(`bulk.${action}`, `${PAST[action]} ${targets.length} ${targets.length === 1 ? "line" : "lines"} totalling ${usdText(total)}${reason ? ` (reason: ${reason})` : ""}`);
  }
  return NextResponse.json({ done: targets.length, skipped });
}
