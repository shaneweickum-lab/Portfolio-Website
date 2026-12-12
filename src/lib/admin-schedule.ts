import { supabaseServer } from "@/lib/supabase/server";
import { loadSchedule } from "@/lib/schedule";
import { slotProblem, type SlotProblem } from "@/lib/slots";

/**
 * The admin's check for putting a session at `whenMs`: the same rules clients get, except notice,
 * horizon and "paused" don't apply. A collision with another session is never allowed; booking outside
 * working hours, over a buffer or blocked time, or past the daily cap is allowed with `force`.
 */
export async function adminSlotCheck(whenMs: number, durationMinutes: number, force: boolean, ignoreId?: string): Promise<{ problem: SlotProblem | "overlap" | null; message: string | null }> {
  const db = supabaseServer();
  const s = await loadSchedule(whenMs - 86_400_000, whenMs + 86_400_000, db);
  const end = whenMs + durationMinutes * 60_000;
  const hardClash = s.busy.some((b) => {
    if (b.id === ignoreId) return false;
    const bs = new Date(b.scheduled_at).getTime();
    return whenMs < bs + b.duration_minutes * 60_000 && end > bs;
  });
  if (hardClash) return { problem: "overlap", message: "Another session is already booked at that time." };
  const relaxed = { ...s, rules: { ...s.rules, min_notice_minutes: -60 * 24 * 365, max_days_ahead: 730, booking_paused: false } };
  const p = slotProblem(whenMs, durationMinutes, relaxed, Date.now(), ignoreId);
  if (!p || force) return { problem: null, message: null };
  const message = p === "not_offered" ? "That time is outside your available hours."
    : p === "day_full" ? "That day has reached your daily booking limit."
    : "That time is inside a buffer or blocked time.";
  return { problem: p, message };
}

/** Live sessions that fall inside [fromMs, toMs): used to warn before closing time that already has bookings. */
export async function sessionsBetween(fromMs: number, toMs: number) {
  const { data } = await supabaseServer()
    .from("appointments").select("id, scheduled_at, duration_minutes, client:clients(name), service:services(name)")
    .neq("status", "cancelled").neq("status", "no_show").lt("scheduled_at", new Date(toMs).toISOString())
    .gte("scheduled_at", new Date(fromMs - 6 * 3_600_000).toISOString());
  return (data ?? []).filter((a) => new Date(a.scheduled_at).getTime() + a.duration_minutes * 60_000 > fromMs);
}
