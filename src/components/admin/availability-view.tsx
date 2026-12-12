"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, CalendarOff, Copy, Loader2, Plus, Trash2, X } from "lucide-react";
import { adminRequest, useAdminData } from "@/components/admin/api";
import { ErrorState, LoadingState, PageHeader } from "@/components/admin/ui";
import { Switch } from "@/components/admin/editor-bits";
import { SessionsTabs } from "@/components/admin/sessions-tabs";
import { minuteLabel, zonedTimeToUtc, type BookingRules, type Range } from "@/lib/slots";

interface Override { id: string; date: string; start_minute: number | null; end_minute: number | null; note: string | null }
interface Block { id: string; starts_at: string; ends_at: string; note: string | null }
interface PreviewDay { date: string; windows: Range[]; override: boolean; open_60: number; booked: number }
interface Data {
  rules: BookingRules;
  weekly: { weekday: number; start_minute: number; end_minute: number }[];
  overrides: Override[];
  blocks: Block[];
  preview: PreviewDay[];
  timezone: string;
}
interface Conflict { id: string; scheduled_at: string; client: { name: string } | { name: string }[] | null; service: { name: string } | { name: string }[] | null }

const DAYS = [[1, "Monday"], [2, "Tuesday"], [3, "Wednesday"], [4, "Thursday"], [5, "Friday"], [6, "Saturday"], [0, "Sunday"]] as const;
const TIMES = Array.from({ length: 97 }, (_, i) => i * 15);
const one = <T,>(v: T | T[] | null) => (Array.isArray(v) ? v[0] : v);
const prettyDate = (d: string, opts: Intl.DateTimeFormatOptions = { weekday: "short", month: "short", day: "numeric" }) =>
  new Date(`${d}T12:00:00Z`).toLocaleDateString("en-US", { ...opts, timeZone: "UTC" });
const hoursText = (r: Range[]) => (r.length ? r.map(([a, b]) => `${minuteLabel(a)}–${minuteLabel(b)}`).join(", ") : "Closed");

function TimeSelect({ value, onChange, label, min = 0 }: { value: number; onChange: (v: number) => void; label: string; min?: number }) {
  return (
    <select aria-label={label} className="field !w-auto !py-1.5 text-sm" value={value} onChange={(e) => onChange(Number(e.target.value))}>
      {TIMES.filter((t) => t >= min).map((t) => <option key={t} value={t}>{t === 1440 ? "Midnight" : minuteLabel(t)}</option>)}
    </select>
  );
}

function RangesEditor({ ranges, onChange, idPrefix }: { ranges: Range[]; onChange: (r: Range[]) => void; idPrefix: string }) {
  return (
    <div className="space-y-2">
      {ranges.map(([a, b], i) => (
        <div key={`${idPrefix}-${i}`} className="flex flex-wrap items-center gap-2">
          <TimeSelect label="From" value={a} onChange={(v) => onChange(ranges.map((r, j) => (j === i ? [v, Math.max(b, v + 15)] : r)))} />
          <span className="text-faint">to</span>
          <TimeSelect label="Until" value={b} min={a + 15} onChange={(v) => onChange(ranges.map((r, j) => (j === i ? [a, v] : r)))} />
          <button type="button" className="btn-ghost btn-sm !px-2" onClick={() => onChange(ranges.filter((_, j) => j !== i))} aria-label="Remove these hours"><X size={13} aria-hidden /></button>
        </div>
      ))}
      <button type="button" className="text-xs text-signal hover:text-bright" onClick={() => {
        const last = ranges[ranges.length - 1];
        const start = last ? Math.min(last[1] + 60, 1380) : 540;
        onChange([...ranges, [start, Math.min(start + 180, 1440)]]);
      }}>
        <Plus size={11} className="inline" aria-hidden /> Add hours
      </button>
    </div>
  );
}

function Conflicts({ list, onClose }: { list: Conflict[]; onClose: () => void }) {
  if (!list.length) return null;
  return (
    <div role="alert" className="rounded-xl border border-[#e6c86e]/40 bg-[#e6c86e]/10 p-4 text-sm">
      <div className="flex items-start justify-between gap-3">
        <p className="flex items-center gap-2 font-medium text-[#e6c86e]"><AlertTriangle size={15} aria-hidden /> {list.length} booked {list.length === 1 ? "session falls" : "sessions fall"} in that time</p>
        <button type="button" onClick={onClose} aria-label="Dismiss" className="text-faint hover:text-foreground"><X size={14} aria-hidden /></button>
      </div>
      <p className="mt-1 text-muted">Those bookings stay as they are. Reschedule or cancel them if you won&apos;t be available.</p>
      <ul className="mt-2 space-y-1">
        {list.map((c) => (
          <li key={c.id}>
            <Link href={`/admin/appointments/${c.id}`} className="text-foreground underline-offset-4 hover:underline">
              {new Date(c.scheduled_at).toLocaleString("en-US", { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })} · {one(c.service)?.name} · {one(c.client)?.name}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Section({ title, hint, children, action }: { title: string; hint?: string; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <section className="arcane-card static p-4 sm:p-6">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="eyebrow">✦ {title}</h2>
          {hint ? <p className="mt-1 max-w-2xl text-sm text-muted">{hint}</p> : null}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

function Weekly({ data, onSaved }: { data: Data; onSaved: (m: string) => void }) {
  const router = useRouter();
  const initial = useMemo(() => {
    const m: Record<number, Range[]> = { 0: [], 1: [], 2: [], 3: [], 4: [], 5: [], 6: [] };
    for (const r of data.weekly) m[r.weekday].push([r.start_minute, r.end_minute]);
    return m;
  }, [data.weekly]);
  const [days, setDays] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const dirty = JSON.stringify(days) !== JSON.stringify(initial);

  async function save() {
    setBusy(true);
    setError(null);
    const r = await adminRequest("/api/admin/availability/weekly", { method: "PUT", body: JSON.stringify({ days }) });
    setBusy(false);
    if (r.status === 401) return router.replace("/admin");
    if (!r.ok) return setError(r.error ?? "Could not save");
    onSaved("Weekly hours saved");
  }

  return (
    <Section title="Weekly hours" hint={`Your regular schedule, in ${data.timezone.replace(/_/g, " ")}. Clients see these converted to their own timezone.`}
      action={<div className="flex items-center gap-2">
        {dirty ? <button type="button" className="btn-ghost btn-sm" onClick={() => setDays(initial)} disabled={busy}>Undo</button> : null}
        <button type="button" className="btn-gold btn-sm" onClick={save} disabled={!dirty || busy}>{busy ? <Loader2 size={14} className="animate-spin" aria-hidden /> : null} Save hours</button>
      </div>}>
      {error ? <p role="alert" className="mb-3 text-sm text-danger">{error}</p> : null}
      <div className="divide-y divide-border/60">
        {DAYS.map(([wd, name]) => {
          const ranges = days[wd];
          const on = ranges.length > 0;
          return (
            <div key={wd} className="grid gap-3 py-3.5 sm:grid-cols-[11rem_1fr_auto] sm:items-start">
              <Switch on={on} label={name} onChange={(v) => setDays({ ...days, [wd]: v ? [[540, 1020]] : [] })} />
              {on ? <RangesEditor idPrefix={`w${wd}`} ranges={ranges} onChange={(r) => setDays({ ...days, [wd]: r })} /> : <p className="pt-1 text-sm text-faint">Unavailable</p>}
              {on ? (
                <button type="button" className="btn-ghost btn-sm justify-self-start text-xs" title="Copy these hours to every working day"
                  onClick={() => setDays(Object.fromEntries(Object.entries(days).map(([k, v]) => [k, v.length ? ranges.map((x) => [...x] as Range) : v])) as Record<number, Range[]>)}>
                  <Copy size={12} aria-hidden /> Copy to all open days
                </button>
              ) : <span />}
            </div>
          );
        })}
      </div>
    </Section>
  );
}

function TimeOff({ data, onSaved }: { data: Data; onSaved: (m: string) => void }) {
  const router = useRouter();
  const today = data.preview[0]?.date ?? "";
  const [from, setFrom] = useState(today);
  const [to, setTo] = useState(today);
  const [mode, setMode] = useState<"closed" | "hours">("closed");
  const [ranges, setRanges] = useState<Range[]>([[600, 1020]]);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [conflicts, setConflicts] = useState<Conflict[]>([]);

  const byDate = useMemo(() => {
    const m = new Map<string, Override[]>();
    for (const o of data.overrides) m.set(o.date, [...(m.get(o.date) ?? []), o]);
    return [...m.entries()];
  }, [data.overrides]);

  async function add() {
    setBusy("add");
    setError(null);
    const r = await adminRequest<{ dates: number; conflicts: Conflict[] }>("/api/admin/availability/overrides", {
      method: "POST", body: JSON.stringify({ from, to: to || from, note, ...(mode === "closed" ? { closed: true } : { ranges }) }),
    });
    setBusy(null);
    if (r.status === 401) return router.replace("/admin");
    if (!r.ok) return setError(r.error ?? "Could not save");
    setConflicts(r.data?.conflicts ?? []);
    setNote("");
    onSaved(`${mode === "closed" ? "Time off" : "Special hours"} saved for ${r.data?.dates} ${r.data?.dates === 1 ? "day" : "days"}`);
  }
  async function remove(date: string) {
    setBusy(date);
    const r = await adminRequest(`/api/admin/availability/overrides?date=${date}`, { method: "DELETE" });
    setBusy(null);
    if (!r.ok) return setError(r.error ?? "Could not remove");
    onSaved(`${prettyDate(date)} is back to your weekly hours`);
  }

  return (
    <Section title="Time off & special hours" hint="Close dates for holidays or vacation, or set different hours on particular days. These replace your weekly hours on those dates.">
      <div className="grid gap-3 rounded-xl border border-border/70 p-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <div><label className="label" htmlFor="to-from">From</label><input id="to-from" type="date" className="field" min={today} value={from} onChange={(e) => { setFrom(e.target.value); if (!to || to < e.target.value) setTo(e.target.value); }} /></div>
        <div><label className="label" htmlFor="to-to">Through</label><input id="to-to" type="date" className="field" min={from} value={to} onChange={(e) => setTo(e.target.value)} /></div>
        <div>
          <span className="label">Those days I&apos;m</span>
          <div className="flex gap-2" role="radiogroup" aria-label="Closed or custom hours">
            {(["closed", "hours"] as const).map((m) => (
              <button key={m} type="button" role="radio" aria-checked={mode === m} onClick={() => setMode(m)}
                className={`flex-1 rounded-full border px-3 py-2 text-sm ${mode === m ? "border-signal bg-signal/15 text-bright" : "border-border text-muted"}`}>
                {m === "closed" ? "Off" : "Available"}
              </button>
            ))}
          </div>
        </div>
        <div><label className="label" htmlFor="to-note">Note (private)</label><input id="to-note" className="field" maxLength={200} placeholder="e.g. Vacation" value={note} onChange={(e) => setNote(e.target.value)} /></div>
        {mode === "hours" ? <div className="sm:col-span-2 lg:col-span-4"><RangesEditor idPrefix="ov" ranges={ranges} onChange={setRanges} /></div> : null}
        <div className="sm:col-span-2 lg:col-span-4">
          <button type="button" className="btn-gold btn-sm" disabled={!from || !!busy || (mode === "hours" && !ranges.length)} onClick={add}>
            {busy === "add" ? <Loader2 size={14} className="animate-spin" aria-hidden /> : <CalendarOff size={14} aria-hidden />} {mode === "closed" ? "Block these dates" : "Set these hours"}
          </button>
        </div>
      </div>
      {error ? <p role="alert" className="mt-3 text-sm text-danger">{error}</p> : null}
      <div className="mt-3"><Conflicts list={conflicts} onClose={() => setConflicts([])} /></div>
      {byDate.length ? (
        <ul className="mt-4 divide-y divide-border/60">
          {byDate.map(([date, list]) => {
            const closed = list.some((o) => o.start_minute === null);
            return (
              <li key={date} className="flex flex-wrap items-center gap-3 py-2.5 text-sm">
                <span className="w-32 shrink-0 text-foreground">{prettyDate(date)}</span>
                <span className={closed ? "badge badge-cancelled" : "badge badge-confirmed"}>{closed ? "Off" : "Special hours"}</span>
                <span className="min-w-0 flex-1 text-muted">
                  {closed ? "" : hoursText(list.map((o) => [o.start_minute!, o.end_minute!] as Range))}
                  {list[0].note ? <span className="text-faint"> · {list[0].note}</span> : null}
                </span>
                <button type="button" className="btn-ghost btn-sm !px-2 text-danger" disabled={busy === date} onClick={() => remove(date)} aria-label={`Remove the override on ${date}`}>
                  {busy === date ? <Loader2 size={13} className="animate-spin" aria-hidden /> : <Trash2 size={13} aria-hidden />}
                </button>
              </li>
            );
          })}
        </ul>
      ) : <p className="mt-4 text-sm text-faint">No upcoming time off or special hours.</p>}
    </Section>
  );
}

function Blocks({ data, onSaved }: { data: Data; onSaved: (m: string) => void }) {
  const router = useRouter();
  const today = data.preview[0]?.date ?? "";
  const [date, setDate] = useState(today);
  const [start, setStart] = useState(720);
  const [end, setEnd] = useState(780);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [conflicts, setConflicts] = useState<Conflict[]>([]);

  const at = (d: string, min: number) => {
    const [y, m, dd] = d.split("-").map(Number);
    return new Date(zonedTimeToUtc(y, m, dd, Math.floor(min / 60), data.timezone, min % 60)).toISOString();
  };
  async function add() {
    setBusy("add");
    setError(null);
    const r = await adminRequest<{ conflicts: Conflict[] }>("/api/admin/availability/blocks", {
      method: "POST", body: JSON.stringify({ starts_at: at(date, start), ends_at: at(date, end), note }),
    });
    setBusy(null);
    if (r.status === 401) return router.replace("/admin");
    if (!r.ok) return setError(r.error ?? "Could not save");
    setConflicts(r.data?.conflicts ?? []);
    setNote("");
    onSaved("Time blocked");
  }
  async function remove(id: string) {
    setBusy(id);
    const r = await adminRequest(`/api/admin/availability/blocks/${id}`, { method: "DELETE" });
    setBusy(null);
    if (!r.ok) return setError(r.error ?? "Could not remove");
    onSaved("Block removed");
  }
  const fmt = (iso: string, withDate = true) => new Date(iso).toLocaleString("en-US", { timeZone: data.timezone, ...(withDate ? { weekday: "short", month: "short", day: "numeric" } : {}), hour: "numeric", minute: "2-digit" });

  return (
    <Section title="Blocked time" hint="Take a few hours out of a working day without changing the whole day: an errand, a personal appointment.">
      <div className="flex flex-wrap items-end gap-2 rounded-xl border border-border/70 p-3.5">
        <div><label className="label" htmlFor="bl-date">Date</label><input id="bl-date" type="date" className="field" min={today} value={date} onChange={(e) => setDate(e.target.value)} /></div>
        <div><span className="label">From</span><TimeSelect label="Block from" value={start} onChange={(v) => { setStart(v); if (end <= v) setEnd(Math.min(v + 60, 1440)); }} /></div>
        <div><span className="label">Until</span><TimeSelect label="Block until" value={end} min={start + 15} onChange={setEnd} /></div>
        <div className="min-w-[10rem] flex-1"><label className="label" htmlFor="bl-note">Note (private)</label><input id="bl-note" className="field" maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} /></div>
        <button type="button" className="btn-gold btn-sm mb-0.5" disabled={!date || !!busy} onClick={add}>
          {busy === "add" ? <Loader2 size={14} className="animate-spin" aria-hidden /> : <Plus size={14} aria-hidden />} Block
        </button>
      </div>
      {error ? <p role="alert" className="mt-3 text-sm text-danger">{error}</p> : null}
      <div className="mt-3"><Conflicts list={conflicts} onClose={() => setConflicts([])} /></div>
      {data.blocks.length ? (
        <ul className="mt-4 divide-y divide-border/60">
          {data.blocks.map((b) => (
            <li key={b.id} className="flex flex-wrap items-center gap-3 py-2.5 text-sm">
              <span className="text-foreground">{fmt(b.starts_at)} – {fmt(b.ends_at, new Date(b.ends_at).toDateString() !== new Date(b.starts_at).toDateString())}</span>
              {b.note ? <span className="text-faint">· {b.note}</span> : null}
              <button type="button" className="btn-ghost btn-sm ml-auto !px-2 text-danger" disabled={busy === b.id} onClick={() => remove(b.id)} aria-label="Remove block">
                {busy === b.id ? <Loader2 size={13} className="animate-spin" aria-hidden /> : <Trash2 size={13} aria-hidden />}
              </button>
            </li>
          ))}
        </ul>
      ) : <p className="mt-4 text-sm text-faint">No blocked time coming up.</p>}
    </Section>
  );
}

function Rules({ data, onSaved }: { data: Data; onSaved: (m: string) => void }) {
  const router = useRouter();
  const [r, setR] = useState(data.rules);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const dirty = JSON.stringify(r) !== JSON.stringify(data.rules);
  const num = (k: keyof BookingRules) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setR({ ...r, [k]: e.target.value === "" ? null : Number(e.target.value) });

  async function save() {
    setBusy(true);
    setError(null);
    const res = await adminRequest("/api/admin/availability/settings", { method: "PATCH", body: JSON.stringify(r) });
    setBusy(false);
    if (res.status === 401) return router.replace("/admin");
    if (!res.ok) return setError(res.error ?? "Could not save");
    onSaved("Booking rules saved");
  }

  const field = (id: string, label: string, el: React.ReactNode, hint?: string) => (
    <div><label className="label" htmlFor={id}>{label}</label>{el}{hint ? <p className="mt-1 text-xs text-faint">{hint}</p> : null}</div>
  );

  return (
    <Section title="Booking rules" hint="How clients can book and change sessions online. You can always book or move sessions yourself from the calendar, whatever these say."
      action={<button type="button" className="btn-gold btn-sm" onClick={save} disabled={!dirty || busy}>{busy ? <Loader2 size={14} className="animate-spin" aria-hidden /> : null} Save rules</button>}>
      {error ? <p role="alert" className="mb-3 text-sm text-danger">{error}</p> : null}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {field("br-int", "Start times every", <select id="br-int" className="field" value={r.slot_interval_minutes} onChange={num("slot_interval_minutes")}>
          {[15, 20, 30, 45, 60, 90, 120].map((n) => <option key={n} value={n}>{n < 60 ? `${n} minutes` : n === 60 ? "hour" : `${n / 60} hours`}</option>)}
        </select>, "e.g. every 30 minutes offers 9:00, 9:30, 10:00…")}
        {field("br-buf", "Break between sessions", <select id="br-buf" className="field" value={r.buffer_minutes} onChange={num("buffer_minutes")}>
          {[0, 5, 10, 15, 20, 30, 45, 60, 90, 120].map((n) => <option key={n} value={n}>{n ? `${n} minutes` : "None"}</option>)}
        </select>, "Kept free before and after every session.")}
        {field("br-notice", "Minimum notice", <select id="br-notice" className="field" value={r.min_notice_minutes} onChange={num("min_notice_minutes")}>
          {[[0, "None"], [60, "1 hour"], [120, "2 hours"], [240, "4 hours"], [720, "12 hours"], [1440, "1 day"], [2880, "2 days"], [4320, "3 days"], [10080, "1 week"]].map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>, "How soon a client can book.")}
        {field("br-ahead", "Book up to", <select id="br-ahead" className="field" value={r.max_days_ahead} onChange={num("max_days_ahead")}>
          {[[7, "1 week"], [14, "2 weeks"], [30, "30 days"], [60, "60 days"], [90, "90 days"], [120, "4 months"], [180, "6 months"], [365, "1 year"]].map(([v, l]) => <option key={v} value={v}>{l} ahead</option>)}
        </select>)}
        {field("br-max", "Daily limit", <input id="br-max" type="number" min={1} max={50} className="field" placeholder="No limit" value={r.max_per_day ?? ""} onChange={num("max_per_day")} />, "Most sessions in one day. Empty for no limit.")}
        {field("br-hold", "Hold unpaid bookings for", <select id="br-hold" className="field" value={r.hold_hours} onChange={num("hold_hours")}>
          {[2, 6, 12, 24, 48, 72, 168].map((n) => <option key={n} value={n}>{n < 24 ? `${n} hours` : n === 168 ? "1 week" : `${n / 24} ${n === 24 ? "day" : "days"}`}</option>)}
        </select>, "Then the time is released if Cash App payment hasn't been confirmed.")}
      </div>
      <div className="mt-6 grid gap-4 border-t border-border/60 pt-5 sm:grid-cols-2 lg:grid-cols-3">
        <div className="space-y-3">
          <Switch on={r.allow_client_reschedule} label="Clients can reschedule online" onChange={(v) => setR({ ...r, allow_client_reschedule: v })} />
          <Switch on={r.allow_client_cancel} label="Clients can cancel online" onChange={(v) => setR({ ...r, allow_client_cancel: v })} />
        </div>
        {field("br-change", "Up to", <select id="br-change" className="field" value={r.change_notice_hours} onChange={num("change_notice_hours")}>
          {[0, 2, 6, 12, 24, 48, 72, 168].map((n) => <option key={n} value={n}>{n === 0 ? "Any time before" : `${n < 24 ? `${n} hours` : n === 168 ? "1 week" : n === 24 ? "1 day" : `${n / 24} days`} before`}</option>)}
        </select>, "Later changes have to go through you.")}
        {field("br-res", "Reschedules allowed per booking", <input id="br-res" type="number" min={0} max={10} className="field" value={r.max_reschedules} onChange={num("max_reschedules")} />)}
      </div>
      <div className="mt-6 border-t border-border/60 pt-5">
        <Switch on={r.booking_paused} label="Pause all online booking" onChange={(v) => setR({ ...r, booking_paused: v })} />
        {r.booking_paused ? (
          <div className="mt-3 max-w-xl">
            <label className="label" htmlFor="br-msg">Message shown to clients</label>
            <input id="br-msg" className="field" maxLength={300} placeholder="Back taking bookings on the 1st ✦" value={r.paused_message ?? ""} onChange={(e) => setR({ ...r, paused_message: e.target.value })} />
          </div>
        ) : null}
      </div>
    </Section>
  );
}

export function AvailabilityView() {
  const { data, error, loading, reload } = useAdminData<Data>("/api/admin/availability");
  const [notice, setNotice] = useState<string | null>(null);
  const saved = (m: string) => { setNotice(m); reload(); };

  return (
    <>
      <PageHeader eyebrow="Sessions" title="Availability" />
      <SessionsTabs active="availability" />
      {loading && !data ? <LoadingState /> : error && !data ? <ErrorState message={error} onRetry={reload} /> : data ? (
        <div className="space-y-6">
          {data.rules.booking_paused ? (
            <p role="status" className="rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger">Online booking is paused. Clients can&apos;t book until you turn it back on in Booking rules.</p>
          ) : null}
          {notice ? <p role="status" className="rounded-xl border border-ok/40 bg-ok/10 px-4 py-3 text-sm text-ok">{notice}</p> : null}

          <Section title="Next two weeks" hint="What clients can book, after your hours, time off, blocks and existing sessions. Counts are 60-minute openings.">
            <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
              {data.preview.map((d) => (
                <div key={d.date} className={`w-28 shrink-0 rounded-xl border p-2.5 text-center ${d.windows.length ? "border-signal/30 bg-signal/[0.05]" : "border-border/60 opacity-60"}`}>
                  <p className="text-[11px] uppercase tracking-wider text-faint">{prettyDate(d.date, { weekday: "short" })}</p>
                  <p className="font-display text-xl text-foreground">{prettyDate(d.date, { month: "short", day: "numeric" })}</p>
                  <p className="mt-1 text-[11px] leading-tight text-muted">{d.windows.length ? hoursText(d.windows).replace(/:00/g, "") : "Off"}</p>
                  <p className="mt-1.5 text-xs">
                    <span className={d.open_60 ? "text-ok" : "text-faint"}>{d.open_60} open</span>
                    {d.booked ? <span className="text-signal"> · {d.booked} booked</span> : null}
                  </p>
                  {d.override ? <p className="mt-1 text-[10px] uppercase tracking-wider text-signal">Special</p> : null}
                </div>
              ))}
            </div>
          </Section>

          <Weekly key={JSON.stringify(data.weekly)} data={data} onSaved={saved} />
          <TimeOff data={data} onSaved={saved} />
          <Blocks data={data} onSaved={saved} />
          <Rules key={JSON.stringify(data.rules)} data={data} onSaved={saved} />
        </div>
      ) : null}
    </>
  );
}
