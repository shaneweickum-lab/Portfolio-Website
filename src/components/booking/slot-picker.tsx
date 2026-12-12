"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ChevronLeft, ChevronRight, Globe2, Loader2, Moon, Sun, Sunrise } from "lucide-react";

export interface Slot { time: string; display: string }
export interface BookingPolicy {
  paused: boolean; paused_message: string | null; max_days_ahead: number; min_notice_minutes: number;
  hold_hours: number; change_notice_hours: number; allow_client_cancel: boolean; allow_client_reschedule: boolean;
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const pad = (n: number) => String(n).padStart(2, "0");
const key = (y: number, m: number, d: number) => `${y}-${pad(m)}-${pad(d)}`;

/** Today's y/m/d in a timezone. */
function todayIn(tz: string) {
  const p = new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  const [y, m, d] = p.split("-").map(Number);
  return { y, m, d };
}

function hourIn(iso: string, tz: string) {
  return Number(new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", hour: "2-digit" }).format(new Date(iso)));
}

export function useTimezones(current: string) {
  return useMemo(() => {
    let list: string[] = [];
    try {
      list = (Intl as unknown as { supportedValuesOf?: (k: string) => string[] }).supportedValuesOf?.("timeZone") ?? [];
    } catch {
      list = [];
    }
    return list.includes(current) ? list : [current, ...list];
  }, [current]);
}

/**
 * Month calendar of open days, then the open times on the chosen day, in the client's timezone.
 * Calls /api/appointments/availability. `appointmentId` (a signed-in client's own booking) leaves that
 * booking out so its current time can be offered back when rescheduling.
 * Give it a `key` of service + timezone so a change starts over.
 */
export function SlotPicker({
  serviceId, timezone, onTimezoneChange, value, onChange, appointmentId, onPolicy,
}: {
  serviceId: string;
  timezone: string;
  onTimezoneChange?: (tz: string) => void;
  value: Slot | null;
  onChange: (slot: Slot | null, date: string | null) => void;
  appointmentId?: string;
  onPolicy?: (p: BookingPolicy) => void;
}) {
  const reduce = useReducedMotion();
  const today = useMemo(() => todayIn(timezone), [timezone]);
  const [view, setView] = useState({ y: today.y, m: today.m });
  const [days, setDays] = useState<Record<string, number> | null>(null);
  const [policy, setPolicy] = useState<BookingPolicy | null>(null);
  const [monthError, setMonthError] = useState<string | null>(null);
  const [date, setDate] = useState<string | null>(null);
  const [slots, setSlots] = useState<Slot[] | null>(null);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [searching, setSearching] = useState(false);
  const [showTz, setShowTz] = useState(false);
  const timezones = useTimezones(timezone);
  const req = useRef(0);
  const autoPicked = useRef(false);
  const onPolicyRef = useRef(onPolicy);
  useEffect(() => { onPolicyRef.current = onPolicy; });

  const post = useCallback((body: object) => fetch("/api/appointments/availability", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ service_id: serviceId, timezone, ...(appointmentId ? { appointment_id: appointmentId } : {}), ...body }),
  }).then(async (r) => ({ ok: r.ok, data: await r.json().catch(() => ({})) })), [serviceId, timezone, appointmentId]);

  const loadMonth = useCallback(async (y: number, m: number) => {
    const id = ++req.current;
    const r = await post({ month: `${y}-${pad(m)}` });
    if (id !== req.current) return null;
    if (!r.ok) { setMonthError(r.data.error ?? "Couldn't load availability"); return null; }
    setMonthError(null);
    setDays(r.data.days ?? {});
    setPolicy(r.data.policy);
    onPolicyRef.current?.(r.data.policy);
    return r.data.days as Record<string, number>;
  }, [post]);

  const loadDay = useCallback(async (d: string) => {
    setDate(d);
    setSlots(null);
    setSlotsLoading(true);
    const r = await post({ date: d });
    setSlotsLoading(false);
    setSlots(r.ok ? r.data.slots ?? [] : []);
  }, [post]);

  // Load the visible month; the first time, jump to the first open day.
  useEffect(() => {
    let live = true;
    // State is only set after the request resolves.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadMonth(view.y, view.m).then((d) => {
      if (!live || !d || autoPicked.current) return;
      const first = Object.keys(d).sort()[0];
      if (first) { autoPicked.current = true; loadDay(first); }
    });
    return () => { live = false; };
  }, [view, loadMonth, loadDay]);

  const horizon = useMemo(() => {
    const t = new Date(Date.UTC(today.y, today.m - 1, today.d + (policy?.max_days_ahead ?? 120)));
    return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1 };
  }, [today, policy]);
  const canPrev = view.y > today.y || (view.y === today.y && view.m > today.m);
  const canNext = view.y < horizon.y || (view.y === horizon.y && view.m < horizon.m);
  const shift = (n: number) => {
    const d = new Date(Date.UTC(view.y, view.m - 1 + n, 1));
    setDays(null);
    setView({ y: d.getUTCFullYear(), m: d.getUTCMonth() + 1 });
  };

  async function findNext() {
    setSearching(true);
    let y = view.y, m = view.m;
    for (let i = 0; i < 12; i++) {
      m += 1; if (m > 12) { m = 1; y += 1; }
      if (y > horizon.y || (y === horizon.y && m > horizon.m)) break;
      const r = await post({ month: `${y}-${pad(m)}` });
      const first = r.ok ? Object.keys(r.data.days ?? {}).sort()[0] : null;
      if (first) {
        autoPicked.current = true;
        setDays(null);
        setView({ y, m });
        loadDay(first);
        setSearching(false);
        return;
      }
    }
    setSearching(false);
    setMonthError("No openings in the booking window right now. Please check back soon.");
  }

  if (policy?.paused) {
    return (
      <div className="arcane-card static p-6 text-center">
        <p className="font-display text-2xl text-foreground">Booking is paused</p>
        <p className="mt-2 text-sm text-muted">{policy.paused_message || "New sessions aren't open right now. Please check back soon."}</p>
      </div>
    );
  }

  const first = new Date(Date.UTC(view.y, view.m - 1, 1)).getUTCDay();
  const count = new Date(Date.UTC(view.y, view.m, 0)).getUTCDate();
  const monthLabel = new Date(Date.UTC(view.y, view.m - 1, 15)).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
  const todayKey = key(today.y, today.m, today.d);
  const none = days && Object.keys(days).length === 0;

  const groups: [string, React.ReactNode, Slot[]][] = slots ? [
    ["Morning", <Sunrise key="m" size={14} aria-hidden />, slots.filter((s) => hourIn(s.time, timezone) < 12)],
    ["Afternoon", <Sun key="a" size={14} aria-hidden />, slots.filter((s) => { const h = hourIn(s.time, timezone); return h >= 12 && h < 17; })],
    ["Evening", <Moon key="e" size={14} aria-hidden />, slots.filter((s) => hourIn(s.time, timezone) >= 17)],
  ] : [];

  return (
    <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div>
        <div className="mb-3 flex items-center justify-between">
          <button type="button" className="btn-ghost btn-sm !px-2.5" onClick={() => shift(-1)} disabled={!canPrev} aria-label="Previous month"><ChevronLeft size={16} aria-hidden /></button>
          <p className="font-display text-xl text-foreground" aria-live="polite">{monthLabel}</p>
          <button type="button" className="btn-ghost btn-sm !px-2.5" onClick={() => shift(1)} disabled={!canNext} aria-label="Next month"><ChevronRight size={16} aria-hidden /></button>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center" role="grid" aria-label={`Available days in ${monthLabel}`}>
          {WEEKDAYS.map((w) => <div key={w} className="pb-1 text-[11px] uppercase tracking-wider text-faint" role="columnheader">{w}</div>)}
          {Array.from({ length: first }, (_, i) => <div key={`b${i}`} />)}
          {Array.from({ length: count }, (_, i) => {
            const k = key(view.y, view.m, i + 1);
            const open = days?.[k] ?? 0;
            const selected = date === k;
            return (
              <button
                key={k} type="button" role="gridcell" disabled={!open}
                onClick={() => { onChange(null, k); loadDay(k); }}
                aria-selected={selected}
                aria-label={`${new Date(`${k}T12:00:00Z`).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" })}${open ? `, ${open} times open` : ", no openings"}`}
                className={`relative flex aspect-square flex-col items-center justify-center rounded-xl border text-sm transition-all ${
                  selected ? "border-signal bg-signal text-[var(--onaccent)] shadow-[0_0_18px_rgb(var(--signal-rgb)/0.6)]"
                    : open ? "border-signal/30 bg-signal/[0.07] text-foreground hover:border-signal hover:bg-signal/15"
                      : "border-transparent text-faint/60"
                } ${k === todayKey && !selected ? "ring-1 ring-bright/40" : ""}`}
              >
                <span className="font-medium">{i + 1}</span>
                {open && !selected ? <span className="absolute bottom-1.5 h-1 w-1 rounded-full bg-signal" aria-hidden /> : null}
              </button>
            );
          })}
        </div>
        {!days && !monthError ? <p className="mt-3 flex items-center gap-2 text-xs text-muted"><Loader2 size={12} className="animate-spin" aria-hidden /> Checking the calendar…</p> : null}
        {monthError ? <p className="mt-3 text-sm text-danger" role="alert">{monthError}</p> : null}
        {none ? (
          <div className="mt-3 flex flex-wrap items-center gap-2 text-sm text-muted">
            No openings in {monthLabel.split(" ")[0]}.
            {canNext ? (
              <button type="button" className="btn-ghost btn-sm" onClick={findNext} disabled={searching}>
                {searching ? <Loader2 size={13} className="animate-spin" aria-hidden /> : null} Find the next opening
              </button>
            ) : null}
          </div>
        ) : null}

        <div className="mt-4 text-xs text-muted">
          <button type="button" className="inline-flex items-center gap-1.5 hover:text-foreground" onClick={() => setShowTz((v) => !v)} aria-expanded={showTz}>
            <Globe2 size={13} aria-hidden /> Times in <span className="text-foreground">{timezone.replace(/_/g, " ")}</span>
            {onTimezoneChange ? <span className="text-signal underline-offset-2 hover:underline">change</span> : null}
          </button>
          {showTz && onTimezoneChange ? (
            <select aria-label="Timezone" className="field mt-2 !py-1.5 text-sm" value={timezone} onChange={(e) => { onTimezoneChange(e.target.value); onChange(null, null); setShowTz(false); }}>
              {timezones.map((tz) => <option key={tz} value={tz}>{tz.replace(/_/g, " ")}</option>)}
            </select>
          ) : null}
        </div>
      </div>

      <div className="min-h-[12rem]">
        {date ? (
          <>
            <p className="mb-3 font-display text-xl text-foreground">
              {new Date(`${date}T12:00:00Z`).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" })}
            </p>
            {slotsLoading ? (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-2 lg:grid-cols-3" aria-busy>
                {Array.from({ length: 6 }, (_, i) => <div key={i} className="h-11 animate-pulse rounded-xl border border-border bg-surface/60" />)}
              </div>
            ) : slots && slots.length === 0 ? (
              <p className="text-sm text-muted">That day just filled up. Please choose another.</p>
            ) : (
              <div className="space-y-4">
                {groups.filter(([, , list]) => list.length).map(([label, icon, list]) => (
                  <div key={label}>
                    <p className="mb-2 flex items-center gap-1.5 text-xs uppercase tracking-wider text-ember">{icon} {label}</p>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-2 lg:grid-cols-3">
                      {list.map((slot, i) => {
                        const selected = value?.time === slot.time;
                        return (
                          <motion.button
                            key={slot.time} type="button" aria-pressed={selected}
                            onClick={() => onChange(slot, date)}
                            initial={reduce ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: Math.min(i, 8) * 0.03, duration: 0.3 }}
                            className={`rounded-xl border px-3 py-2.5 text-sm font-medium tabular-nums transition-all ${
                              selected ? "border-signal bg-signal/15 text-bright shadow-[0_0_20px_-4px_rgb(var(--signal-rgb)/0.75)]"
                                : "border-border bg-surface/60 text-foreground hover:border-signal/50 hover:bg-signal/5"
                            }`}
                          >
                            {slot.display}
                          </motion.button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        ) : (
          <div className="flex h-full items-center justify-center rounded-2xl border border-dashed border-border p-6 text-center text-sm text-muted">
            {days && !none ? "Choose a highlighted day to see open times." : " "}
          </div>
        )}
      </div>
    </div>
  );
}
