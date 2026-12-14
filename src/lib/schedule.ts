import { releaseCancelledAppointmentCodes } from "@/lib/promo";
import { supabaseServer } from "@/lib/supabase/server";
import { DEFAULT_RULES, dateInZone, type BookingRules, type Range, type Schedule } from "@/lib/slots";

type Db = ReturnType<typeof supabaseServer>;

export const RULE_COLUMNS =
  "slot_interval_minutes, buffer_minutes, min_notice_minutes, max_days_ahead, max_per_day, hold_hours, allow_client_cancel, allow_client_reschedule, change_notice_hours, max_reschedules, booking_paused, paused_message";

export async function loadRules(db: Db = supabaseServer()): Promise<BookingRules> {
  const { data } = await db.from("booking_settings").select(RULE_COLUMNS).eq("id", true).maybeSingle();
  return { ...DEFAULT_RULES, ...(data ?? {}) } as BookingRules;
}

/**
 * Everything the slot rules need for instants between `fromMs` and `toMs`: booking rules, weekly hours,
 * date overrides, live appointments and blocked time. Unpaid holds past their time limit are released first.
 */
export async function loadSchedule(fromMs: number, toMs: number, db: Db = supabaseServer()): Promise<Schedule> {
  const rules = await loadRules(db);
  await expireStaleHolds(db, rules.hold_hours);
  const pad = 2 * 86_400_000;
  const fromIso = new Date(fromMs - pad).toISOString(), toIso = new Date(toMs + pad).toISOString();
  const [weekly, overrides, busy, blocks] = await Promise.all([
    db.from("availability_rules").select("weekday, start_minute, end_minute"),
    db.from("availability_overrides").select("date, start_minute, end_minute, note")
      .gte("date", dateInZone(fromMs - pad)).lte("date", dateInZone(toMs + pad)),
    db.from("appointments").select("id, scheduled_at, duration_minutes")
      .gte("scheduled_at", fromIso).lt("scheduled_at", toIso).neq("status", "cancelled"),
    db.from("busy_blocks").select("starts_at, ends_at").lt("starts_at", toIso).gt("ends_at", fromIso),
  ]);
  for (const r of [weekly, overrides, busy, blocks]) if (r.error) throw r.error;

  const w = new Map<number, Range[]>();
  for (const r of weekly.data ?? []) w.set(r.weekday, [...(w.get(r.weekday) ?? []), [r.start_minute, r.end_minute] as Range]);
  for (const list of w.values()) list.sort((a, b) => a[0] - b[0]);

  const o: Schedule["overrides"] = new Map();
  for (const r of overrides.data ?? []) {
    const cur = o.get(r.date) ?? { closed: false, ranges: [], note: null };
    if (r.start_minute === null) cur.closed = true;
    else cur.ranges.push([r.start_minute, r.end_minute]);
    cur.note = cur.note ?? r.note;
    o.set(r.date, cur);
  }
  for (const v of o.values()) v.ranges.sort((a, b) => a[0] - b[0]);

  return {
    rules,
    weekly: w,
    overrides: o,
    busy: busy.data ?? [],
    blocks: (blocks.data ?? []).map((b) => ({ start: new Date(b.starts_at).getTime(), end: new Date(b.ends_at).getTime() })),
  };
}

/**
 * Unpaid requests hold a slot for `hours`, then are cancelled so the time is offered again.
 * Run lazily before availability and booking checks.
 */
export async function expireStaleHolds(db: Db = supabaseServer(), hours = DEFAULT_RULES.hold_hours) {
  const now = new Date().toISOString();
  const cutoff = new Date(Date.now() - hours * 3_600_000).toISOString();
  const { error } = await db
    .from("appointments")
    .update({ status: "cancelled", cancelled_at: now, cancelled_by: "system", cancel_reason: "Payment not received in time", updated_at: now })
    .eq("status", "pending_payment")
    .eq("source", "online") // sessions you booked yourself are never released automatically
    .lt("created_at", cutoff);
  if (error) console.error("Failed to expire stale holds:", error);
  else await releaseCancelledAppointmentCodes();
}

/** Validates a list of [start, end) minute ranges: in order, inside the day, not overlapping. */
export function parseRanges(v: unknown): Range[] | null {
  if (!Array.isArray(v) || v.length > 12) return null;
  const out: Range[] = [];
  for (const r of v) {
    if (!Array.isArray(r) || r.length !== 2) return null;
    const [a, b] = r.map(Number);
    if (!Number.isInteger(a) || !Number.isInteger(b) || a < 0 || b > 1440 || b <= a || a % 5 || b % 5) return null;
    out.push([a, b]);
  }
  out.sort((x, y) => x[0] - y[0]);
  for (let i = 1; i < out.length; i++) if (out[i][0] < out[i - 1][1]) return null;
  return out;
}
