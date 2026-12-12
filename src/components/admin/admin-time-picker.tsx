"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { adminRequest } from "@/components/admin/api";

/** Minutes past midnight of an instant on the clock of `tz`. */
export function minuteIn(ms: number, tz: string): number {
  const p = new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", hour: "2-digit", minute: "2-digit" }).formatToParts(new Date(ms));
  return Number(p.find((x) => x.type === "hour")?.value) * 60 + Number(p.find((x) => x.type === "minute")?.value);
}

const toHHMM = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

/**
 * Date + start time for booking or moving a session as the admin: shows the openings your availability
 * allows that day, and a free-form time for anything else (which the server will ask you to confirm).
 */
export function AdminTimePicker({
  tz, duration, ignore, date, minute, onDate, onMinute,
}: {
  tz: string;
  duration: number;
  ignore?: string;
  date: string;
  minute: number | null;
  onDate: (d: string) => void;
  onMinute: (m: number | null) => void;
}) {
  const key = `${date}|${duration}|${ignore ?? ""}`;
  const [loaded, setLoaded] = useState<{ key: string; slots: number[]; error: string | null } | null>(null);

  useEffect(() => {
    if (!date) return;
    let cancelled = false;
    const qs = new URLSearchParams({ date, duration: String(duration), ...(ignore ? { ignore } : {}) });
    adminRequest<{ slots: { time: string }[] }>(`/api/admin/appointments/slots?${qs}`).then((r) => {
      if (cancelled) return;
      setLoaded({ key, slots: (r.data?.slots ?? []).map((s) => minuteIn(Date.parse(s.time), tz)), error: r.ok ? null : r.error });
    });
    return () => { cancelled = true; };
  }, [date, duration, ignore, key, tz]);

  const current = loaded?.key === key ? loaded : null;
  const offRule = minute !== null && current && !current.slots.includes(minute);

  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="atp-date">Date</label>
          <input id="atp-date" type="date" className="field" value={date} onChange={(e) => onDate(e.target.value)} required />
        </div>
        <div>
          <label className="label" htmlFor="atp-time">Start time</label>
          <input id="atp-time" type="time" step={300} className="field" value={minute === null ? "" : toHHMM(minute)}
            onChange={(e) => {
              const [h, m] = e.target.value.split(":").map(Number);
              onMinute(Number.isFinite(h) && Number.isFinite(m) ? h * 60 + m : null);
            }} />
        </div>
      </div>
      {date ? (
        <div>
          <p className="label">Openings that day <span className="normal-case tracking-normal text-faint">({tz.replace(/_/g, " ")})</span></p>
          {!current ? (
            <p className="flex items-center gap-2 text-sm text-muted"><Loader2 size={14} className="animate-spin" aria-hidden /> Checking…</p>
          ) : current.error ? (
            <p className="text-sm text-danger">{current.error}</p>
          ) : current.slots.length ? (
            <div className="flex flex-wrap gap-1.5" role="listbox" aria-label="Open start times">
              {current.slots.map((m) => (
                <button key={m} type="button" role="option" aria-selected={minute === m} onClick={() => onMinute(m)}
                  className={`rounded-full border px-3 py-1 text-sm transition-colors ${minute === m ? "border-signal bg-signal/20 text-bright" : "border-border text-muted hover:border-signal/50 hover:text-foreground"}`}>
                  {new Date(Date.UTC(2000, 0, 1, Math.floor(m / 60), m % 60)).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: "UTC" })}
                </button>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted">No openings within your hours. You can still enter a time above.</p>
          )}
          {offRule ? <p className="mt-2 text-xs text-[#e6c86e]">That time is outside your openings. You&apos;ll be asked to confirm.</p> : null}
        </div>
      ) : null}
    </div>
  );
}
