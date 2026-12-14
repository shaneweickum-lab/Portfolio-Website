"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { CalendarPlus, Check, CheckCircle2, Clock, Copy, Download, Loader2, Sparkles } from "lucide-react";
import { SlotPicker, type BookingPolicy, type Slot } from "@/components/booking/slot-picker";
import { sparkleBurst } from "@/lib/magic-events";
import { Medallion } from "@/components/numerology/medallion";
import { meaning } from "@/data/numerology";
import { fullChart, parseDate } from "@/lib/numerology";
import { BRING_KEY, isNumerologyService, numerologyProblem } from "@/lib/numerology-booking";

// Read per module (not imported) so the build can drop hidden-Workshop code from the browser bundle.
const WORKSHOP = process.env.WORKSHOP_FLAG === "true";

interface Service {
  id: string;
  name: string;
  description: string;
  duration_minutes: number;
  price_usd: number;
  coming_soon?: boolean;
}

interface Booking {
  id: string;
  scheduled_at: string;
  amount_usd: number;
  paymentUrl: string;
  holdHours: number;
}

type Step = "service" | "date-time" | "details" | "confirm";

const STEPS: { key: Step; label: string }[] = [
  { key: "service", label: "Service" },
  { key: "date-time", label: "Time" },
  { key: "details", label: "Details" },
  { key: "confirm", label: "Confirm" },
];

const EASE = [0.22, 1, 0.36, 1] as const;

const icsStamp = (ms: number) => new Date(ms).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

/** A downloadable calendar file and a Google Calendar link for a just-booked session. */
function calendarLinks(title: string, startIso: string, minutes: number, details: string) {
  const s = new Date(startIso).getTime(), e = s + minutes * 60_000;
  const ics = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Shane Weickum//Sessions//EN", "BEGIN:VEVENT",
    `UID:${s}-${Math.random().toString(36).slice(2)}@shaneweickum.com`, `DTSTAMP:${icsStamp(Date.now())}`,
    `DTSTART:${icsStamp(s)}`, `DTEND:${icsStamp(e)}`, `SUMMARY:${title.replace(/[,;]/g, " ")}`,
    `DESCRIPTION:${details.replace(/[,;]/g, " ").replace(/\n/g, "\\n")}`,
    "BEGIN:VALARM", "TRIGGER:-PT1H", "ACTION:DISPLAY", "DESCRIPTION:Your session starts in an hour", "END:VALARM",
    "END:VEVENT", "END:VCALENDAR",
  ].join("\r\n");
  const google = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(title)}&dates=${icsStamp(s)}/${icsStamp(e)}&details=${encodeURIComponent(details)}`;
  return { ics: `data:text/calendar;charset=utf-8,${encodeURIComponent(ics)}`, google };
}

function formatWhen(iso: string, timeZone: string) {
  return new Date(iso).toLocaleString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone,
  });
}

function money(n: number) {
  return Number(n).toFixed(2).replace(/\.00$/, "");
}

const subscribeNoop = () => () => {};

/** Numbers handed over from the numerology calculator in this tab, if any. */
function readHandoff(): { n: string; d: string; c?: string } | null {
  if (typeof window === "undefined") return null;
  try {
    const v = JSON.parse(sessionStorage.getItem(BRING_KEY) ?? "null");
    return v && typeof v.n === "string" && typeof v.d === "string" ? v : null;
  } catch {
    return null;
  }
}

function todayYMD() {
  const d = new Date();
  return { y: d.getFullYear(), m: d.getMonth() + 1, d: d.getDate() };
}

export function BookingForm({ category = "spiritual", preselect }: { category?: "spiritual" | "tech"; preselect?: string }) {
  const reduce = useReducedMotion();
  // Timezone/date rendering depends on the browser, so wait for hydration.
  const mounted = useSyncExternalStore(subscribeNoop, () => true, () => false);

  const [step, setStep] = useState<Step>("service");
  const [direction, setDirection] = useState(1);
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [servicesFailed, setServicesFailed] = useState(false);
  const [error, setError] = useState("");

  const [selectedService, setSelectedService] = useState<Service | null>(null);
  const [slot, setSlot] = useState<Slot | null>(null);
  const [policy, setPolicy] = useState<BookingPolicy | null>(null);
  const [timezone, setTimezone] = useState(() => Intl.DateTimeFormat().resolvedOptions().timeZone);
  const [signedInAs, setSignedInAs] = useState<string | null>(null);
  const [clientName, setClientName] = useState("");
  const [clientEmail, setClientEmail] = useState("");
  const [clientNotes, setClientNotes] = useState("");
  // Optional numerology to explore in the session.
  const [handoff] = useState(readHandoff);
  const [bringNumbers, setBringNumbers] = useState(() => !!handoff);
  const [numName, setNumName] = useState(() => handoff?.n ?? "");
  const [numDate, setNumDate] = useState(() => handoff?.d ?? "");
  const [numCurrent, setNumCurrent] = useState(() => handoff?.c ?? "");
  const [submitting, setSubmitting] = useState(false);
  const [booking, setBooking] = useState<Booking | null>(null);
  const [copied, setCopied] = useState(false);
  const [codeText, setCodeText] = useState("");
  const [codeInfo, setCodeInfo] = useState<{ code: string; label: string; final: number } | null>(null);
  const [codeError, setCodeError] = useState("");
  const [codeBusy, setCodeBusy] = useState(false);
  const [cardOn, setCardOn] = useState(false);
  const [cardBusy, setCardBusy] = useState(false);
  const [cardError, setCardError] = useState("");

  // Card payments appear only once Stripe is switched on for the site.
  useEffect(() => {
    fetch("/api/payments/config").then((r) => (r.ok ? r.json() : null)).then((d) => setCardOn(Boolean(d?.card))).catch(() => {});
  }, []);

  const applyCode = async () => {
    if (!selectedService || !codeText.trim()) return;
    setCodeBusy(true); setCodeError("");
    try {
      const res = await fetch("/api/appointments/promo", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: codeText, service_id: selectedService.id, client_email: clientEmail.trim() }),
      });
      const d = await res.json();
      if (!res.ok) { setCodeInfo(null); setCodeError(d.error || "That code did not work"); }
      else setCodeInfo({ code: codeText, label: d.label, final: Number(d.final) });
    } catch { setCodeError("Could not check the code. Try again."); }
    setCodeBusy(false);
  };

  const payByCard = async () => {
    if (!booking) return;
    setCardBusy(true); setCardError("");
    try {
      const res = await fetch(`/api/appointments/${booking.id}/checkout`, { method: "POST" });
      const d = await res.json().catch(() => ({}));
      if (res.ok && d.url) { window.location.assign(d.url); return; }
      setCardError(d.error || "Card payment is unavailable right now. You can pay with Cash App instead.");
    } catch { setCardError("Card payment is unavailable right now. You can pay with Cash App instead."); }
    setCardBusy(false);
  };

  // Signed-in Sanctuary members don't retype their details.
  useEffect(() => {
    let cancelled = false;
    fetch("/api/auth/me?optional=1").then((r) => (r.ok ? r.json() : null)).then((d) => {
      if (cancelled || !d?.client) return;
      setClientName((v) => v || d.client.name || "");
      setClientEmail((v) => v || d.client.email || "");
      setSignedInAs(d.client.email);
    }).catch(() => {});
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/api/services?category=${category}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed");
        const list: Service[] = [...(data.services || [])].sort((a: Service, b: Service) => Number(!!a.coming_soon) - Number(!!b.coming_soon) || (a.coming_soon ? 0 : a.duration_minutes - b.duration_minutes));
        if (!cancelled) {
          setServices(list);
          // A card elsewhere on the site can link straight to one session; skip ahead to choosing a time.
          const want = preselect?.trim().toLowerCase();
          const hit = want ? list.find((x) => !x.coming_soon && x.name.toLowerCase() === want) : undefined;
          if (hit) { setSelectedService(hit); setStep("date-time"); }
        }
      } catch (err) {
        console.error(err);
        if (!cancelled) setServicesFailed(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [category, preselect]);

  const go = (next: Step) => {
    const from = STEPS.findIndex((s) => s.key === step);
    const to = STEPS.findIndex((s) => s.key === next);
    setDirection(to >= from ? 1 : -1);
    setError("");
    setStep(next);
  };

  const handleServiceSelect = (service: Service) => {
    if (service.id !== selectedService?.id) setSlot(null);
    setSelectedService(service);
    go("date-time");
  };

  const handleDateTimeConfirm = () => {
    if (!slot) {
      setError("Please choose a time");
      return;
    }
    go("details");
  };

  const numerologyFocus = isNumerologyService(selectedService?.name);
  const sharingNumbers = bringNumbers || numerologyFocus;
  const numbersPreview = (() => {
    const b = parseDate(numDate);
    return sharingNumbers && b && numName.trim() ? fullChart(numName, b) : null;
  })();

  const handleDetailsConfirm = () => {
    if (sharingNumbers) {
      const problem = numerologyProblem({ birth_name: numName, birth_date: numDate, current_name: numCurrent }, todayYMD());
      if (problem) {
        setError(problem);
        return;
      }
    }
    if (!clientName.trim() || !clientEmail.trim()) {
      setError("Please enter your name and email");
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(clientEmail.trim())) {
      setError("Please enter a valid email address");
      return;
    }
    go("confirm");
  };

  const handleSubmitBooking = async () => {
    if (!selectedService) return;
    setSubmitting(true);
    setError("");

    try {
      const res = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          service_id: selectedService.id,
          scheduled_at: slot?.time,
          timezone,
          client_name: clientName.trim(),
          client_email: clientEmail.trim(),
          client_notes: clientNotes,
          code: codeInfo ? codeInfo.code : undefined,
          numerology: sharingNumbers
            ? { birth_name: numName.trim(), birth_date: numDate, current_name: numCurrent.trim() || null }
            : undefined,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Failed to create appointment");
        if (res.status === 409 || res.status === 400) {
          setSlot(null);
          setDirection(-1);
          setStep("date-time");
        }
        return;
      }

      try { sessionStorage.removeItem(BRING_KEY); } catch {}
      setBooking({
        id: data.appointment.id,
        scheduled_at: data.appointment.scheduled_at,
        amount_usd: Number(data.appointment.amount_usd),
        paymentUrl: data.payment_url ?? "",
        holdHours: Number(data.hold_hours ?? 48),
      });
      sparkleBurst(window.innerWidth / 2, Math.min(window.innerHeight * 0.4, 320), 60);
    } catch (err) {
      console.error(err);
      setError("Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const copyReference = async () => {
    if (!booking) return;
    try {
      await navigator.clipboard.writeText(booking.id);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard unavailable; the ID is visible to copy manually */
    }
  };

  if (!mounted || loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="animate-spin text-signal" size={32} aria-label="Loading" />
      </div>
    );
  }

  // ───────── Success ─────────
  if (booking && booking.amount_usd <= 0) {
    return (
      <motion.div className="mx-auto max-w-2xl" initial={reduce ? false : { opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: EASE }}>
        <div className="arcane-card static p-8 text-center sm:p-12">
          <CheckCircle2 className="mx-auto mb-5 text-bright" size={52} aria-hidden />
          <h2 className="mb-3 font-display text-4xl font-semibold text-gilded">Session confirmed</h2>
          <p className="mx-auto mb-6 max-w-md text-muted">Your code covered the whole session, so there is nothing to pay.</p>
          <p className="mb-1 font-medium text-foreground">{selectedService?.name}</p>
          <p className="mb-6 text-foreground">{formatWhen(booking.scheduled_at, timezone)}</p>
          <p className="text-sm text-muted">
            Reference <code className="font-mono text-foreground">{booking.id}</code>.{" "}
            {signedInAs ? <>You can reschedule or cancel from <Link href="/client/appointments" className="text-signal hover:text-bright">your Sanctuary</Link>.</> : null}
          </p>
        </div>
      </motion.div>
    );
  }

  if (booking) {
    const cashTag = (() => {
      try {
        return decodeURIComponent(new URL(booking.paymentUrl).pathname.split("/")[1] || "");
      } catch {
        return "";
      }
    })();

    return (
      <motion.div
        className="mx-auto max-w-2xl"
        initial={reduce ? false : { opacity: 0, y: 24, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.8, ease: EASE }}
      >
        <div className="arcane-card static relative overflow-hidden p-8 text-center sm:p-12">
          <div aria-hidden className="pointer-events-none absolute left-1/2 top-0 h-56 w-80 -translate-x-1/2 rounded-full bg-signal/20 blur-3xl glow-orb" />

          <div className="relative mx-auto mb-6 flex h-20 w-20 items-center justify-center">
            <span aria-hidden className="absolute inset-0 rounded-full border border-signal/50" style={{ animation: "pulse-glow 2.4s ease-in-out infinite" }} />
            <CheckCircle2 className="text-bright drop-shadow-[0_0_14px_rgb(var(--bright-rgb)/0.8)]" size={52} />
          </div>

          <h2 className="relative mb-3 font-display text-4xl font-semibold text-gilded">Appointment Requested</h2>
          <p className="relative mx-auto mb-8 max-w-md text-muted">
            Your time is held pending payment. Please save or screenshot your reference below, then pay with Cash App to confirm.
          </p>

          <div className="relative mb-8 rounded-2xl border border-signal/30 bg-signal/[0.06] p-6 sm:p-8">
            <p className="eyebrow mb-3 justify-center">Amount due</p>
            <p className="font-display text-5xl font-semibold text-bright">${money(booking.amount_usd)}</p>
            {cardOn ? (
              <>
                <button type="button" onClick={payByCard} disabled={cardBusy} className="btn-gold mt-6 w-full sm:w-auto">
                  {cardBusy ? <Loader2 className="animate-spin" size={16} aria-hidden /> : <Sparkles size={16} aria-hidden />} Pay by card
                </button>
                {cardError ? <p role="alert" className="mt-3 text-sm text-danger">{cardError}</p> : null}
                <p className="mt-5 text-xs text-muted">Or pay with Cash App{cashTag ? ` (${cashTag})` : ""}:</p>
                <a href={booking.paymentUrl} target="_blank" rel="noopener noreferrer" className="btn-ghost btn-sm mt-2 w-full sm:w-auto">Open in Cash App</a>
              </>
            ) : (
              <>
                {cashTag && <p className="mt-2 text-sm text-muted">Cash App: {cashTag}</p>}
                <a href={booking.paymentUrl} target="_blank" rel="noopener noreferrer" className="btn-gold mt-6 w-full sm:w-auto">
                  <Sparkles size={16} /> Open in Cash App
                </a>
              </>
            )}
          </div>

          <dl className="relative mx-auto mb-8 max-w-md space-y-4 text-left">
            <div>
              <dt className="label">Service</dt>
              <dd className="font-medium text-foreground">{selectedService?.name}</dd>
            </div>
            <div>
              <dt className="label">Date &amp; time</dt>
              <dd className="font-medium text-foreground">{formatWhen(booking.scheduled_at, timezone)}</dd>
            </div>
            <div>
              <dt className="label">Reference</dt>
              <dd className="flex items-center gap-3">
                <code className="min-w-0 break-all font-mono text-sm text-foreground">{booking.id}</code>
                <button type="button" onClick={copyReference} className="btn-ghost btn-sm flex-shrink-0" aria-label="Copy reference">
                  {copied ? <Check size={14} /> : <Copy size={14} />}
                  {copied ? "Copied" : "Copy"}
                </button>
              </dd>
            </div>
          </dl>

          {(() => {
            const cal = calendarLinks(
              `${selectedService?.name ?? "Session"} with Shane Weickum`, booking.scheduled_at, selectedService?.duration_minutes ?? 60,
              `Reference ${booking.id}. Held until your Cash App payment is confirmed.`,
            );
            return (
              <div className="relative mb-8 flex flex-wrap justify-center gap-2">
                <a href={cal.google} target="_blank" rel="noopener noreferrer" className="btn-ghost btn-sm"><CalendarPlus size={14} aria-hidden /> Google Calendar</a>
                <a href={cal.ics} download="session.ics" className="btn-ghost btn-sm"><Download size={14} aria-hidden /> Apple / Outlook (.ics)</a>
              </div>
            );
          })()}

          <p className="relative mb-3 text-sm text-muted">
            Your time is held for {booking.holdHours} hours. If payment hasn&apos;t arrived by then, the time is released.
          </p>
          <p className="relative text-sm text-muted">
            {signedInAs ? <>You can reschedule or cancel from <Link href="/client/appointments" className="text-signal hover:text-bright">your Sanctuary</Link>. </> : null}Once Shane verifies your payment, your session is confirmed. Questions? Email Shane and include your reference.
          </p>
        </div>
      </motion.div>
    );
  }

  const stepIndex = STEPS.findIndex((s) => s.key === step);

  const variants = {
    enter: (d: number) => ({ opacity: 0, x: reduce ? 0 : d * 36 }),
    center: { opacity: 1, x: 0 },
    exit: (d: number) => ({ opacity: 0, x: reduce ? 0 : d * -36 }),
  };

  return (
    <div className={`mx-auto transition-[max-width] duration-500 ${step === "date-time" ? "max-w-4xl" : "max-w-2xl"}`}>
      {/* Progress */}
      <ol className="mb-10 flex items-center" aria-label="Booking progress">
        {STEPS.map((s, i) => {
          const done = i < stepIndex;
          const active = i === stepIndex;
          return (
            <li key={s.key} className="flex flex-1 items-center last:flex-none">
              <button
                type="button"
                disabled={!done}
                onClick={() => done && go(s.key)}
                aria-current={active ? "step" : undefined}
                className="group flex flex-col items-center gap-2 disabled:cursor-default"
              >
                <span
                  className={`flex h-10 w-10 items-center justify-center rounded-full border font-display text-lg font-semibold transition-all duration-500 ${
                    active
                      ? "border-signal bg-signal/15 text-bright shadow-[0_0_22px_rgb(var(--signal-rgb)/0.75)]"
                      : done
                        ? "border-signal bg-signal text-onaccent"
                        : "border-border bg-surface/60 text-faint"
                  }`}
                >
                  {done ? <Check size={18} /> : i + 1}
                </span>
                <span className={`hidden text-xs uppercase tracking-[0.15em] sm:block ${active ? "text-bright" : done ? "text-ember" : "text-faint"}`}>
                  {s.label}
                </span>
              </button>
              {i < STEPS.length - 1 && (
                <span className="relative mx-2 mb-0 h-px flex-1 bg-border sm:mb-6" aria-hidden>
                  <motion.span
                    className="absolute inset-y-0 left-0 bg-gradient-to-r from-signal to-bright shadow-[0_0_8px_rgb(var(--signal-rgb)/0.8)]"
                    initial={false}
                    animate={{ width: done ? "100%" : "0%" }}
                    transition={{ duration: 0.6, ease: EASE }}
                  />
                </span>
              )}
            </li>
          );
        })}
      </ol>

      <AnimatePresence>
        {error && (
          <motion.div
            role="alert"
            initial={reduce ? false : { opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="mb-6 rounded-xl border border-danger/40 bg-danger/10 p-4 text-sm text-danger"
          >
            {error}
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence mode="wait" custom={direction} initial={false}>
        <motion.div
          key={step}
          custom={direction}
          variants={variants}
          initial="enter"
          animate="center"
          exit="exit"
          transition={{ duration: 0.35, ease: EASE }}
        >
          {/* Step 1: Service */}
          {step === "service" && (
            <div>
              <h2 className="mb-6 font-display text-3xl font-semibold text-foreground">Choose a Service</h2>
              {servicesFailed || services.length === 0 ? (
                <div className="arcane-card static p-6 text-muted">
                  {servicesFailed
                    ? "We couldn't load services just now. Please refresh the page and try again."
                    : (WORKSHOP && category === "tech" ? "Tutoring sessions open for booking soon. Please check back shortly." : "No services are available to book right now. Please check back soon.")}
                </div>
              ) : (
                <div className="grid gap-4">
                  {services.map((service) => {
                    const selected = selectedService?.id === service.id;
                    if (service.coming_soon) {
                      return (
                        <div key={service.id} className="arcane-card static p-5 opacity-70 sm:p-6" aria-label={`${service.name}, coming soon`}>
                          <div className="mb-2 flex items-start justify-between gap-4">
                            <h3 className="font-display text-xl font-semibold text-foreground sm:text-2xl">{service.name}</h3>
                            <span className="shrink-0 rounded-full border border-signal/40 px-3 py-1 text-xs uppercase tracking-wider text-signal">Coming soon</span>
                          </div>
                          <p className="mb-3 text-sm text-muted">{service.description}</p>
                          <span className="flex items-center gap-1.5 text-xs uppercase tracking-wider text-ember">
                            <Clock size={13} /> {service.duration_minutes} min
                          </span>
                        </div>
                      );
                    }
                    return (
                      <button
                        key={service.id}
                        type="button"
                        onClick={() => handleServiceSelect(service)}
                        aria-pressed={selected}
                        className={`arcane-card p-5 text-left sm:p-6 ${selected ? "!border-signal shadow-[0_0_32px_-8px_rgb(var(--signal-rgb)/0.6)]" : ""}`}
                      >
                        <div className="mb-2 flex items-start justify-between gap-4">
                          <h3 className="font-display text-xl font-semibold text-foreground sm:text-2xl">{service.name}</h3>
                          <span className="font-display text-2xl font-semibold text-bright">${money(service.price_usd)}</span>
                        </div>
                        <p className="mb-3 text-sm text-muted">{service.description}</p>
                        <span className="flex items-center gap-1.5 text-xs uppercase tracking-wider text-ember">
                          <Clock size={13} /> {service.duration_minutes} min
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Step 2: Date & time */}
          {step === "date-time" && selectedService && (
            <div>
              <button type="button" onClick={() => go("service")} className="btn-ghost btn-sm mb-6">
                ← Back to services
              </button>
              <h2 className="mb-1 font-display text-3xl font-semibold text-foreground">Select Date &amp; Time</h2>
              <p className="mb-6 flex flex-wrap items-center gap-x-3 text-sm text-muted">
                <span className="text-foreground">{selectedService.name}</span>
                <span className="flex items-center gap-1"><Clock size={13} aria-hidden /> {selectedService.duration_minutes} min</span>
                <span className="text-bright">${money(selectedService.price_usd)}</span>
              </p>

              <SlotPicker
                key={`${selectedService.id}-${timezone}`}
                serviceId={selectedService.id}
                timezone={timezone}
                onTimezoneChange={setTimezone}
                value={slot}
                onChange={(next) => setSlot(next)}
                onPolicy={setPolicy}
              />

              <button type="button" onClick={handleDateTimeConfirm} disabled={!slot} className="btn-gold mt-8 w-full">
                {slot ? `Continue with ${formatWhen(slot.time, timezone)}` : "Choose a time to continue"}
              </button>
            </div>
          )}

          {/* Step 3: Details */}
          {step === "details" && selectedService && (
            <div>
              <button type="button" onClick={() => go("date-time")} className="btn-ghost btn-sm mb-6">
                ← Back
              </button>
              <h2 className="mb-2 font-display text-3xl font-semibold text-foreground">Your Information</h2>
              {signedInAs ? (
                <p className="mb-6 text-sm text-muted">Booking as your Sanctuary account. This session will appear in your appointments.</p>
              ) : (
                <p className="mb-6 text-sm text-muted">
                  Have a Sanctuary account? <Link href="/client/login" className="text-signal hover:text-bright">Sign in</Link> to manage this booking online later.
                </p>
              )}

              <div className="space-y-6">
                <div>
                  <label htmlFor="bf-name" className="label">Name</label>
                  <input id="bf-name" type="text" autoComplete="name" maxLength={120} value={clientName} onChange={(e) => setClientName(e.target.value)} placeholder="Your name" className="field" />
                </div>
                <div>
                  <label htmlFor="bf-email" className="label">Email</label>
                  <input id="bf-email" type="email" autoComplete="email" value={clientEmail} onChange={(e) => setClientEmail(e.target.value)} placeholder="your@email.com" className="field" />
                </div>
                <div>
                  <label htmlFor="bf-notes" className="label">Notes (optional)</label>
                  <textarea id="bf-notes" value={clientNotes} maxLength={2000} onChange={(e) => setClientNotes(e.target.value)} placeholder="Any questions or additional context for your session" rows={4} className="field" />
                </div>
                <fieldset className="rounded-2xl border border-signal/25 bg-signal/[0.04] p-4 sm:p-5">
                  <legend className="sr-only">Bring your numbers</legend>
                  {numerologyFocus ? (
                    <div>
                      <p className="font-display text-xl text-foreground">Your numbers</p>
                      <p className="text-sm text-muted">Your numerology chart is the heart of this reading. Share your birth name and date so Shane can prepare it before you meet.</p>
                    </div>
                  ) : (
                    <label className="flex cursor-pointer items-start gap-3">
                      <input type="checkbox" className="mt-1.5 h-4 w-4 shrink-0 accent-[var(--accent-signal)]" checked={bringNumbers} onChange={(e) => setBringNumbers(e.target.checked)} />
                      <span>
                        <span className="block font-display text-xl text-foreground">Bring your numbers (optional)</span>
                        <span className="block text-sm text-muted">Share your birth name and date and Shane can weave your numerology into the session.</span>
                      </span>
                    </label>
                  )}
                  {sharingNumbers ? (
                    <div className="mt-4 space-y-4">
                      {handoff ? <p className="text-xs text-signal">Filled in from your numerology calculator.</p> : null}
                      <div>
                        <label htmlFor="bf-num-name" className="label">Full name at birth</label>
                        <input id="bf-num-name" type="text" maxLength={120} value={numName} onChange={(e) => setNumName(e.target.value)} placeholder="First, middle and last names" className="field" />
                      </div>
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                          <label htmlFor="bf-num-date" className="label">Date of birth</label>
                          <input id="bf-num-date" type="date" value={numDate} onChange={(e) => setNumDate(e.target.value)} className="field" />
                        </div>
                        <div>
                          <label htmlFor="bf-num-current" className="label">Name you use now (optional)</label>
                          <input id="bf-num-current" type="text" maxLength={120} value={numCurrent} onChange={(e) => setNumCurrent(e.target.value)} className="field" />
                        </div>
                      </div>
                      {numbersPreview ? (
                        <ul className="flex flex-wrap gap-4" aria-label="Your numbers">
                          {([["Life Path", numbersPreview.lifePath.value], ["Expression", numbersPreview.expression.value], ["Soul Urge", numbersPreview.soulUrge?.value], ["Birthday", numbersPreview.birthday.value]] as [string, number | undefined][])
                            .filter(([, v]) => v != null).map(([label, v]) => (
                              <li key={label} className="flex items-center gap-2">
                                <Medallion n={v!} size="sm" />
                                <span className="text-xs leading-tight text-muted">{label}<br /><span className="text-foreground">{meaning(v!).title}</span></span>
                              </li>
                            ))}
                        </ul>
                      ) : null}
                      <p className="text-xs text-faint">
                        Only Shane sees these.{" "}
                        {signedInAs ? "They'll also appear with this session in your Sanctuary." : "They'll also appear with this session if you create a Sanctuary account with this email."}
                      </p>
                    </div>
                  ) : null}
                </fieldset>
                <button type="button" onClick={handleDetailsConfirm} className="btn-gold w-full">
                  Review Booking
                </button>
              </div>
            </div>
          )}

          {/* Step 4: Confirm */}
          {step === "confirm" && selectedService && (
            <div>
              <button type="button" onClick={() => go("details")} className="btn-ghost btn-sm mb-6">
                ← Back
              </button>
              <h2 className="mb-6 font-display text-3xl font-semibold text-foreground">Confirm Your Booking</h2>

              <div className="arcane-card static mb-6 space-y-6 p-6 sm:p-8">
                <div>
                  <p className="label">Service</p>
                  <p className="font-display text-2xl font-semibold text-foreground">{selectedService.name}</p>
                </div>
                <div>
                  <p className="label">Date &amp; time</p>
                  <p className="font-display text-xl font-semibold text-foreground">{slot ? formatWhen(slot.time, timezone) : ""}</p>
                  <p className="mt-1 text-sm text-muted">{timezone.replace(/_/g, " ")}</p>
                </div>
                <div>
                  <p className="label">Duration</p>
                  <p className="text-foreground">{selectedService.duration_minutes} minutes</p>
                </div>
                {sharingNumbers && numbersPreview ? (
                  <div>
                    <p className="label">Your numbers</p>
                    <p className="text-foreground">
                      Life Path {numbersPreview.lifePath.value} · Expression {numbersPreview.expression.value}
                      {numbersPreview.soulUrge ? ` · Soul Urge ${numbersPreview.soulUrge.value}` : ""}
                    </p>
                    <p className="mt-1 text-sm text-muted">Shared with Shane to explore in your session.</p>
                  </div>
                ) : null}
                <div className="border-t border-signal/15 pt-6">
                  <p className="label">Amount due</p>
                  {codeInfo ? <p className="text-sm text-muted line-through">${money(selectedService.price_usd)}</p> : null}
                  <p className="font-display text-4xl font-semibold text-bright">${money(codeInfo ? codeInfo.final : selectedService.price_usd)}</p>
                  {codeInfo ? <p className="mt-1 text-sm text-signal">{codeInfo.label} applied ({codeInfo.code.toUpperCase()})</p> : null}
                </div>
              </div>

              <div className="mb-6">
                <label htmlFor="bk-code" className="label">Have a code?</label>
                <div className="flex gap-2">
                  <input id="bk-code" className="field min-w-0 flex-1 uppercase" value={codeText} maxLength={32} autoComplete="off"
                    onChange={(e) => { setCodeText(e.target.value); setCodeInfo(null); setCodeError(""); }} />
                  <button type="button" className="btn-ghost btn-sm" onClick={applyCode} disabled={codeBusy || !codeText.trim()}>
                    {codeBusy ? <Loader2 className="animate-spin" size={14} aria-hidden /> : null} Apply
                  </button>
                </div>
                {codeError ? <p role="alert" className="mt-2 text-sm text-danger">{codeError}</p> : null}
              </div>

              <div className="mb-6 rounded-xl border border-signal/25 bg-signal/[0.05] p-5 text-sm">
                <p className="mb-1 font-medium text-foreground">{codeInfo && codeInfo.final <= 0 ? "Nothing to pay" : "Payment method: Cash App"}</p>
                <p className="text-muted">
                  {codeInfo && codeInfo.final <= 0 ? "Your code covers the whole session. It is confirmed as soon as you book." : null}{codeInfo && codeInfo.final <= 0 ? null : <>After you confirm, you&apos;ll get a Cash App link with the amount filled in. Your time is held for {policy?.hold_hours ?? 48} hours once you book and confirmed when Shane verifies payment.</>}
                </p>
              </div>

              <p className="mb-4 text-center text-xs text-faint">By confirming, you agree to the <Link href="/terms" className="text-signal underline underline-offset-4 hover:text-bright">Terms</Link> and <Link href="/privacy" className="text-signal underline underline-offset-4 hover:text-bright">Privacy Policy</Link>, and confirm you are 18 or older.</p>
              <button type="button" onClick={handleSubmitBooking} disabled={submitting} className="btn-gold w-full">
                {submitting ? (
                  <>
                    <Loader2 className="animate-spin" size={18} /> Processing…
                  </>
                ) : (
                  <>
                    <Sparkles size={18} /> Confirm &amp; Proceed to Payment
                  </>
                )}
              </button>

              {policy ? (
                <p className="mt-4 text-center text-xs text-muted">
                  {policy.allow_client_cancel || policy.allow_client_reschedule
                    ? `Need a change? Signed-in clients can ${[policy.allow_client_reschedule && "reschedule", policy.allow_client_cancel && "cancel"].filter(Boolean).join(" or ")} online up to ${policy.change_notice_hours} hours before the session.`
                    : "Need a change? Contact Shane before your session."}
                </p>
              ) : null}
              {category === "spiritual" ? (
                <p className="mt-4 text-center text-xs text-muted">
                  By booking, you agree to our{" "}
                  <Link href="/ethics" className="text-signal hover:text-bright">
                    Code of Ethics
                  </Link>
                </p>
              ) : null}
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
