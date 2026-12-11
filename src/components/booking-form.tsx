"use client";

import { useState, useEffect } from "react";
import { Calendar, Clock, Mail, User, FileText, CheckCircle, Loader } from "lucide-react";
import Link from "next/link";

interface Service {
  id: string;
  name: string;
  description: string;
  duration_minutes: number;
  price_usd: number;
}

interface TimeSlot {
  time: string;
  display: string;
}

type Step = "service" | "date-time" | "details" | "confirm";

export function BookingForm() {
  const [step, setStep] = useState<Step>("service");
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Form state
  const [selectedService, setSelectedService] = useState<Service | null>(null);
  const [selectedDate, setSelectedDate] = useState("");
  const [selectedTime, setSelectedTime] = useState("");
  const [timezone, setTimezone] = useState(
    Intl.DateTimeFormat().resolvedOptions().timeZone
  );
  const [availableSlots, setAvailableSlots] = useState<TimeSlot[]>([]);
  const [clientName, setClientName] = useState("");
  const [clientEmail, setClientEmail] = useState("");
  const [clientNotes, setClientNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [appointmentId, setAppointmentId] = useState("");
  const [paymentUrl, setPaymentUrl] = useState("");

  // Fetch services on mount
  useEffect(() => {
    const fetchServices = async () => {
      try {
        const res = await fetch("/api/services");
        const data = await res.json();
        setServices(data.services || []);
      } catch (err) {
        setError("Failed to load services");
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchServices();
  }, []);

  // Fetch availability when date changes
  useEffect(() => {
    if (selectedDate && selectedService) {
      fetchAvailability();
    }
  }, [selectedDate, selectedService]);

  const fetchAvailability = async () => {
    if (!selectedService || !selectedDate) return;

    try {
      const res = await fetch("/api/appointments/availability", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          service_id: selectedService.id,
          date: selectedDate,
          timezone,
        }),
      });

      const data = await res.json();
      setAvailableSlots(data.slots || []);
      setSelectedTime(""); // Reset time selection
    } catch (err) {
      console.error("Failed to fetch availability:", err);
    }
  };

  const handleServiceSelect = (service: Service) => {
    setSelectedService(service);
    setStep("date-time");
  };

  const handleDateTimeConfirm = () => {
    if (!selectedDate || !selectedTime) {
      setError("Please select both date and time");
      return;
    }
    setError("");
    setStep("details");
  };

  const handleDetailsConfirm = () => {
    if (!clientName || !clientEmail) {
      setError("Please enter your name and email");
      return;
    }
    setError("");
    setStep("confirm");
  };

  const handleSubmitBooking = async () => {
    setSubmitting(true);
    setError("");

    try {
      const res = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          service_id: selectedService?.id,
          scheduled_at: selectedTime,
          timezone,
          client_name: clientName,
          client_email: clientEmail,
          client_notes: clientNotes,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Failed to create appointment");
        setSubmitting(false);
        return;
      }

      setAppointmentId(data.appointment.id);
      setPaymentUrl(data.payment_url);
      setStep("confirm");
    } catch (err) {
      setError("Failed to create appointment");
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-12">
        <Loader className="animate-spin text-accent-signal" size={32} />
      </div>
    );
  }

  // Success screen
  if (appointmentId) {
    return (
      <div className="max-w-2xl mx-auto">
        <div className="rounded-lg border border-accent-signal/20 bg-surface p-12 text-center">
          <CheckCircle className="mx-auto mb-6 text-accent-signal" size={64} />

          <h2 className="mb-4 font-display text-3xl font-bold text-foreground">
            Appointment Requested!
          </h2>

          <p className="text-muted text-lg mb-8">
            A confirmation email with payment instructions has been sent to{" "}
            <strong>{clientEmail}</strong>
          </p>

          <div className="rounded-lg bg-accent-signal/10 p-8 mb-8">
            <p className="text-muted text-sm mb-4">📱 Scan to Pay</p>
            <p className="text-muted text-sm mb-4">Cash App: {process.env.NEXT_PUBLIC_CASH_APP_TAG}</p>
            <p className="font-display text-3xl font-bold text-accent-signal">
              ${selectedService?.price_usd}
            </p>
            <p className="text-muted text-sm mt-4">
              <a
                href={paymentUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-accent-signal hover:text-accent-signal/80 transition-colors"
              >
                Open in Cash App →
              </a>
            </p>
          </div>

          <div className="text-left space-y-4 mb-8 max-w-md mx-auto">
            <div>
              <p className="text-sm text-muted mb-1">Service</p>
              <p className="text-foreground font-medium">{selectedService?.name}</p>
            </div>
            <div>
              <p className="text-sm text-muted mb-1">Date & Time</p>
              <p className="text-foreground font-medium">
                {new Date(selectedTime).toLocaleString("en-US", {
                  weekday: "long",
                  month: "long",
                  day: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                  timeZone: timezone,
                })}
              </p>
            </div>
            <div>
              <p className="text-sm text-muted mb-1">Appointment ID</p>
              <p className="text-foreground font-mono text-sm">{appointmentId}</p>
            </div>
          </div>

          <div className="text-sm text-muted space-y-2">
            <p>Once payment is confirmed, you&apos;ll receive a final confirmation email.</p>
            <p>Questions? Reply to your confirmation email or contact Shane directly.</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto">
      {error && (
        <div className="mb-6 rounded-lg border border-red-500/20 bg-red-500/5 p-4 text-sm text-red-400">
          {error}
        </div>
      )}

      {/* Step 1: Service Selection */}
      {step === "service" && (
        <div>
          <h2 className="mb-6 font-display text-2xl font-bold text-foreground">
            Choose a Service
          </h2>
          <div className="grid gap-4">
            {services.map((service) => (
              <button
                key={service.id}
                onClick={() => handleServiceSelect(service)}
                className="rounded-lg border border-accent-signal/20 bg-surface p-6 text-left hover:border-accent-signal/40 transition-colors"
              >
                <div className="flex justify-between items-start mb-2">
                  <h3 className="font-display text-lg font-bold text-foreground">
                    {service.name}
                  </h3>
                  <span className="text-accent-signal font-bold text-lg">
                    ${service.price_usd}
                  </span>
                </div>
                <p className="text-muted text-sm mb-3">{service.description}</p>
                <div className="flex gap-4 text-xs text-muted">
                  <span className="flex items-center gap-1">
                    <Clock size={14} /> {service.duration_minutes} min
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Step 2: Date & Time */}
      {step === "date-time" && selectedService && (
        <div>
          <button
            onClick={() => setStep("service")}
            className="text-sm text-accent-signal hover:text-accent-signal/80 mb-6"
          >
            ← Back to services
          </button>

          <h2 className="mb-6 font-display text-2xl font-bold text-foreground">
            Select Date & Time
          </h2>

          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                Timezone
              </label>
              <select
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                className="w-full rounded-lg border border-border bg-surface px-4 py-2 text-foreground"
              >
                <option value={timezone}>{timezone}</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                Date
              </label>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                min={new Date().toISOString().split("T")[0]}
                className="w-full rounded-lg border border-border bg-surface px-4 py-2 text-foreground"
              />
            </div>

            {availableSlots.length > 0 && (
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  Time
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {availableSlots.map((slot) => (
                    <button
                      key={slot.time}
                      onClick={() => setSelectedTime(slot.time)}
                      className={`rounded-lg border p-3 text-sm font-medium transition-colors ${
                        selectedTime === slot.time
                          ? "border-accent-signal bg-accent-signal/10 text-accent-signal"
                          : "border-border bg-surface text-foreground hover:border-accent-signal/40"
                      }`}
                    >
                      {slot.display}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {selectedDate && availableSlots.length === 0 && (
              <p className="text-sm text-muted">
                No available times for this date. Please choose another.
              </p>
            )}

            <button
              onClick={handleDateTimeConfirm}
              disabled={!selectedDate || !selectedTime}
              className="w-full rounded-lg bg-accent-signal px-6 py-3 font-medium text-onaccent transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              Continue
            </button>
          </div>
        </div>
      )}

      {/* Step 3: Details */}
      {step === "details" && selectedService && (
        <div>
          <button
            onClick={() => setStep("date-time")}
            className="text-sm text-accent-signal hover:text-accent-signal/80 mb-6"
          >
            ← Back
          </button>

          <h2 className="mb-6 font-display text-2xl font-bold text-foreground">
            Your Information
          </h2>

          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                Name
              </label>
              <input
                type="text"
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                placeholder="Your name"
                className="w-full rounded-lg border border-border bg-surface px-4 py-2 text-foreground placeholder-muted"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                Email
              </label>
              <input
                type="email"
                value={clientEmail}
                onChange={(e) => setClientEmail(e.target.value)}
                placeholder="your@email.com"
                className="w-full rounded-lg border border-border bg-surface px-4 py-2 text-foreground placeholder-muted"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                Notes (Optional)
              </label>
              <textarea
                value={clientNotes}
                onChange={(e) => setClientNotes(e.target.value)}
                placeholder="Any questions or additional context for your session"
                rows={4}
                className="w-full rounded-lg border border-border bg-surface px-4 py-2 text-foreground placeholder-muted"
              />
            </div>

            <button
              onClick={handleDetailsConfirm}
              className="w-full rounded-lg bg-accent-signal px-6 py-3 font-medium text-onaccent transition-opacity hover:opacity-90"
            >
              Review Booking
            </button>
          </div>
        </div>
      )}

      {/* Step 4: Confirm */}
      {step === "confirm" && selectedService && (
        <div>
          <button
            onClick={() => setStep("details")}
            className="text-sm text-accent-signal hover:text-accent-signal/80 mb-6"
          >
            ← Back
          </button>

          <h2 className="mb-6 font-display text-2xl font-bold text-foreground">
            Confirm Your Booking
          </h2>

          <div className="rounded-lg border border-border bg-surface-muted p-8 space-y-6 mb-8">
            <div>
              <p className="text-sm text-muted mb-1">Service</p>
              <p className="font-display text-lg font-bold text-foreground">
                {selectedService.name}
              </p>
            </div>

            <div>
              <p className="text-sm text-muted mb-1">Date & Time</p>
              <p className="font-display text-lg font-bold text-foreground">
                {new Date(selectedTime).toLocaleString("en-US", {
                  weekday: "long",
                  month: "long",
                  day: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                  timeZone: timezone,
                })}
              </p>
            </div>

            <div>
              <p className="text-sm text-muted mb-1">Duration</p>
              <p className="text-foreground">{selectedService.duration_minutes} minutes</p>
            </div>

            <div className="pt-6 border-t border-border">
              <p className="text-sm text-muted mb-1">Amount Due</p>
              <p className="font-display text-3xl font-bold text-accent-signal">
                ${selectedService.price_usd}
              </p>
            </div>
          </div>

          <div className="rounded-lg border border-accent-signal/20 bg-accent-signal/5 p-6 mb-8">
            <p className="text-sm text-muted mb-4">
              💳 <strong>Payment Method:</strong> Cash App
            </p>
            <p className="text-sm text-foreground">
              After confirming, you&apos;ll receive an email with a QR code to pay via Cash App.
            </p>
          </div>

          <button
            onClick={handleSubmitBooking}
            disabled={submitting}
            className="w-full rounded-lg bg-accent-signal px-6 py-3 font-medium text-onaccent transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {submitting ? "Processing..." : "Confirm & Proceed to Payment"}
          </button>

          <p className="text-xs text-muted text-center mt-4">
            By booking, you agree to our{" "}
            <Link href="/ethics" className="text-accent-signal hover:text-accent-signal/80">
              Code of Ethics
            </Link>
          </p>
        </div>
      )}
    </div>
  );
}
