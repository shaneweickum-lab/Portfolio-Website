/** Calendar date (YYYY-MM-DD) of an instant in a time zone. */
function dayIn(ms: number, timeZone: string): string {
  try {
    return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(ms));
  } catch {
    return new Date(ms).toISOString().slice(0, 10);
  }
}

function timeIn(iso: string, timeZone: string): string {
  try {
    return new Intl.DateTimeFormat("en-US", { timeZone, hour: "numeric", minute: "2-digit" }).format(new Date(iso));
  } catch {
    return new Intl.DateTimeFormat("en-US", { timeZone: "UTC", hour: "numeric", minute: "2-digit" }).format(new Date(iso));
  }
}

/** "today at 3:00 PM", "tomorrow at 9:30 AM", or "Thu at 8:00 AM", in the client's own zone. */
export function reminderWhen(iso: string, timeZone: string, now = Date.now()): string {
  const day = dayIn(Date.parse(iso), timeZone);
  const t = timeIn(iso, timeZone);
  if (day === dayIn(now, timeZone)) return `today at ${t}`;
  if (day === dayIn(now + 86_400_000, timeZone)) return `tomorrow at ${t}`;
  let wd = "";
  try { wd = new Intl.DateTimeFormat("en-US", { timeZone, weekday: "short" }).format(new Date(iso)); } catch {}
  return `${wd || "soon"} at ${t}`;
}
