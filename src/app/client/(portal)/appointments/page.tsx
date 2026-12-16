"use client";

import Link from "next/link";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CalendarClock, CalendarPlus, Loader2, MessageSquareHeart, Star, X } from "lucide-react";
import { Reveal } from "@/components/magic/reveal";
import { PageSkeleton } from "@/components/client/skeleton";
import { ErrorNote, PageHeader } from "@/components/client/page-header";
import { VerificationBanner } from "@/components/client/verification-banner";
import { SlotPicker, type Slot } from "@/components/booking/slot-picker";
import { NumbersSummary } from "@/components/numerology/numbers-summary";
import { PayByCard } from "@/components/learning/pay-by-card";
import { PendingCode } from "@/components/learning/pending-code";
import {
  api,
  formatWhen,
  serviceName,
  STATUS_BADGE,
  STATUS_LABEL,
  type ClientAppointment,
} from "@/components/client/api";

interface Policy { change_notice_hours: number; allow_client_cancel: boolean; allow_client_reschedule: boolean; max_reschedules: number }

function serviceId(a: ClientAppointment) {
  const s = Array.isArray(a.service) ? a.service[0] : a.service;
  return s?.id ?? "";
}

function Reschedule({ a, onDone, onClose }: { a: ClientAppointment; onDone: (msg: string) => void; onClose: () => void }) {
  const [tz, setTz] = useState(() => Intl.DateTimeFormat().resolvedOptions().timeZone);
  const [slot, setSlot] = useState<Slot | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    if (!slot) return;
    setBusy(true);
    setError(null);
    try {
      await api(`/api/client/appointments/${a.id}/reschedule`, { method: "POST", body: JSON.stringify({ scheduled_at: slot.time }) });
      onDone(`Moved to ${formatWhen(slot.time, tz)}.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not reschedule");
      setSlot(null);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-5 rounded-2xl border border-signal/30 bg-signal/[0.04] p-4 sm:p-5">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <p className="font-display text-xl text-foreground">Choose a new time</p>
          <p className="text-xs text-muted">Currently {formatWhen(a.scheduled_at, tz)}. Your payment and booking details stay the same.</p>
        </div>
        <button type="button" className="btn-ghost btn-sm !px-2.5" onClick={onClose} aria-label="Close"><X size={14} aria-hidden /></button>
      </div>
      <SlotPicker key={tz} serviceId={serviceId(a)} timezone={tz} onTimezoneChange={setTz} value={slot} onChange={(s) => setSlot(s)} appointmentId={a.id} />
      {error ? <p role="alert" className="mt-4 text-sm text-danger">{error}</p> : null}
      <button type="button" className="btn-gold mt-5 w-full" disabled={!slot || busy} onClick={save}>
        {busy ? <Loader2 size={16} className="animate-spin" aria-hidden /> : null}
        {slot ? `Move to ${formatWhen(slot.time, tz)}` : "Pick a new time"}
      </button>
    </div>
  );
}

function Cancel({ a, onDone, onClose }: { a: ClientAppointment; onDone: (msg: string) => void; onClose: () => void }) {
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const paid = !!a.payment_received_at;

  async function cancel() {
    setBusy(true);
    setError(null);
    try {
      await api(`/api/client/appointments/${a.id}/cancel`, { method: "POST", body: JSON.stringify({ reason }) });
      onDone(paid ? "Session cancelled. Shane has been notified and will arrange your refund." : "Session cancelled and the time released.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not cancel");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-5 rounded-2xl border border-danger/30 bg-danger/[0.05] p-4 sm:p-5">
      <p className="font-display text-xl text-foreground">Cancel this session?</p>
      <p className="mt-1 text-sm text-muted">
        {paid ? "You've paid for this session. Shane will be notified to arrange your refund." : "Your held time will be released for someone else."}
      </p>
      <label htmlFor={`why-${a.id}`} className="label mt-4">Reason (optional, shared with Shane)</label>
      <textarea id={`why-${a.id}`} rows={2} maxLength={500} className="field" value={reason} onChange={(e) => setReason(e.target.value)} />
      {error ? <p role="alert" className="mt-3 text-sm text-danger">{error}</p> : null}
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" className="btn-ghost btn-sm !border-danger/50 text-danger" disabled={busy} onClick={cancel}>
          {busy ? <Loader2 size={14} className="animate-spin" aria-hidden /> : null} Yes, cancel session
        </button>
        <button type="button" className="btn-ghost btn-sm" onClick={onClose} disabled={busy}>Keep it</button>
      </div>
    </div>
  );
}

function ShareExperience({ a, onDone, onClose }: { a: ClientAppointment; onDone: () => void; onClose: () => void }) {
  const [quote, setQuote] = useState("");
  const [rating, setRating] = useState(5);
  const [hover, setHover] = useState(0);
  const [displayName, setDisplayName] = useState("");
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api("/api/client/testimonials", {
        method: "POST",
        body: JSON.stringify({ appointment_id: a.id, quote, rating, display_name: displayName.trim() || undefined, consent }),
      });
      onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send");
    } finally {
      setBusy(false);
    }
  }

  const shown = hover || rating;
  return (
    <form onSubmit={submit} className="mt-5 rounded-2xl border border-signal/30 bg-signal/[0.04] p-4 sm:p-5">
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          <p className="font-display text-xl text-foreground">Share your experience</p>
          <p className="text-xs text-muted">Your words help other seekers find their way. Shane reads every one before anything is shared.</p>
        </div>
        <button type="button" className="btn-ghost btn-sm !px-2.5" onClick={onClose} aria-label="Close"><X size={14} aria-hidden /></button>
      </div>
      <fieldset className="mb-3">
        <legend className="label">How was your session?</legend>
        <div className="flex gap-1" onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} type="button" aria-label={`${n} star${n > 1 ? "s" : ""}`} aria-pressed={rating === n}
              onMouseEnter={() => setHover(n)} onClick={() => setRating(n)}
              className="rounded p-0.5 text-signal transition-transform hover:scale-110">
              <Star size={24} aria-hidden className={n <= shown ? "fill-current" : "opacity-30"} />
            </button>
          ))}
        </div>
      </fieldset>
      <label htmlFor={`tq-${a.id}`} className="label">In your own words</label>
      <textarea id={`tq-${a.id}`} rows={4} required minLength={10} maxLength={1200} className="field resize-y" value={quote}
        onChange={(e) => setQuote(e.target.value)} placeholder="What did the reading or cleansing bring you?" />
      <p className="mt-1 text-right text-xs text-faint">{quote.length} / 1,200</p>
      <label htmlFor={`tn-${a.id}`} className="label">Name to show (optional)</label>
      <input id={`tn-${a.id}`} className="field" maxLength={80} value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="Defaults to your first name and initial" />
      <label className="mt-4 flex items-start gap-3 text-sm text-muted">
        <input type="checkbox" className="mt-1 accent-[var(--accent-signal)]" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
        <span>Shane may share these words on ShaneWeickum.com with the name above.</span>
      </label>
      {error ? <p role="alert" className="mt-3 text-sm text-danger">{error}</p> : null}
      <button type="submit" className="btn-gold mt-4 w-full sm:w-auto" disabled={busy || !consent || quote.trim().length < 10}>
        {busy ? <Loader2 size={16} className="animate-spin" aria-hidden /> : null} Send to Shane
      </button>
    </form>
  );
}

function AppointmentCard({ a, index, upcoming = false, policy, onChanged, reviewed, onReviewed, openShare = false }: {
  a: ClientAppointment; index: number; upcoming?: boolean; policy: Policy | null; onChanged: (msg: string) => void;
  reviewed?: boolean; onReviewed?: () => void; openShare?: boolean;
}) {
  const [panel, setPanel] = useState<"reschedule" | "cancel" | "share" | null>(openShare ? "share" : null);
  const ref = useRef<HTMLElement>(null);
  // Arriving from the dashboard's "Share your experience" link: bring the form into view.
  useEffect(() => {
    if (openShare) ref.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [openShare]);
  const live = a.status === "pending_payment" || a.status === "confirmed";
  return (
    <Reveal delay={Math.min(index, 5) * 0.06}>
      <article ref={ref} className={`arcane-card static p-5 sm:p-6 ${panel ? "!border-signal/50" : ""}`}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="font-display text-2xl font-semibold text-foreground">{serviceName(a)}</h3>
            <p className="mt-1 text-sm text-muted">{formatWhen(a.scheduled_at, a.timezone)}</p>
            <p className="text-xs text-faint">
              {a.duration_minutes} minutes &middot; {a.timezone}
              {a.reschedule_count ? <> &middot; rescheduled{a.reschedule_count > 1 ? ` ${a.reschedule_count}×` : ""}</> : null}
            </p>
            {a.status === "cancelled" && a.cancelled_by ? (
              <p className="mt-1 text-xs text-faint">
                {a.cancelled_by === "client" ? "Cancelled by you" : a.cancelled_by === "system" ? "Released: payment wasn't received in time" : "Cancelled by Shane"}
                {a.cancel_reason && a.cancelled_by !== "system" ? ` · “${a.cancel_reason}”` : ""}
              </p>
            ) : null}
          </div>
          <div className="text-right">
            <span className={`badge ${STATUS_BADGE[a.status]}`}>{STATUS_LABEL[a.status]}</span>
            <p className="mt-2 font-display text-2xl text-signal">${Number(a.amount_usd).toFixed(2)}</p>
          </div>
        </div>
        {a.numerology ? (
          <details className="mt-4 rounded-xl border border-signal/20 bg-signal/[0.03] px-4 py-3">
            <summary className="cursor-pointer text-sm text-signal hover:text-bright">Your numbers for this session</summary>
            <div className="mt-3"><NumbersSummary s={a.numerology} compact linkLabel="See your full chart" /></div>
          </details>
        ) : null}
        {upcoming && live ? (
          <div className="mt-4 flex flex-wrap gap-2">
            <a href={`/api/client/appointments/${a.id}/calendar`} className="btn-ghost btn-sm"><CalendarPlus size={14} aria-hidden /> Add to calendar</a>
            {a.can_reschedule ? (
              <button type="button" className="btn-ghost btn-sm" aria-expanded={panel === "reschedule"} onClick={() => setPanel(panel === "reschedule" ? null : "reschedule")}>
                <CalendarClock size={14} aria-hidden /> Reschedule
              </button>
            ) : null}
            {a.can_cancel ? (
              <button type="button" className="btn-ghost btn-sm text-danger" aria-expanded={panel === "cancel"} onClick={() => setPanel(panel === "cancel" ? null : "cancel")}>
                <X size={14} aria-hidden /> Cancel
              </button>
            ) : null}
          </div>
        ) : null}
        {upcoming && live && policy && !a.can_reschedule && !a.can_cancel && (policy.allow_client_cancel || policy.allow_client_reschedule) ? (
          <p className="mt-3 text-xs text-faint">Online changes close {policy.change_notice_hours} hours before a session. Please contact Shane directly.</p>
        ) : null}
        {panel === "reschedule" ? <Reschedule a={a} onClose={() => setPanel(null)} onDone={(m) => { setPanel(null); onChanged(m); }} /> : null}
        {panel === "cancel" ? <Cancel a={a} onClose={() => setPanel(null)} onDone={(m) => { setPanel(null); onChanged(m); }} /> : null}
        {a.status === "completed" && panel !== "share" ? (
          reviewed ? (
            <p className="mt-4 flex items-center gap-2 text-xs text-ok"><MessageSquareHeart size={14} aria-hidden /> Thank you, you shared your experience of this session.</p>
          ) : (
            <button type="button" className="btn-ghost btn-sm mt-4" onClick={() => setPanel("share")}>
              <MessageSquareHeart size={14} aria-hidden /> Share your experience
            </button>
          )
        ) : null}
        {panel === "share" && !reviewed ? <ShareExperience a={a} onClose={() => setPanel(null)} onDone={() => { setPanel(null); onReviewed?.(); }} /> : null}
        {a.status === "pending_payment" && !panel ? (
          <p className="mt-4 rounded-lg border border-signal/20 bg-signal/5 px-3 py-2 text-xs text-muted">
            Your time is held until your payment is confirmed: pay by card below, or by Cash App and Shane will confirm it.
          </p>
        ) : null}
        {a.status === "pending_payment" && !panel ? <PayByCard endpoint={`/api/appointments/${a.id}/checkout`} amount={Number(a.amount_usd)} /> : null}
        {a.status === "pending_payment" && !panel ? (
          <PendingCode endpoint={`/api/client/appointments/${a.id}/apply-code`} id={a.id} onApplied={onChanged} />
        ) : null}
      </article>
    </Reveal>
  );
}

function ClientAppointments() {
  const [appointments, setAppointments] = useState<ClientAppointment[] | null>(null);
  const [policy, setPolicy] = useState<Policy | null>(null);
  const [needsVerification, setNeedsVerification] = useState(false);
  const [loadedAt, setLoadedAt] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [reviewed, setReviewed] = useState<Set<string>>(() => new Set());
  const shareId = useSearchParams().get("share");

  const load = useCallback(() => {
    return api<{ appointments: ClientAppointment[]; needsVerification: boolean; policy?: Policy }>("/api/client/appointments")
      .then((d) => {
        setAppointments(d.appointments);
        setPolicy(d.policy ?? null);
        setLoadedAt(Date.now());
        setNeedsVerification(d.needsVerification);
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load appointments"));
  }, []);

  useEffect(() => {
    load();
    api<{ testimonials: { appointment_id: string | null }[] }>("/api/client/testimonials")
      .then((d) => setReviewed(new Set(d.testimonials.map((t) => t.appointment_id).filter((x): x is string => !!x))))
      .catch(() => {});
  }, [load]);

  if (error) return <ErrorNote message={error} />;
  if (!appointments) return <PageSkeleton />;

  const now = loadedAt;
  const upcoming = appointments
    .filter((a) => new Date(a.scheduled_at).getTime() > now && (a.status === "pending_payment" || a.status === "confirmed"))
    .sort((a, b) => +new Date(a.scheduled_at) - +new Date(b.scheduled_at));
  const past = appointments.filter((a) => !upcoming.includes(a));
  const changed = (msg: string) => { setNotice(msg); load(); };

  return (
    <div>
      <PageHeader eyebrow="Sessions" title="Your appointments" subtitle="Everything you've booked with Shane, in one place." />
      {needsVerification && <VerificationBanner />}
      {notice ? <p role="status" className="mb-6 rounded-xl border border-ok/40 bg-ok/10 px-4 py-3 text-sm text-ok">{notice}</p> : null}

      {appointments.length === 0 && !needsVerification ? (
        <div className="arcane-card static p-10 text-center">
          <p className="font-display text-2xl text-foreground">No sessions yet</p>
          <p className="mx-auto mt-2 max-w-sm text-sm text-muted">Your journey begins with a single reading.</p>
          <Link href="/appointments" className="btn-gold mt-6">
            Book your first session
          </Link>
        </div>
      ) : (
        <div className="space-y-10">
          {upcoming.length > 0 && (
            <section>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <h2 className="eyebrow">✦ Upcoming</h2>
                <Link href="/appointments" className="btn-ghost btn-sm">Book another session</Link>
              </div>
              <div className="space-y-4">
                {upcoming.map((a, i) => (
                  <AppointmentCard key={a.id} a={a} index={i} upcoming policy={policy} onChanged={changed} />
                ))}
              </div>
            </section>
          )}
          {past.length > 0 && (
            <section>
              <h2 className="eyebrow mb-4">✦ Past &amp; closed</h2>
              <div className="space-y-4">
                {past.map((a, i) => (
                  <AppointmentCard key={a.id} a={a} index={i} policy={policy} onChanged={changed} reviewed={reviewed.has(a.id)}
                    openShare={a.id === shareId && a.status === "completed" && !reviewed.has(a.id)}
                    onReviewed={() => { setReviewed((r) => new Set(r).add(a.id)); setNotice("Thank you for sharing. Shane will read your words soon."); }} />
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      <p className="mt-10 text-center text-sm text-muted">
        {policy && (policy.allow_client_cancel || policy.allow_client_reschedule)
          ? `You can ${[policy.allow_client_reschedule && "reschedule", policy.allow_client_cancel && "cancel"].filter(Boolean).join(" or ")} online up to ${policy.change_notice_hours} hours before a session. For anything later, please contact Shane.`
          : "Need to reschedule or cancel? Please contact Shane with at least 24 hours' notice."}
      </p>
    </div>
  );
}

// useSearchParams (the dashboard's ?share= link) needs a Suspense boundary on a prerendered page.
export default function ClientAppointmentsPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ClientAppointments />
    </Suspense>
  );
}
