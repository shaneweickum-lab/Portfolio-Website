"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useAdminData } from "@/components/admin/api";
import { minuteIn } from "@/components/admin/admin-time-picker";
import { ErrorState, LoadingState, STATUS_LABEL, one, type AppointmentRow, type Status } from "@/components/admin/ui";
import { addDays, dateInZone, parseDate, ymdKey, zonedTimeToUtc, type Range } from "@/lib/slots";

interface Avail {
  weekly: { weekday: number; start_minute: number; end_minute: number }[];
  overrides: { date: string; start_minute: number | null; end_minute: number | null; note: string | null }[];
  timezone: string;
}
interface Block { id: string; starts_at: string; ends_at: string; note: string | null }

const HOUR_PX = 52;
const COLOR: Record<Status, string> = {
  pending_payment: "#e6c86e",
  confirmed: "#7fd1ae",
  completed: "#9bb8ff",
  cancelled: "#d98b8b",
  no_show: "#c9a0dc",
};

const keyToParts = (k: string) => parseDate(k)!;
const shiftKey = (k: string, n: number) => { const p = keyToParts(k); const r = addDays(p.y, p.m, p.d, n); return ymdKey(r.y, r.m, r.d); };
const weekdayOf = (k: string) => { const p = keyToParts(k); return new Date(Date.UTC(p.y, p.m - 1, p.d)).getUTCDay(); };
const mondayOf = (k: string) => shiftKey(k, -((weekdayOf(k) + 6) % 7));
const startOf = (k: string, tz: string) => { const p = keyToParts(k); return zonedTimeToUtc(p.y, p.m, p.d, 0, tz); };
const dayLabel = (k: string, opts: Intl.DateTimeFormatOptions) => new Date(`${k}T12:00:00Z`).toLocaleDateString("en-US", { ...opts, timeZone: "UTC" });
const hourLabel = (h: number) => new Date(Date.UTC(2000, 0, 1, h)).toLocaleTimeString("en-US", { hour: "numeric", timeZone: "UTC" });

export function SessionsCalendar({ onNew, refreshKey }: { onNew: (tz: string, at?: { date: string; minute: number }) => void; refreshKey: number }) {
  const avail = useAdminData<Avail>("/api/admin/availability");
  if (avail.loading && !avail.data) return <LoadingState />;
  if (avail.error && !avail.data) return <ErrorState message={avail.error} onRetry={avail.reload} />;
  if (!avail.data) return null;
  return <Week avail={avail.data} onNew={onNew} refreshKey={refreshKey} />;
}

function Week({ avail, onNew, refreshKey }: { avail: Avail; onNew: (tz: string, at?: { date: string; minute: number }) => void; refreshKey: number }) {
  const tz = avail.timezone;
  const [today, setToday] = useState(() => dateInZone(Date.now(), tz));
  const [selected, setSelected] = useState(today);
  const [showCancelled, setShowCancelled] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const monday = mondayOf(selected);
  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => shiftKey(monday, i)), [monday]);

  useEffect(() => {
    const t = window.setInterval(() => { setNow(Date.now()); setToday(dateInZone(Date.now(), tz)); }, 60_000);
    return () => window.clearInterval(t);
  }, [tz]);

  const from = new Date(startOf(monday, tz)).toISOString();
  const to = new Date(startOf(shiftKey(monday, 7), tz)).toISOString();
  const cal = useAdminData<{ appointments: AppointmentRow[]; blocks: Block[] }>(`/api/admin/appointments?from=${from}&to=${to}&r=${refreshKey}`);

  const weekly = useMemo(() => {
    const m = new Map<number, Range[]>();
    for (const r of avail.weekly) m.set(r.weekday, [...(m.get(r.weekday) ?? []), [r.start_minute, r.end_minute]]);
    return m;
  }, [avail.weekly]);
  const overrides = useMemo(() => {
    const m = new Map<string, { closed: boolean; ranges: Range[]; note: string | null }>();
    for (const o of avail.overrides) {
      const cur = m.get(o.date) ?? { closed: false, ranges: [], note: o.note };
      if (o.start_minute === null) cur.closed = true;
      else cur.ranges.push([o.start_minute, o.end_minute!]);
      m.set(o.date, cur);
    }
    return m;
  }, [avail.overrides]);
  const hoursFor = (k: string): Range[] => {
    const o = overrides.get(k);
    if (o) return o.closed ? [] : o.ranges;
    return weekly.get(weekdayOf(k)) ?? [];
  };

  // Each session/block cut into per-day pieces on the business clock.
  const events = useMemo(() => {
    const out = new Map<string, { kind: "appt" | "block"; top: number; end: number; a?: AppointmentRow; b?: Block }[]>();
    const push = (k: string, v: { kind: "appt" | "block"; top: number; end: number; a?: AppointmentRow; b?: Block }) => out.set(k, [...(out.get(k) ?? []), v]);
    const place = (startMs: number, endMs: number, item: { kind: "appt" | "block"; a?: AppointmentRow; b?: Block }) => {
      for (const k of days) {
        const ds = startOf(k, tz), de = startOf(shiftKey(k, 1), tz);
        if (endMs <= ds || startMs >= de) continue;
        const top = startMs <= ds ? 0 : minuteIn(startMs, tz);
        const end = endMs >= de ? 1440 : minuteIn(endMs, tz) || 1440;
        push(k, { ...item, top, end });
      }
    };
    for (const a of cal.data?.appointments ?? []) {
      if (a.status === "cancelled" && !showCancelled) continue;
      const s = Date.parse(a.scheduled_at);
      place(s, s + a.duration_minutes * 60_000, { kind: "appt", a });
    }
    for (const b of cal.data?.blocks ?? []) place(Date.parse(b.starts_at), Date.parse(b.ends_at), { kind: "block", b });
    return out;
  }, [cal.data, days, tz, showCancelled]);

  // Visible hours: at least 8am–8pm, widened to fit your hours and anything booked.
  const [h0, h1] = useMemo(() => {
    let lo = 8 * 60, hi = 20 * 60;
    for (const k of days) {
      for (const [a, b] of hoursFor(k)) { lo = Math.min(lo, a); hi = Math.max(hi, b); }
      for (const e of events.get(k) ?? []) { lo = Math.min(lo, e.top); hi = Math.max(hi, e.end); }
    }
    return [Math.floor(lo / 60), Math.min(24, Math.ceil(hi / 60))];
    // eslint-disable-next-line react-hooks/exhaustive-deps -- hoursFor is derived from weekly/overrides
  }, [days, events, weekly, overrides]);
  const hours = Array.from({ length: h1 - h0 }, (_, i) => h0 + i);
  const px = (min: number) => ((min - h0 * 60) / 60) * HOUR_PX;

  const counts = useMemo(() => {
    const c: Partial<Record<Status, number>> = {};
    for (const a of cal.data?.appointments ?? []) {
      const s = Date.parse(a.scheduled_at);
      if (s >= Date.parse(from) && s < Date.parse(to)) c[a.status] = (c[a.status] ?? 0) + 1;
    }
    return c;
  }, [cal.data, from, to]);

  const rangeLabel = (() => {
    const a = keyToParts(days[0]), b = keyToParts(days[6]);
    const left = dayLabel(days[0], { month: "short", day: "numeric" });
    const right = a.m === b.m ? `${b.d}, ${b.y}` : dayLabel(days[6], { month: "short", day: "numeric", year: "numeric" });
    return `${left} – ${right}`;
  })();

  const column = (k: string) => {
    const hrs = hoursFor(k);
    const o = overrides.get(k);
    const isToday = k === today;
    const nowMin = isToday ? minuteIn(now, tz) : null;
    return (
      <div key={k} className="relative border-l border-border/50" style={{ height: hours.length * HOUR_PX }}
        onClick={(e) => {
          if (e.target !== e.currentTarget && !(e.target as HTMLElement).dataset.grid) return;
          const y = e.clientY - e.currentTarget.getBoundingClientRect().top;
          const minute = Math.max(0, Math.min(1425, Math.floor((h0 * 60 + (y / HOUR_PX) * 60) / 15) * 15));
          onNew(tz, { date: k, minute });
        }}>
        {/* off-hours shading */}
        <div data-grid="1" className="absolute inset-0 bg-[repeating-linear-gradient(135deg,transparent_0_6px,rgb(255_255_255/0.025)_6px_7px)]" />
        {hrs.map(([a, b]) => (
          <div key={`${a}-${b}`} data-grid="1" className="absolute inset-x-0 bg-signal/[0.06]" style={{ top: px(Math.max(a, h0 * 60)), height: px(Math.min(b, h1 * 60)) - px(Math.max(a, h0 * 60)) }} />
        ))}
        {hours.map((h) => <div key={h} data-grid="1" className="absolute inset-x-0 border-t border-border/40" style={{ top: px(h * 60) }} />)}
        {o?.closed ? <p className="pointer-events-none absolute inset-x-1 top-1 truncate text-center text-[10px] uppercase tracking-wider text-danger/80">Off{o.note ? ` · ${o.note}` : ""}</p> : null}

        {(events.get(k) ?? []).map((ev, i) => {
          const top = px(Math.max(ev.top, h0 * 60));
          const height = Math.max(20, px(Math.min(ev.end, h1 * 60)) - top - 2);
          if (ev.kind === "block") {
            return (
              <div key={`b${ev.b!.id}${i}`} title={ev.b!.note ?? "Blocked"} className="absolute inset-x-1 overflow-hidden rounded-md border border-dashed border-faint/60 bg-surface-muted/70 px-1.5 py-0.5 text-[11px] text-muted"
                style={{ top, height }}>Blocked{ev.b!.note ? ` · ${ev.b!.note}` : ""}</div>
            );
          }
          const a = ev.a!;
          const c = COLOR[a.status];
          const client = one(a.client), service = one(a.service);
          const start = new Date(a.scheduled_at).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: tz });
          return (
            <Link key={a.id} href={`/admin/appointments/${a.id}`}
              title={`${start} · ${service?.name} · ${client?.name} · ${STATUS_LABEL[a.status]}`}
              className={`absolute overflow-hidden rounded-md border-l-[3px] px-1.5 py-1 text-[11px] leading-tight transition-transform hover:z-10 hover:scale-[1.02] ${a.status === "cancelled" ? "left-1/2 right-1 opacity-60" : "inset-x-1"}`}
              style={{ top, height, borderColor: c, background: `color-mix(in srgb, ${c} 16%, rgb(10 8 20))`, color: c }}>
              <span className="block truncate font-medium text-foreground">{client?.name ?? "Client"}</span>
              <span className="block truncate">{start} · {service?.name}</span>
            </Link>
          );
        })}

        {nowMin !== null && nowMin >= h0 * 60 && nowMin <= h1 * 60 ? (
          <div className="pointer-events-none absolute inset-x-0 z-20" style={{ top: px(nowMin) }}>
            <div className="h-px bg-danger shadow-[0_0_6px_rgba(217,139,139,0.9)]" />
            <div className="absolute -left-1 -top-1 h-2 w-2 rounded-full bg-danger" />
          </div>
        ) : null}
      </div>
    );
  };

  const header = (k: string, compact = false) => {
    const isToday = k === today;
    return (
      <button key={k} type="button" onClick={() => setSelected(k)} aria-pressed={k === selected}
        className={`flex flex-col items-center rounded-lg py-1.5 text-xs transition-colors ${compact && k === selected ? "bg-signal/15" : ""}`}>
        <span className="uppercase tracking-wider text-faint">{dayLabel(k, { weekday: "short" })}</span>
        <span className={`mt-0.5 flex h-8 w-8 items-center justify-center rounded-full font-display text-lg ${isToday ? "bg-signal text-background" : "text-foreground"}`}>
          {keyToParts(k).d}
        </span>
      </button>
    );
  };

  const gutter = (
    <div className="relative" style={{ height: hours.length * HOUR_PX }}>
      {hours.map((h) => <span key={h} className="absolute right-2 -translate-y-1/2 text-[10px] text-faint" style={{ top: px(h * 60) || 6 }}>{hourLabel(h)}</span>)}
    </div>
  );

  return (
    <div className="arcane-card static overflow-hidden">
      <div className="flex flex-wrap items-center gap-2 border-b border-border/60 p-3 sm:p-4">
        <div className="flex items-center gap-1">
          <button type="button" className="btn-ghost btn-sm !px-2" aria-label="Previous week" onClick={() => setSelected(shiftKey(selected, -7))}><ChevronLeft size={16} aria-hidden /></button>
          <button type="button" className="btn-ghost btn-sm" onClick={() => setSelected(today)}>Today</button>
          <button type="button" className="btn-ghost btn-sm !px-2" aria-label="Next week" onClick={() => setSelected(shiftKey(selected, 7))}><ChevronRight size={16} aria-hidden /></button>
        </div>
        <h2 className="font-display text-xl text-foreground" aria-live="polite">{rangeLabel}</h2>
        <label className="ml-auto flex items-center gap-2 text-xs text-muted">
          <input type="date" className="field !w-auto !py-1 text-xs" aria-label="Go to date" value={selected} onChange={(e) => e.target.value && setSelected(e.target.value)} />
        </label>
        <label className="flex items-center gap-1.5 text-xs text-muted">
          <input type="checkbox" checked={showCancelled} onChange={(e) => setShowCancelled(e.target.checked)} /> Show cancelled
        </label>
      </div>

      <div className="flex flex-wrap gap-x-4 gap-y-1 border-b border-border/60 px-4 py-2 text-xs text-muted">
        {(["pending_payment", "confirmed", "completed", "no_show"] as Status[]).map((s) => (
          <span key={s} className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full" style={{ background: COLOR[s] }} /> {STATUS_LABEL[s]} <span className="text-faint">{counts[s] ?? 0}</span></span>
        ))}
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-3 rounded-sm bg-signal/20" /> Your hours</span>
        <span className="ml-auto text-faint">Times in {tz.replace(/_/g, " ")} · click an empty spot to book</span>
      </div>

      {cal.error && !cal.data ? <div className="p-6"><ErrorState message={cal.error} onRetry={cal.reload} /></div> : (
        <div className={`relative ${cal.loading ? "opacity-70" : ""}`}>
          {/* Week (tablet and up) */}
          <div className="hidden md:block">
            <div className="grid grid-cols-[3.5rem_repeat(7,1fr)] border-b border-border/60 px-1">
              <span />
              {days.map((k) => header(k))}
            </div>
            <div className="max-h-[70vh] overflow-y-auto">
              <div className="grid grid-cols-[3.5rem_repeat(7,1fr)]">
                {gutter}
                {days.map(column)}
              </div>
            </div>
          </div>
          {/* Day (phones) */}
          <div className="md:hidden">
            <div className="grid grid-cols-7 border-b border-border/60 px-1">{days.map((k) => header(k, true))}</div>
            <p className="px-4 pt-3 text-sm text-foreground">{dayLabel(selected, { weekday: "long", month: "long", day: "numeric" })}</p>
            <div className="grid grid-cols-[3.5rem_1fr] pb-3 pr-2 pt-2">
              {gutter}
              {column(selected)}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
