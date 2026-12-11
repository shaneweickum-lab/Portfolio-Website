"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Check, CheckCircle2, Clock, Copy, Loader2, Sparkles } from "lucide-react";
import { sparkleBurst } from "@/lib/magic-events";

interface Service {
  id: string;
  name: string;
  description: string;
  duration_minutes: number;
  price_usd: number;
  coming_soon?: boolean;
}

interface TimeSlot {
  time: string;
  display: string;
}

interface Booking {
  id: string;
  scheduled_at: string;
  amount_usd: number;
  paymentUrl: string;
}

type Step = "service" | "date-time" | "details" | "confirm";

const STEPS: { key: Step; label: string }[] = [
  { key: "service", label: "Service" },
  { key: "date-time", label: "Time" },
  { key: "details", label: "Details" },
  { key: "confirm", label: "Confirm" },
];

const EASE = [0.22, 1, 0.36, 1] as const;

function localISODate(d = new Date()) {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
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

export function BookingForm({ category = "spiritual" }: { category?: "spiritual" | "tech" }) {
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
  const [selectedDate, setSelectedDate] = useState("");
  const [selectedTime, setSelectedTime] = useState("");
  const [timezone, setTimezone] = useState(() => Intl.DateTimeFormat().resolvedOptions().timeZone);
  const [availableSlots, setAvailableSlots] = useState<TimeSlot[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [clientName, setClientName] = useState("");
  const [clientEmail, setClientEmail] = useState("");
  const [clientNotes, setClientNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [booking, setBooking] = useState<Booking | null>(null);
  const [copied, setCopied] = useState(false);

  const slotsRequest = useRef(0);

  const timezones = useMemo(() => {
    let list: string[] = [];
    try {
      list = (Intl as unknown as { supportedValuesOf?: (k: string) => string[] }).supportedValuesOf?.("timeZone") ?? [];
    } catch {
      list = [];
    }
    return list.includes(timezone) ? list : [timezone, ...list];
  }, [timezone]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/api/services?category=${category}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed");
        if (!cancelled) setServices([...(data.services || [])].sort((a: Service, b: Service) => Number(!!a.coming_soon) - Number(!!b.coming_soon)));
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
  }, [category]);

  const loadSlots = useCallback(async (serviceId: string, date: string, tz: string) => {
    const request = ++slotsRequest.current;
    setSlotsLoading(true);
    setAvailableSlots([]);
    try {
      const res = await fetch("/api/appointments/availability", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ service_id: serviceId, date, timezone: tz }),
      });
      const data = await res.json();
      if (request === slotsRequest.current) setAvailableSlots(res.ok ? data.slots || [] : []);
    } catch (err) {
      console.error("Failed to fetch availability:", err);
      if (request === slotsRequest.current) setAvailableSlots([]);
    } finally {
      if (request === slotsRequest.current) setSlotsLoading(false);
    }
  }, []);

  const go = (next: Step) => {
    const from = STEPS.findIndex((s) => s.key === step);
    const to = STEPS.findIndex((s) => s.key === next);
    setDirection(to >= from ? 1 : -1);
    setError("");
    setStep(next);
  };

  const handleServiceSelect = (service: Service) => {
    setSelectedService(service);
    setSelectedTime("");
    if (selectedDate) loadSlots(service.id, selectedDate, timezone);
    go("date-time");
  };

  const handleDateChange = (date: string) => {
    setSelectedDate(date);
    setSelectedTime("");
    if (date && selectedService) loadSlots(selectedService.id, date, timezone);
    else setAvailableSlots([]);
  };

  const handleTimezoneChange = (tz: string) => {
    setTimezone(tz);
    setSelectedTime("");
    if (selectedDate && selectedService) loadSlots(selectedService.id, selectedDate, tz);
  };

  const handleDateTimeConfirm = () => {
    if (!selectedDate || !selectedTime) {
      setError("Please select both date and time");
      return;
    }
    go("details");
  };

  const handleDetailsConfirm = () => {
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
          scheduled_at: selectedTime,
          timezone,
          client_name: clientName.trim(),
          client_email: clientEmail.trim(),
          client_notes: clientNotes,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Failed to create appointment");
        if (res.status === 409) {
          setSelectedTime("");
          loadSlots(selectedService.id, selectedDate, timezone);
          setDirection(-1);
          setStep("date-time");
        }
        return;
      }

      setBooking({
        id: data.appointment.id,
        scheduled_at: data.appointment.scheduled_at,
        amount_usd: Number(data.appointment.amount_usd),
        paymentUrl: data.payment_url,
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
            {cashTag && <p className="mt-2 text-sm text-muted">Cash App: {cashTag}</p>}
            <a href={booking.paymentUrl} target="_blank" rel="noopener noreferrer" className="btn-gold mt-6 w-full sm:w-auto">
              <Sparkles size={16} /> Open in Cash App
            </a>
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

          <p className="relative text-sm text-muted">
            Once Shane verifies your payment, your session is confirmed. Questions? Email Shane and include your reference.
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
    <div className="mx-auto max-w-2xl">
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
                    : (category === "tech" ? "Tutoring sessions open for booking soon. Please check back shortly." : "No services are available to book right now. Please check back soon.")}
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
              <p className="mb-6 text-sm text-muted">{selectedService.name}</p>

              <div className="space-y-6">
                <div>
                  <label htmlFor="bf-tz" className="label">Timezone</label>
                  <select id="bf-tz" value={timezone} onChange={(e) => handleTimezoneChange(e.target.value)} className="field">
                    {timezones.map((tz) => (
                      <option key={tz} value={tz}>{tz.replace(/_/g, " ")}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="bf-date" className="label">Date</label>
                  <input
                    id="bf-date"
                    type="date"
                    value={selectedDate}
                    onChange={(e) => handleDateChange(e.target.value)}
                    min={localISODate()}
                    className="field"
                    style={{ colorScheme: "dark" }}
                  />
                </div>

                {selectedDate && (
                  <div>
                    <span className="label">Time</span>
                    {slotsLoading ? (
                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3" aria-busy>
                        {Array.from({ length: 6 }, (_, i) => (
                          <div key={i} className="h-12 animate-pulse rounded-xl border border-border bg-surface/60" />
                        ))}
                      </div>
                    ) : availableSlots.length > 0 ? (
                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                        {availableSlots.map((slot, i) => {
                          const selected = selectedTime === slot.time;
                          return (
                            <motion.button
                              key={slot.time}
                              type="button"
                              onClick={() => setSelectedTime(slot.time)}
                              aria-pressed={selected}
                              initial={reduce ? false : { opacity: 0, y: 8 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ delay: i * 0.04, duration: 0.35, ease: EASE }}
                              className={`rounded-xl border p-3 text-sm font-medium transition-all duration-300 ${
                                selected
                                  ? "border-signal bg-signal/15 text-bright shadow-[0_0_24px_-4px_rgb(var(--signal-rgb)/0.75)]"
                                  : "border-border bg-surface/60 text-foreground hover:border-signal/50 hover:bg-signal/5"
                              }`}
                            >
                              {slot.display}
                            </motion.button>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="text-sm text-muted">No available times for this date. Please choose another.</p>
                    )}
                  </div>
                )}

                <button type="button" onClick={handleDateTimeConfirm} disabled={!selectedDate || !selectedTime} className="btn-gold w-full">
                  Continue
                </button>
              </div>
            </div>
          )}

          {/* Step 3: Details */}
          {step === "details" && selectedService && (
            <div>
              <button type="button" onClick={() => go("date-time")} className="btn-ghost btn-sm mb-6">
                ← Back
              </button>
              <h2 className="mb-6 font-display text-3xl font-semibold text-foreground">Your Information</h2>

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
                  <p className="font-display text-xl font-semibold text-foreground">{formatWhen(selectedTime, timezone)}</p>
                  <p className="mt-1 text-sm text-muted">{timezone.replace(/_/g, " ")}</p>
                </div>
                <div>
                  <p className="label">Duration</p>
                  <p className="text-foreground">{selectedService.duration_minutes} minutes</p>
                </div>
                <div className="border-t border-signal/15 pt-6">
                  <p className="label">Amount due</p>
                  <p className="font-display text-4xl font-semibold text-bright">${money(selectedService.price_usd)}</p>
                </div>
              </div>

              <div className="mb-6 rounded-xl border border-signal/25 bg-signal/[0.05] p-5 text-sm">
                <p className="mb-1 font-medium text-foreground">Payment method: Cash App</p>
                <p className="text-muted">
                  After you confirm, you&apos;ll get a Cash App link with the amount filled in. Your time is held once you book and confirmed when Shane verifies payment.
                </p>
              </div>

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
