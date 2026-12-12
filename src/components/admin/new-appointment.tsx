"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Loader2, UserPlus, Users, X } from "lucide-react";
import { adminRequest, useAdminData } from "@/components/admin/api";
import { AdminTimePicker } from "@/components/admin/admin-time-picker";
import { money } from "@/components/admin/ui";
import { zonedTimeToUtc } from "@/lib/slots";

interface Service { id: string; name: string; duration_minutes: number; price_usd: number | string; active: boolean; coming_soon?: boolean }
interface Client { id: string; name: string; email: string }

/** Slide-over form for booking a session on a client's behalf. */
export function NewAppointment({
  tz: tzProp, initial, onClose, onBooked,
}: {
  /** Business timezone; looked up when not known yet. */
  tz?: string;
  initial?: { date: string; minute: number | null };
  onClose: () => void;
  onBooked: (id: string) => void;
}) {
  const router = useRouter();
  const services = useAdminData<Service[]>("/api/admin/services");
  const clients = useAdminData<Client[]>("/api/admin/clients");
  const avail = useAdminData<{ timezone: string }>("/api/admin/availability");
  const tz = tzProp ?? avail.data?.timezone ?? null;

  const [mode, setMode] = useState<"existing" | "new">("existing");
  const [query, setQuery] = useState("");
  const [client, setClient] = useState<Client | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [serviceId, setServiceId] = useState("");
  const [duration, setDuration] = useState<number | "">("");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(initial?.date ?? "");
  const [minute, setMinute] = useState<number | null>(initial?.minute ?? null);
  const [status, setStatus] = useState<"pending_payment" | "confirmed">("pending_payment");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [needsForce, setNeedsForce] = useState<string | null>(null);
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    panel.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const bookable = useMemo(() => (services.data ?? []).filter((s) => s.active), [services.data]);
  const service = bookable.find((s) => s.id === serviceId) ?? null;
  const effDuration = duration === "" ? service?.duration_minutes ?? 60 : duration;
  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = clients.data ?? [];
    return (q ? list.filter((c) => c.name.toLowerCase().includes(q) || c.email.toLowerCase().includes(q)) : list).slice(0, 6);
  }, [clients.data, query]);

  const ready = !!tz && !!service && !!date && minute !== null && (mode === "existing" ? !!client : !!name.trim() && /\S+@\S+\.\S+/.test(email));

  async function submit(force = false) {
    if (!ready || !service || minute === null || !tz) return;
    setBusy(true);
    setError(null);
    const [y, m, d] = date.split("-").map(Number);
    const scheduled_at = new Date(zonedTimeToUtc(y, m, d, Math.floor(minute / 60), tz, minute % 60)).toISOString();
    const r = await adminRequest<{ id: string; code?: string }>("/api/admin/appointments", {
      method: "POST",
      body: JSON.stringify({
        service_id: service.id, scheduled_at, status, force, timezone: tz,
        ...(mode === "existing" ? { client_id: client!.id } : { client_name: name.trim(), client_email: email.trim() }),
        ...(duration !== "" ? { duration_minutes: duration } : {}),
        ...(amount !== "" ? { amount_usd: Number(amount) } : {}),
        ...(notes.trim() ? { admin_notes: notes.trim() } : {}),
      }),
    });
    setBusy(false);
    if (r.status === 401) return router.replace("/admin");
    if (r.ok && r.data) return onBooked(r.data.id);
    if (r.code === "outside_rules") return setNeedsForce(r.error);
    setError(r.error ?? "Could not book the session");
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm" onClick={onClose}>
      <div ref={panel} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="na-title"
        className="h-full w-full max-w-lg overflow-y-auto border-l border-signal/20 bg-background p-5 pb-24 shadow-2xl outline-none sm:p-7"
        onClick={(e) => e.stopPropagation()}>
        <div className="mb-6 flex items-start justify-between gap-3">
          <div>
            <p className="eyebrow">Sessions</p>
            <h2 id="na-title" className="mt-1 text-3xl text-foreground">New appointment</h2>
          </div>
          <button type="button" className="btn-ghost btn-sm !px-2" onClick={onClose} aria-label="Close"><X size={16} aria-hidden /></button>
        </div>

        <form className="space-y-6" onSubmit={(e) => { e.preventDefault(); void submit(false); }}>
          <fieldset>
            <legend className="label">Client</legend>
            <div className="mb-3 flex gap-2">
              {([["existing", "Existing", Users], ["new", "New client", UserPlus]] as const).map(([k, l, Icon]) => (
                <button key={k} type="button" aria-pressed={mode === k} onClick={() => setMode(k)}
                  className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border px-3 py-2 text-sm ${mode === k ? "border-signal bg-signal/15 text-bright" : "border-border text-muted"}`}>
                  <Icon size={14} aria-hidden /> {l}
                </button>
              ))}
            </div>
            {mode === "existing" ? (
              client ? (
                <div className="flex items-center justify-between gap-3 rounded-xl border border-signal/40 bg-signal/[0.06] px-3.5 py-2.5">
                  <div className="min-w-0"><p className="truncate text-foreground">{client.name}</p><p className="truncate text-xs text-muted">{client.email}</p></div>
                  <button type="button" className="text-xs text-signal hover:text-bright" onClick={() => setClient(null)}>Change</button>
                </div>
              ) : (
                <>
                  <input type="search" className="field" placeholder="Search name or email" aria-label="Search clients" value={query} onChange={(e) => setQuery(e.target.value)} />
                  <ul className="mt-2 divide-y divide-border/60 rounded-xl border border-border/70">
                    {clients.loading && !clients.data ? <li className="px-3.5 py-2.5 text-sm text-muted">Loading clients…</li> : matches.length ? matches.map((c) => (
                      <li key={c.id}>
                        <button type="button" className="block w-full px-3.5 py-2 text-left hover:bg-signal/5" onClick={() => setClient(c)}>
                          <span className="block truncate text-sm text-foreground">{c.name}</span>
                          <span className="block truncate text-xs text-muted">{c.email}</span>
                        </button>
                      </li>
                    )) : <li className="px-3.5 py-2.5 text-sm text-muted">No match. Switch to New client.</li>}
                  </ul>
                </>
              )
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                <div><label className="label" htmlFor="na-name">Name</label><input id="na-name" className="field" maxLength={120} value={name} onChange={(e) => setName(e.target.value)} /></div>
                <div><label className="label" htmlFor="na-email">Email</label><input id="na-email" type="email" className="field" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
              </div>
            )}
          </fieldset>

          <div>
            <label className="label" htmlFor="na-service">Service</label>
            <select id="na-service" className="field" value={serviceId} onChange={(e) => { setServiceId(e.target.value); setDuration(""); setAmount(""); }}>
              <option value="">Choose a service…</option>
              {bookable.map((s) => <option key={s.id} value={s.id}>{s.name} · {s.duration_minutes} min · {money(s.price_usd)}{s.coming_soon ? " (coming soon)" : ""}</option>)}
            </select>
          </div>

          {service ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <div><label className="label" htmlFor="na-dur">Length (minutes)</label>
                <input id="na-dur" type="number" min={5} max={600} step={5} className="field" placeholder={String(service.duration_minutes)} value={duration} onChange={(e) => setDuration(e.target.value === "" ? "" : Number(e.target.value))} /></div>
              <div><label className="label" htmlFor="na-amt">Price (USD)</label>
                <input id="na-amt" type="number" min={0} step="0.01" className="field" placeholder={String(Number(service.price_usd))} value={amount} onChange={(e) => setAmount(e.target.value)} /></div>
            </div>
          ) : null}

          {tz ? <AdminTimePicker tz={tz} duration={effDuration} date={date} minute={minute} onDate={(d) => { setDate(d); setNeedsForce(null); }} onMinute={(m) => { setMinute(m); setNeedsForce(null); }} /> : <p className="text-sm text-muted">Loading your hours…</p>}

          <div>
            <span className="label">Payment</span>
            <div className="flex gap-2" role="radiogroup" aria-label="Payment status">
              {([["pending_payment", "Awaiting payment"], ["confirmed", "Paid"]] as const).map(([k, l]) => (
                <button key={k} type="button" role="radio" aria-checked={status === k} onClick={() => setStatus(k)}
                  className={`flex-1 rounded-full border px-3 py-2 text-sm ${status === k ? "border-signal bg-signal/15 text-bright" : "border-border text-muted"}`}>{l}</button>
              ))}
            </div>
            {status === "confirmed" ? <p className="mt-1.5 text-xs text-faint">Records the payment as received now and adds it to your books.</p> : null}
          </div>

          <div>
            <label className="label" htmlFor="na-notes">Private notes</label>
            <textarea id="na-notes" rows={3} maxLength={5000} className="field resize-y" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Only you see these" />
          </div>

          {error ? <p role="alert" className="rounded-lg border border-danger/40 bg-danger/10 px-3 py-2 text-sm text-danger">{error}</p> : null}
          {needsForce ? (
            <div role="alert" className="rounded-xl border border-[#e6c86e]/40 bg-[#e6c86e]/10 p-3.5 text-sm">
              <p className="flex items-center gap-2 text-[#e6c86e]"><AlertTriangle size={15} aria-hidden /> {needsForce}</p>
              <p className="mt-1 text-muted">It doesn&apos;t clash with another session, so you can book it anyway.</p>
              <button type="button" className="btn-gold btn-sm mt-3" disabled={busy} onClick={() => submit(true)}>
                {busy ? <Loader2 size={14} className="animate-spin" aria-hidden /> : null} Book anyway
              </button>
            </div>
          ) : null}

          <div className="sticky bottom-0 -mx-5 flex gap-3 border-t border-border/60 bg-background/95 px-5 py-4 backdrop-blur sm:-mx-7 sm:px-7">
            <button type="button" className="btn-ghost flex-1" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn-gold flex-1" disabled={!ready || busy}>{busy ? <Loader2 size={16} className="animate-spin" aria-hidden /> : null} Book session</button>
          </div>
        </form>
      </div>
    </div>
  );
}
