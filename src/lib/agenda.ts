import { BUSINESS_TIMEZONE, zonedTimeToUtc } from "@/lib/slots";

/** y-m-d of "today" on the business clock. */
export function businessToday(now = Date.now()) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: BUSINESS_TIMEZONE, year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(new Date(now));
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  return { y: get("year"), m: get("month"), d: get("day") };
}

/** [start, end) of the business-clock day containing `now`, as UTC ms. */
export function businessDayBounds(now = Date.now()) {
  const { y, m, d } = businessToday(now);
  const next = new Date(Date.UTC(y, m - 1, d + 1));
  return {
    start: zonedTimeToUtc(y, m, d, 0, BUSINESS_TIMEZONE),
    end: zonedTimeToUtc(next.getUTCFullYear(), next.getUTCMonth() + 1, next.getUTCDate(), 0, BUSINESS_TIMEZONE),
  };
}

export const formatBusinessTime = (iso: string | number, withDate = false) =>
  new Intl.DateTimeFormat("en-US", {
    timeZone: BUSINESS_TIMEZONE,
    ...(withDate ? { weekday: "short", month: "short", day: "numeric" } : {}),
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(iso));
