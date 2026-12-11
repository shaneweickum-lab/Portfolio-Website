import { Metadata } from "next";
import Link from "next/link";
import { Calendar, Cpu } from "lucide-react";
import { BookingForm } from "@/components/booking-form";
import { Reveal } from "@/components/magic/reveal";

import { WORKSHOP_ENABLED } from "@/lib/features";
type Wing = "spiritual" | "tech";

async function resolveWing(searchParams: Promise<{ [key: string]: string | string[] | undefined }>): Promise<Wing> {
  const raw = (await searchParams).wing;
  const value = Array.isArray(raw) ? raw[0] : raw;
  return WORKSHOP_ENABLED && (value === "tech" || value === "workshop") ? "tech" : "spiritual";
}

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}): Promise<Metadata> {
  if ((await resolveWing(searchParams)) === "tech") {
    return {
      title: "Book a Tutoring Session | ShaneWeickum.com",
      description: "Schedule an AI tutoring, lingo or build-along session.",
    };
  }
  return {
    title: "Book a Session | ShaneWeickum.com",
    description: "Schedule a divination reading, energy cleansing, or spiritual guidance session.",
  };
}

const TECH_STEPS = [
  { title: "Select a Session", body: "Choose the kind of tutoring that fits what you want to learn." },
  { title: "Choose Date & Time", body: "Browse available slots and select a time that works for you in your timezone." },
  { title: "Enter Your Information", body: "Provide your name, email, and a few notes on what you'd like to cover." },
  { title: "Pay via Cash App", body: "Open the Cash App link shown after booking and send the exact amount to hold your time." },
  { title: "Session Confirmed", body: "Once Shane verifies your payment, your session is confirmed." },
];

const TECH_PREPARATION = [
  "A goal or a few questions, even rough ones",
  "Any terms, tools or articles that have confused you",
  "A laptop with a modern browser (and your project, if it's a build-along)",
  "Nothing else. No prior technical knowledge needed unless you say otherwise",
];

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

export default async function AppointmentsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const wing = await resolveWing(searchParams);
  const tech = wing === "tech";
  const steps = tech ? TECH_STEPS : STEPS;
  const preparation = tech ? TECH_PREPARATION : PREPARATION;

  return (
    <div data-wing={tech ? "workshop" : undefined}>
      <div className="mx-auto max-w-4xl px-6 py-16 md:py-28">
        <header className="mb-14">
          <Reveal>
            <span className="eyebrow">
              {tech ? <Cpu size={14} /> : <Calendar size={14} />} {tech ? "Book Tutoring" : "Schedule Your Session"}
            </span>
          </Reveal>
          <Reveal delay={0.08}>
            <h1 className="mt-4 mb-6 font-display text-5xl font-semibold leading-[1.05] sm:text-6xl">
              {tech ? (
                <>
                  Book a <span className="text-gilded">Session</span>
                </>
              ) : (
                <>
                  Book an <span className="text-gilded">Appointment</span>
                </>
              )}
            </h1>
          </Reveal>
          <Reveal delay={0.16}>
            <p className="max-w-2xl text-xl text-muted">
              {tech
                ? "Choose a tutoring session, pick a time that suits you, and pay via Cash App to hold it."
                : "Choose a service, select your preferred date and time, and proceed to payment via Cash App."}
            </p>
          </Reveal>
          <Reveal delay={0.24}>
            {tech ? (
              <p className="mt-6 text-sm text-muted">
                Looking for a reading or cleansing?{" "}
                <Link href="/appointments" className="text-signal underline-offset-4 hover:text-bright hover:underline">
                  Book on the spiritual side →
                </Link>
              </p>
            ) : WORKSHOP_ENABLED ? (
              <p className="mt-6 text-sm text-muted">
                Looking for AI tutoring?{" "}
                <Link href="/workshop" className="text-signal underline-offset-4 hover:text-bright hover:underline">
                  Visit The Workshop →
                </Link>
              </p>
            ) : null}
          </Reveal>
        </header>

        <BookingForm category={tech ? "tech" : "spiritual"} />

        <div className="mt-20 space-y-14 border-t border-signal/15 pt-16">
          <Reveal>
            <h3 className="mb-6 font-display text-3xl font-semibold text-foreground">How It Works</h3>
            <ol className="space-y-5 text-muted">
              {steps.map((s, i) => (
                <li key={s.title} className="flex gap-4">
                  <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full border border-signal/40 bg-signal/10 font-display text-lg font-semibold text-bright shadow-[0_0_18px_-4px_rgb(var(--signal-rgb)/0.6)]">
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
            <p className="mb-4 text-muted">{tech ? "To get the most from your session, it helps to bring:" : "To get the most from your session, please come with:"}</p>
            <ul className="space-y-3 text-muted">
              {preparation.map((p) => (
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
