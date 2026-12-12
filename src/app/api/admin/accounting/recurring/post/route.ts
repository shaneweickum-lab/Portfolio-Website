import { NextRequest, NextResponse } from "next/server";
import { getAdminSession, requireAdmin } from "@/lib/admin-auth";
import { supabaseServer } from "@/lib/supabase/server";
import { advance, audit, isDue, loadRecurring, loadSettings, usdText, ymdToday } from "@/lib/accounting";
import { UUID_RE } from "@/lib/validate";

const MAX_CATCH_UP = 60;

/**
 * Posts every occurrence that has come due (next_date on or before today) as a ledger entry and moves
 * next_date forward. Send { id } for one template, or nothing for all of them.
 * Occurrences inside a closed period are skipped (moved past) and reported.
 */
export async function POST(request: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;
  let body: { id?: unknown } = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }
  if (body.id !== undefined && (typeof body.id !== "string" || !UUID_RE.test(body.id))) {
    return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  }

  const supabase = supabaseServer();
  const today = ymdToday();
  const [all, settings, session] = await Promise.all([loadRecurring(), loadSettings(), getAdminSession()]);
  const templates = all.filter((r) => (body.id ? r.id === body.id : true) && isDue(r, today));

  let posted = 0, total = 0;
  const skipped: string[] = [];
  for (const r of templates) {
    const anchor = Number(r.next_date.slice(8, 10));
    let next = r.next_date;
    const entries: Record<string, unknown>[] = [];
    for (let i = 0; i < MAX_CATCH_UP && next <= today && (!r.end_date || next <= r.end_date); i++) {
      if (settings.closed_through && next <= settings.closed_through) {
        skipped.push(`${r.name} on ${next} (closed period)`);
      } else {
        entries.push({
          kind: r.kind, entry_date: next, amount_usd: r.amount_usd, category: r.category, party: r.party,
          payment_method: r.payment_method, description: `${r.name} (recurring)`, recurring_id: r.id, created_by: session?.sub ?? null,
        });
      }
      next = advance(next, r.frequency, anchor);
    }
    if (entries.length) {
      const { error } = await supabase.from("accounting_entries").insert(entries);
      if (error) {
        console.error("Recurring post error:", error);
        return NextResponse.json({ error: `Could not post "${r.name}"`, posted }, { status: 500 });
      }
      posted += entries.length;
      total += entries.length * Math.round(Number(r.amount_usd) * 100);
    }
    const ended = r.end_date && next > r.end_date;
    await supabase.from("accounting_recurring").update({ next_date: next, ...(ended ? { active: false } : {}), updated_at: new Date().toISOString() }).eq("id", r.id);
  }
  if (posted) await audit("recurring.post", `Posted ${posted} recurring ${posted === 1 ? "entry" : "entries"} totalling ${usdText(total)}`);
  return NextResponse.json({ posted, skipped });
}
