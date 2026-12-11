/**
 * Booking-slot rules, shared by the availability endpoint and the booking
 * endpoint so a time is bookable only if it is actually offered.
 *
 * Sessions are held in the BUSINESS timezone (Shane's local time), not the
 * server's. Clients see times converted to their own timezone.
 */

export const BUSINESS_TIMEZONE = process.env.BUSINESS_TIMEZONE || "America/New_York";
export const OPEN_HOUR = 9; // first session may start at 9:00
export const CLOSE_HOUR = 18; // every session must END by 18:00
export const MIN_LEAD_MS = 60 * 60_000; // must book at least an hour ahead
export const MAX_DAYS_AHEAD = 120;

/** Offset (ms) of `tz` from UTC at the given instant: local = utc + offset. */
function tzOffsetMs(utcMs: number, tz: string): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: tz,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(new Date(utcMs));
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  const asUtc = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"), get("second"));
  return asUtc - Math.floor(utcMs / 1000) * 1000;
}

/** The UTC instant at which the wall clock in `tz` reads y-m-d h:00. */
export function zonedTimeToUtc(y: number, m: number, d: number, hour: number, tz: string): number {
  const guess = Date.UTC(y, m - 1, d, hour, 0, 0);
  let utc = guess - tzOffsetMs(guess, tz);
  // Re-check around DST transitions.
  const adjusted = guess - tzOffsetMs(utc, tz);
  if (adjusted !== utc) utc = adjusted;
  return utc;
}

export function parseDate(date: unknown): { y: number; m: number; d: number } | null {
  if (typeof date !== "string") return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!match) return null;
  const [y, m, d] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const check = new Date(Date.UTC(y, m - 1, d));
  if (check.getUTCFullYear() !== y || check.getUTCMonth() !== m - 1 || check.getUTCDate() !== d) return null;
  return { y, m, d };
}

function addDays(y: number, m: number, d: number, days: number) {
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return { y: dt.getUTCFullYear(), m: dt.getUTCMonth() + 1, d: dt.getUTCDate() };
}

export interface Busy {
  scheduled_at: string;
  duration_minutes: number;
}

export function overlapsAny(startMs: number, endMs: number, busy: Busy[]): boolean {
  return busy.some((b) => {
    const s = new Date(b.scheduled_at).getTime();
    const e = s + b.duration_minutes * 60_000;
    return startMs < e && endMs > s;
  });
}

/** Every start time (UTC ms) Shane works on a given business-timezone day. */
function businessDaySlots(y: number, m: number, d: number, durationMinutes: number): number[] {
  const slots: number[] = [];
  const closeMs = zonedTimeToUtc(y, m, d, CLOSE_HOUR, BUSINESS_TIMEZONE);
  for (let hour = OPEN_HOUR; hour < CLOSE_HOUR; hour++) {
    const start = zonedTimeToUtc(y, m, d, hour, BUSINESS_TIMEZONE);
    if (start + durationMinutes * 60_000 <= closeMs) slots.push(start);
  }
  return slots;
}

/**
 * Slots to show a client who picked `date` (YYYY-MM-DD) in THEIR timezone.
 * Candidate business-hours slots from the neighbouring days are included
 * when they land on the client's calendar day.
 */
export function slotsForClientDate(
  date: { y: number; m: number; d: number },
  clientTz: string,
  durationMinutes: number,
  busy: Busy[],
  now = Date.now()
): number[] {
  const dayStart = zonedTimeToUtc(date.y, date.m, date.d, 0, clientTz);
  const next = addDays(date.y, date.m, date.d, 1);
  const dayEnd = zonedTimeToUtc(next.y, next.m, next.d, 0, clientTz);

  const out: number[] = [];
  for (const delta of [-1, 0, 1]) {
    const bd = addDays(date.y, date.m, date.d, delta);
    for (const start of businessDaySlots(bd.y, bd.m, bd.d, durationMinutes)) {
      if (start < dayStart || start >= dayEnd) continue;
      if (start < now + MIN_LEAD_MS) continue;
      if (start > now + MAX_DAYS_AHEAD * 86_400_000) continue;
      if (overlapsAny(start, start + durationMinutes * 60_000, busy)) continue;
      out.push(start);
    }
  }
  return out.sort((a, b) => a - b);
}

/** True when `whenMs` is exactly one of the slots the business offers. */
export function isOfferedSlot(whenMs: number, durationMinutes: number, now = Date.now()): boolean {
  if (whenMs < now + MIN_LEAD_MS || whenMs > now + MAX_DAYS_AHEAD * 86_400_000) return false;
  const local = new Intl.DateTimeFormat("en-CA", {
    timeZone: BUSINESS_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(whenMs)); // YYYY-MM-DD
  const parsed = parseDate(local);
  if (!parsed) return false;
  return businessDaySlots(parsed.y, parsed.m, parsed.d, durationMinutes).includes(whenMs);
}

/** Busy window to query for a client's date: wide enough for any neighbour. */
export function queryWindow(date: { y: number; m: number; d: number }) {
  const a = addDays(date.y, date.m, date.d, -2);
  const b = addDays(date.y, date.m, date.d, 3);
  return {
    from: new Date(Date.UTC(a.y, a.m - 1, a.d)).toISOString(),
    to: new Date(Date.UTC(b.y, b.m - 1, b.d)).toISOString(),
  };
}

export const HOLD_HOURS = 48;

/**
 * Unpaid requests hold a slot for HOLD_HOURS, then are cancelled so the time
 * is offered again. Run lazily before availability/booking checks.
 */
export async function expireStaleHolds(supabase: {
  from: (t: string) => any; // eslint-disable-line @typescript-eslint/no-explicit-any
}) {
  const cutoff = new Date(Date.now() - HOLD_HOURS * 3_600_000).toISOString();
  const { error } = await supabase
    .from("appointments")
    .update({ status: "cancelled" })
    .eq("status", "pending_payment")
    .lt("created_at", cutoff);
  if (error) console.error("Failed to expire stale holds:", error);
}
