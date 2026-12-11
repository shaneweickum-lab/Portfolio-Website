"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Reveal } from "@/components/magic/reveal";
import { PageSkeleton } from "@/components/client/skeleton";
import { ErrorNote, PageHeader } from "@/components/client/page-header";
import { VerificationBanner } from "@/components/client/verification-banner";
import {
  api,
  formatWhen,
  serviceName,
  STATUS_BADGE,
  STATUS_LABEL,
  type ClientAppointment,
} from "@/components/client/api";

function AppointmentCard({ a, index, upcoming = false }: { a: ClientAppointment; index: number; upcoming?: boolean }) {
  return (
    <Reveal delay={Math.min(index, 5) * 0.06}>
      <article className="arcane-card static p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="font-display text-2xl font-semibold text-foreground">{serviceName(a)}</h3>
            <p className="mt-1 text-sm text-muted">{formatWhen(a.scheduled_at, a.timezone)}</p>
            <p className="text-xs text-faint">
              {a.duration_minutes} minutes &middot; {a.timezone}
            </p>
          </div>
          <div className="text-right">
            <span className={`badge ${STATUS_BADGE[a.status]}`}>{STATUS_LABEL[a.status]}</span>
            <p className="mt-2 font-display text-2xl text-signal">${Number(a.amount_usd).toFixed(2)}</p>
          </div>
        </div>
        {upcoming && (a.status === "pending_payment" || a.status === "confirmed") && (
          <a href={`/api/client/appointments/${a.id}/calendar`} className="btn-ghost btn-sm mt-4 inline-flex">
            Add to calendar
          </a>
        )}
        {a.status === "pending_payment" && (
          <p className="mt-4 rounded-lg border border-signal/20 bg-signal/5 px-3 py-2 text-xs text-muted">
            Your time is held once your Cash App payment is received and confirmed by Shane.
          </p>
        )}
      </article>
    </Reveal>
  );
}

export default function ClientAppointmentsPage() {
  const [appointments, setAppointments] = useState<ClientAppointment[] | null>(null);
  const [needsVerification, setNeedsVerification] = useState(false);
  const [loadedAt, setLoadedAt] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    api<{ appointments: ClientAppointment[]; needsVerification: boolean }>("/api/client/appointments")
      .then((d) => {
        if (cancelled) return;
        setAppointments(d.appointments);
        setLoadedAt(Date.now());
        setNeedsVerification(d.needsVerification);
      })
      .catch((e) => !cancelled && setError(e instanceof Error ? e.message : "Failed to load appointments"));
    return () => {
      cancelled = true;
    };
  }, []);

  if (error) return <ErrorNote message={error} />;
  if (!appointments) return <PageSkeleton />;

  const now = loadedAt;
  const upcoming = appointments
    .filter((a) => new Date(a.scheduled_at).getTime() > now && a.status !== "cancelled" && a.status !== "completed")
    .sort((a, b) => +new Date(a.scheduled_at) - +new Date(b.scheduled_at));
  const past = appointments.filter((a) => !upcoming.includes(a));

  return (
    <div>
      <PageHeader eyebrow="Sessions" title="Your appointments" subtitle="Everything you've booked with Shane, in one place." />
      {needsVerification && <VerificationBanner />}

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
              <h2 className="eyebrow mb-4">✦ Upcoming</h2>
              <div className="space-y-4">
                {upcoming.map((a, i) => (
                  <AppointmentCard key={a.id} a={a} index={i} upcoming />
                ))}
              </div>
            </section>
          )}
          {past.length > 0 && (
            <section>
              <h2 className="eyebrow mb-4">✦ Past &amp; closed</h2>
              <div className="space-y-4">
                {past.map((a, i) => (
                  <AppointmentCard key={a.id} a={a} index={i} />
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      <p className="mt-10 text-center text-sm text-muted">
        Need to reschedule or cancel? Please contact Shane with at least 24 hours&apos; notice.
      </p>
    </div>
  );
}
