import { Metadata } from "next";
import Link from "next/link";
import { Calendar, Cpu } from "lucide-react";
import { BookingForm } from "@/components/booking-form";
import { Reveal } from "@/components/magic/reveal";
import { TarotSessions, TAROT_SESSIONS } from "@/components/tarot-sessions";
import { loadBookableNames, loadServiceTerms } from "@/lib/services";

import { WORKSHOP_ENABLED } from "@/lib/features";
type Wing = "spiritual" | "tech";

async function resolvePreselect(searchParams: Promise<{ [key: string]: string | string[] | undefined }>): Promise<string | undefined> {
  const raw = (await searchParams).service;
  const v = Array.isArray(raw) ? raw[0] : raw;
  return v && v.length <= 120 ? v : undefined;
}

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
      title: "Book a Tutoring Session",
      description: "Schedule an AI tutoring, lingo or build-along session.",
    };
  }
  return {
    title: "Reserve a Session",
    description: "Reserve a private divination reading, energy cleansing or numerology session.",
  };
}

const TECH_STEPS = [
  { title: "Select a Session", body: "Choose the kind of tutoring that fits what you want to learn." },
  { title: "Choose Date & Time", body: "Select from the available times, shown in your own timezone." },
  { title: "Enter Your Information", body: "Provide your name, email, and a few notes on what you'd like to cover." },
  { title: "Pay via Cash App", body: "After you reserve, a Cash App link appears. Send the exact amount to hold your time." },
  { title: "Session Confirmed", body: "Once your payment is received, your session is confirmed." },
];

const TECH_PREPARATION = [
  "A goal or a few questions, even rough ones",
  "Any terms, tools or articles that have confused you",
  "A laptop with a modern browser (and your project, if it's a build-along)",
  "Nothing else. No prior technical knowledge needed unless you say otherwise",
];

const STEPS = [
  { title: "Select a Service", body: "Choose a reading, a ceremony or a signature session." },
  { title: "Choose Date & Time", body: "Select from the available times, shown in your own timezone." },
  { title: "Enter Your Information", body: "Share your name, your email and anything you would like me to know beforehand." },
  { title: "Pay via Cash App", body: "After you reserve, a Cash App link appears. Send the exact amount to hold your time." },
  { title: "Session Confirmed", body: "Once your payment is received, your session is confirmed." },
];

const PREPARATION = [
  "An open mind",
  "A question, or an area of life you wish to reflect on (optional)",
  "A willingness to work with symbol and metaphor",
  "Trust in your own judgement",
];

export default async function AppointmentsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const wing = await resolveWing(searchParams);
  const preselect = await resolvePreselect(searchParams);
  const tech = wing === "tech";
  const steps = tech ? TECH_STEPS : STEPS;
  const preparation = tech ? TECH_PREPARATION : PREPARATION;
  const [bookable, terms] = tech ? [new Set<string>(), new Map()] : await Promise.all([loadBookableNames(), loadServiceTerms(TAROT_SESSIONS.map((t) => t.title))]);

  return (
    <div data-wing={tech ? "workshop" : undefined}>
      <div className="mx-auto max-w-4xl px-6 py-16 md:py-28">
        <header className="mb-14">
          <Reveal>
            <span className="eyebrow">
              {tech ? <Cpu size={14} /> : <Calendar size={14} />} {tech ? "Book Tutoring" : "By appointment"}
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
                  Reserve a <span className="text-gilded">Session</span>
                </>
              )}
            </h1>
          </Reveal>
          <Reveal delay={0.16}>
            <p className="max-w-2xl text-xl text-muted">
              {tech
                ? "Choose a tutoring session, pick a time that suits you, and pay via Cash App to hold it."
                : "Choose a service and a time that suits you. Payment is made through Cash App to hold your session."}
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
                  Visit the School of Technology →
                </Link>
              </p>
            ) : null}
          </Reveal>
        </header>

        {tech ? null : <TarotSessions bookable={bookable} terms={terms} href="/appointments" />}

        <div id="book" className="scroll-mt-24">
          <BookingForm key={preselect ?? ""} category={tech ? "tech" : "spiritual"} preselect={tech ? undefined : preselect} />
        </div>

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
            <p className="mb-4 text-muted">{tech ? "To get the most from your session, it helps to bring:" : "To make the most of our time, bring:"}</p>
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
                  You may reschedule up to 24 hours before your session. To cancel for a full refund, please email Shane at least 24 hours in advance.
                </p>
              </div>
              <div className="arcane-card static p-7">
                <h3 className="mb-3 font-display text-2xl font-semibold text-foreground">Questions?</h3>
                <p className="text-muted">
                  If you have a question, or would prefer to speak about your session before confirming, you are welcome to email Shane directly.
                </p>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </div>
  );
}
