import { Metadata } from "next";
import { Calendar } from "lucide-react";
import { BookingForm } from "@/components/booking-form";
import { Reveal } from "@/components/magic/reveal";

export const metadata: Metadata = {
  title: "Book a Session | ShaneWeickum.com",
  description: "Schedule a divination reading, energy cleansing, or spiritual guidance session.",
};

const STEPS = [
  { title: "Select a Service", body: "Choose from divination, energy cleansing, or our signature combined experiences." },
  { title: "Choose Date & Time", body: "Browse available slots and select a time that works for you in your timezone." },
  { title: "Enter Your Information", body: "Provide your name, email, and any notes relevant to your session." },
  { title: "Pay via Cash App", body: "Open the Cash App link shown after booking and send the exact amount to hold your time." },
  { title: "Session Confirmed", body: "Once Shane verifies your payment, your session is confirmed." },
];

const PREPARATION = [
  "An open mind and genuine curiosity",
  "A specific question or area of reflection (optional but helpful)",
  "Willingness to explore symbolism and metaphor",
  "Trust in your own intuition and wisdom",
];

export default function AppointmentsPage() {
  return (
    <div>
      <div className="mx-auto max-w-4xl px-6 py-16 md:py-28">
        <header className="mb-14">
          <Reveal>
            <span className="eyebrow">
              <Calendar size={14} /> Schedule Your Session
            </span>
          </Reveal>
          <Reveal delay={0.08}>
            <h1 className="mt-4 mb-6 font-display text-5xl font-semibold leading-[1.05] sm:text-6xl">
              Book an <span className="text-gilded">Appointment</span>
            </h1>
          </Reveal>
          <Reveal delay={0.16}>
            <p className="max-w-2xl text-xl text-muted">
              Choose a service, select your preferred date and time, and proceed to payment via Cash App.
            </p>
          </Reveal>
        </header>

        <BookingForm />

        <div className="mt-20 space-y-14 border-t border-signal/15 pt-16">
          <Reveal>
            <h3 className="mb-6 font-display text-3xl font-semibold text-foreground">How It Works</h3>
            <ol className="space-y-5 text-muted">
              {STEPS.map((s, i) => (
                <li key={s.title} className="flex gap-4">
                  <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full border border-signal/40 bg-signal/10 font-display text-lg font-semibold text-bright shadow-[0_0_18px_-4px_rgba(197,163,99,0.6)]">
                    {i + 1}
                  </span>
                  <div>
                    <p className="mb-1 font-medium text-foreground">{s.title}</p>
                    <p>{s.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </Reveal>

          <Reveal>
            <h3 className="mb-4 font-display text-3xl font-semibold text-foreground">Preparation</h3>
            <p className="mb-4 text-muted">To get the most from your session, please come with:</p>
            <ul className="space-y-3 text-muted">
              {PREPARATION.map((p) => (
                <li key={p} className="flex gap-3">
                  <span className="flex-shrink-0 text-signal">✦</span>
                  <span>{p}</span>
                </li>
              ))}
            </ul>
          </Reveal>

          <Reveal>
            <div className="grid gap-6 md:grid-cols-2">
              <div className="arcane-card static p-7">
                <h3 className="mb-3 font-display text-2xl font-semibold text-foreground">Cancellation & Rescheduling</h3>
                <p className="text-muted">
                  You can reschedule up to 24 hours before your appointment. For cancellations, please email Shane directly with at least 24 hours notice for a full refund.
                </p>
              </div>
              <div className="arcane-card static p-7">
                <h3 className="mb-3 font-display text-2xl font-semibold text-foreground">Questions?</h3>
                <p className="text-muted">
                  If you have any questions about booking or would prefer to discuss your session needs before confirming, feel free to email Shane directly.
                </p>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </div>
  );
}
