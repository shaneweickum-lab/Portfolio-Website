"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Reveal } from "@/components/magic/reveal";
import { PageSkeleton } from "@/components/client/skeleton";
import { ErrorNote, PageHeader } from "@/components/client/page-header";
import { VerificationBanner } from "@/components/client/verification-banner";
import { api, formatDay, serviceName, type ClientAppointment } from "@/components/client/api";

export default function ReadingsPage() {
  const [appointments, setAppointments] = useState<ClientAppointment[] | null>(null);
  const [needsVerification, setNeedsVerification] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    api<{ appointments: ClientAppointment[]; needsVerification: boolean }>("/api/client/appointments")
      .then((d) => {
        if (cancelled) return;
        setAppointments(d.appointments);
        setNeedsVerification(d.needsVerification);
      })
      .catch((e) => !cancelled && setError(e instanceof Error ? e.message : "Failed to load readings"));
    return () => {
      cancelled = true;
    };
  }, []);

  if (error) return <ErrorNote message={error} />;
  if (!appointments) return <PageSkeleton />;

  const readings = appointments
    .filter((a) => a.status === "completed" && a.reading_summary?.trim())
    .sort((a, b) => +new Date(b.scheduled_at) - +new Date(a.scheduled_at));

  return (
    <div>
      <PageHeader eyebrow="Archive" title="Your readings" subtitle="Notes and reflections from each of your sessions." />
      {needsVerification && <VerificationBanner />}

      {readings.length === 0 ? (
        <div className="arcane-card static p-10 text-center">
          <p className="font-display text-2xl text-foreground">Your archive is waiting</p>
          <p className="mx-auto mt-2 max-w-sm text-sm text-muted">
            After a session, Shane&apos;s reading summary appears here for you to revisit.
          </p>
          <Link href="/appointments" className="btn-gold mt-6">
            Reserve a reading
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          {readings.map((r, i) => (
            <Reveal key={r.id} delay={Math.min(i, 4) * 0.06}>
              <article className="arcane-card static p-6 sm:p-8">
                <p className="eyebrow mb-2">{formatDay(r.scheduled_at)}</p>
                <h2 className="font-display text-3xl font-semibold text-foreground">{serviceName(r)}</h2>
                <div className="divider-ornate my-5" aria-hidden>
                  <span>✦</span>
                </div>
                <p className="whitespace-pre-wrap leading-relaxed text-foreground/90">{r.reading_summary}</p>
              </article>
            </Reveal>
          ))}
        </div>
      )}
    </div>
  );
}
