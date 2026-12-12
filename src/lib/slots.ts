/**
 * Booking-slot rules, shared by the availability endpoints, the booking endpoint, client
 * rescheduling and the admin calendar, so a time is bookable only if it is actually offered.
 *
 * Sessions are held in the BUSINESS timezone (Shane's local time), not the server's. Clients see
 * times converted to their own timezone. Availability (weekly hours, date overrides, blocked time,
 * booking rules) is edited in the admin and loaded by `loadSchedule` in "@/lib/schedule".
 *
 * Everything in this file is pure: no database access.
 */

export const BUSINESS_TIMEZONE = process.env.BUSINESS_TIMEZONE || "America/New_York";

export interface BookingRules {
  slot_interval_minutes: number;
  buffer_minutes: number;
  min_notice_minutes: number;
  max_days_ahead: number;
  max_per_day: number | null;
  hold_hours: number;
  allow_client_cancel: boolean;
  allow_client_reschedule: boolean;
  change_notice_hours: number;
  max_reschedules: number;
  booking_paused: boolean;
  paused_message: string | null;
}

export const DEFAULT_RULES: BookingRules = {
  slot_interval_minutes: 60, buffer_minutes: 0, min_notice_minutes: 60, max_days_ahead: 120, max_per_day: null,
  hold_hours: 48, allow_client_cancel: true, allow_client_reschedule: true, change_notice_hours: 24, max_reschedules: 2,
  booking_paused: false, paused_message: null,
};

export type Range = [number, number]; // minutes from local midnight, [start, end)

export interface Busy {
  scheduled_at: string;
  duration_minutes: number;
  id?: string;
}

export interface Schedule {
  rules: BookingRules;
  /** weekday (0 = Sunday) → ranges */
  weekly: Map<number, Range[]>;
  /** YYYY-MM-DD → closed all day, or that date's only ranges */
  overrides: Map<string, { closed: boolean; ranges: Range[]; note: string | null }>;
  /** live appointments near the dates being looked at */
  busy: Busy[];
  /** blocked time, as UTC ms */
  blocks: { start: number; end: number }[];
}

/** Offset (ms) of `tz` from UTC at the given instant: local = utc + offset. */
function tzOffsetMs(utcMs: number, tz: string): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit",
  }).formatToParts(new Date(utcMs));
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  const asUtc = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"), get("second"));
  return asUtc - Math.floor(utcMs / 1000) * 1000;
}

/** The UTC instant at which the wall clock in `tz` reads y-m-d hour:minute. */
export function zonedTimeToUtc(y: number, m: number, d: number, hour: number, tz: string, minute = 0): number {
  const guess = Date.UTC(y, m - 1, d, hour, minute, 0);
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

export function addDays(y: number, m: number, d: number, days: number) {
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return { y: dt.getUTCFullYear(), m: dt.getUTCMonth() + 1, d: dt.getUTCDate() };
}

export const ymdKey = (y: number, m: number, d: number) => `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;

/** The calendar date (YYYY-MM-DD) of an instant in `tz`. */
export function dateInZone(ms: number, tz = BUSINESS_TIMEZONE): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(ms));
}

/** Minutes past midnight of an instant on the business clock. */
export function businessMinute(ms: number): number {
  const p = new Intl.DateTimeFormat("en-US", { timeZone: BUSINESS_TIMEZONE, hourCycle: "h23", hour: "2-digit", minute: "2-digit" }).formatToParts(new Date(ms));
  return Number(p.find((x) => x.type === "hour")?.value) * 60 + Number(p.find((x) => x.type === "minute")?.value);
}

const spanOf = (b: Busy) => {
  const s = new Date(b.scheduled_at).getTime();
  return [s, s + b.duration_minutes * 60_000] as const;
};

/** True when [startMs, endMs) collides with an appointment (allowing `bufferMin` either side) or a block. */
export function overlapsAny(startMs: number, endMs: number, busy: Busy[], bufferMin = 0, blocks: Schedule["blocks"] = [], ignoreId?: string): boolean {
  const buf = bufferMin * 60_000;
  if (busy.some((b) => {
    if (ignoreId && b.id === ignoreId) return false;
    const [s, e] = spanOf(b);
    return startMs < e + buf && endMs + buf > s;
  })) return true;
  return blocks.some((b) => startMs < b.end && endMs > b.start);
}

/** The working hours of one business-clock date: its override if it has one, else the weekly hours. */
export function windowsFor(y: number, m: number, d: number, s: Schedule): Range[] {
  const o = s.overrides.get(ymdKey(y, m, d));
  if (o) return o.closed ? [] : o.ranges;
  const weekday = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return s.weekly.get(weekday) ?? [];
}

/** Every start time (UTC ms) offered on a business-clock date, before checking bookings. */
export function candidateStarts(y: number, m: number, d: number, durationMinutes: number, s: Schedule): number[] {
  const step = Math.max(5, s.rules.slot_interval_minutes);
  const out: number[] = [];
  for (const [a, b] of windowsFor(y, m, d, s)) {
    for (let t = a; t + durationMinutes <= b; t += step) {
      out.push(zonedTimeToUtc(y, m, d, Math.floor(t / 60), BUSINESS_TIMEZONE, t % 60));
    }
  }
  return [...new Set(out)].sort((x, z) => x - z);
}

/** Live bookings already on a business-clock date (for the daily cap). */
function bookingsOn(dateKey: string, s: Schedule, ignoreId?: string) {
  return s.busy.filter((b) => b.id !== ignoreId && dateInZone(new Date(b.scheduled_at).getTime()) === dateKey).length;
}

export type SlotProblem = "paused" | "too_soon" | "too_far" | "not_offered" | "taken" | "day_full";

/** Why `whenMs` can't be booked, or null when it can. `ignoreId` skips the appointment being moved. */
export function slotProblem(whenMs: number, durationMinutes: number, s: Schedule, now = Date.now(), ignoreId?: string): SlotProblem | null {
  if (s.rules.booking_paused) return "paused";
  if (whenMs < now + s.rules.min_notice_minutes * 60_000) return "too_soon";
  if (whenMs > now + s.rules.max_days_ahead * 86_400_000) return "too_far";
  const key = dateInZone(whenMs);
  const p = parseDate(key)!;
  if (!candidateStarts(p.y, p.m, p.d, durationMinutes, s).includes(whenMs)) return "not_offered";
  if (s.rules.max_per_day && bookingsOn(key, s, ignoreId) >= s.rules.max_per_day) return "day_full";
  if (overlapsAny(whenMs, whenMs + durationMinutes * 60_000, s.busy, s.rules.buffer_minutes, s.blocks, ignoreId)) return "taken";
  return null;
}

export const SLOT_MESSAGES: Record<SlotProblem, string> = {
  paused: "Online booking is paused right now. Please check back soon.",
  too_soon: "That time is too soon to book. Please choose a later time.",
  too_far: "That date is too far ahead to book yet.",
  not_offered: "That time isn't available. Please pick one of the listed times.",
  taken: "This time slot was just taken. Please pick another.",
  day_full: "That day is fully booked. Please choose another day.",
};

/** Open start times on one business-clock date. */
export function openStartsOnBusinessDate(y: number, m: number, d: number, durationMinutes: number, s: Schedule, now = Date.now(), ignoreId?: string): number[] {
  if (s.rules.booking_paused) return [];
  const key = ymdKey(y, m, d);
  if (s.rules.max_per_day && bookingsOn(key, s, ignoreId) >= s.rules.max_per_day) return [];
  const lo = now + s.rules.min_notice_minutes * 60_000, hi = now + s.rules.max_days_ahead * 86_400_000;
  return candidateStarts(y, m, d, durationMinutes, s).filter((t) =>
    t >= lo && t <= hi && !overlapsAny(t, t + durationMinutes * 60_000, s.busy, s.rules.buffer_minutes, s.blocks, ignoreId));
}

/**
 * Slots to show a client who picked `date` (YYYY-MM-DD) in THEIR timezone. Business days either
 * side are included when their slots land on the client's calendar day.
 */
export function slotsForClientDate(
  date: { y: number; m: number; d: number }, clientTz: string, durationMinutes: number, s: Schedule, now = Date.now(), ignoreId?: string,
): number[] {
  const dayStart = zonedTimeToUtc(date.y, date.m, date.d, 0, clientTz);
  const next = addDays(date.y, date.m, date.d, 1);
  const dayEnd = zonedTimeToUtc(next.y, next.m, next.d, 0, clientTz);
  const out: number[] = [];
  for (const delta of [-1, 0, 1]) {
    const bd = addDays(date.y, date.m, date.d, delta);
    for (const t of openStartsOnBusinessDate(bd.y, bd.m, bd.d, durationMinutes, s, now, ignoreId)) {
      if (t >= dayStart && t < dayEnd) out.push(t);
    }
  }
  return [...new Set(out)].sort((a, b) => a - b);
}

/** For each day of a month in the client's timezone, how many slots are open. */
export function monthAvailability(y: number, m: number, clientTz: string, durationMinutes: number, s: Schedule, now = Date.now(), ignoreId?: string) {
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const out: Record<string, number> = {};
  for (let d = 1; d <= days; d++) {
    const n = slotsForClientDate({ y, m, d }, clientTz, durationMinutes, s, now, ignoreId).length;
    if (n) out[ymdKey(y, m, d)] = n;
  }
  return out;
}

/** UTC window that covers a client's month plus neighbouring business days (for loading bookings). */
export function monthWindow(y: number, m: number) {
  const a = addDays(y, m, 1, -2);
  const b = addDays(y, m + 1, 1, 2);
  return { from: Date.UTC(a.y, a.m - 1, a.d), to: Date.UTC(b.y, b.m - 1, b.d) };
}

/** UTC window for one client date plus neighbours. */
export function dayWindow(date: { y: number; m: number; d: number }) {
  const a = addDays(date.y, date.m, date.d, -2);
  const b = addDays(date.y, date.m, date.d, 3);
  return { from: Date.UTC(a.y, a.m - 1, a.d), to: Date.UTC(b.y, b.m - 1, b.d) };
}

/** "9:00 AM" style label for minutes past midnight. */
export function minuteLabel(min: number) {
  const h = Math.floor(min / 60) % 24, mm = min % 60;
  const ampm = h < 12 || min === 1440 ? "AM" : "PM";
  return `${((h + 11) % 12) + 1}:${String(mm).padStart(2, "0")} ${ampm}`;
}
