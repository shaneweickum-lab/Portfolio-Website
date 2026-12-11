"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BookOpen, CalendarDays, Moon, PenLine, Sparkles } from "lucide-react";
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
  type ClientInfo,
  type JournalEntry,
} from "@/components/client/api";

interface Data {
  client: ClientInfo;
  verified: boolean;
  appointments: ClientAppointment[];
  needsVerification: boolean;
  journalCount: number;
  loadedAt: number;
}

export default function DashboardPage() {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [me, appts, journal] = await Promise.all([
          api<{ client: ClientInfo; verified: boolean }>("/api/auth/me"),
          api<{ appointments: ClientAppointment[]; needsVerification: boolean }>("/api/client/appointments"),
          api<JournalEntry[]>("/api/client/journal"),
        ]);
        if (!cancelled)
          setData({
            client: me.client,
            verified: me.verified,
            appointments: appts.appointments,
            needsVerification: appts.needsVerification,
            journalCount: journal.length,
            loadedAt: Date.now(),
          });
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Failed to load your sanctuary");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (error) return <ErrorNote message={error} />;
  if (!data) return <PageSkeleton />;

  const now = data.loadedAt;
  const upcoming = data.appointments
    .filter((a) => new Date(a.scheduled_at).getTime() > now && a.status !== "cancelled")
    .sort((a, b) => +new Date(a.scheduled_at) - +new Date(b.scheduled_at));
  const completed = data.appointments.filter((a) => a.status === "completed").length;
  const next = upcoming[0];
  const firstName = data.client.name.split(" ")[0];

  const stats = [
    { label: "Upcoming sessions", value: upcoming.length, href: "/client/appointments", Icon: CalendarDays },
    { label: "Readings received", value: completed, href: "/client/readings", Icon: Moon },
    { label: "Journal entries", value: data.journalCount, href: "/client/journal", Icon: BookOpen },
  ];

  return (
    <div>
      <PageHeader eyebrow="Your sanctuary" title={`Welcome, ${firstName}`} subtitle="A quiet space for your sessions, readings and reflections." />

      {(!data.verified || data.needsVerification) && <VerificationBanner />}

      <div className="grid gap-4 sm:grid-cols-3">
        {stats.map(({ label, value, href, Icon }, i) => (
          <Reveal key={label} delay={i * 0.08}>
            <Link href={href} className="arcane-card block p-6">
              <Icon size={20} className="mb-4 text-signal" aria-hidden />
              <p className="font-display text-5xl font-semibold text-bright">{value}</p>
              <p className="mt-1 text-sm text-muted">{label}</p>
            </Link>
          </Reveal>
        ))}
      </div>

      <Reveal delay={0.1} className="mt-8">
        <section className="arcane-card static p-6 sm:p-8">
          <p className="eyebrow mb-3">✦ Next session</p>
          {next ? (
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 className="font-display text-3xl font-semibold text-foreground">{serviceName(next)}</h2>
                <p className="mt-2 text-muted">{formatWhen(next.scheduled_at, next.timezone)}</p>
                <p className="text-sm text-faint">
                  {next.duration_minutes} minutes &middot; {next.timezone}
                </p>
              </div>
              <span className={`badge ${STATUS_BADGE[next.status]}`}>{STATUS_LABEL[next.status]}</span>
            </div>
          ) : (
            <div>
              <p className="text-muted">Nothing on the horizon yet. When you&apos;re ready, a session is a few taps away.</p>
              <Link href="/appointments" className="btn-gold mt-5">
                <Sparkles size={16} aria-hidden /> Book a session
              </Link>
            </div>
          )}
        </section>
      </Reveal>

      <Reveal delay={0.15} className="mt-8">
        <div className="divider-ornate mb-6" aria-hidden>
          <span>✦</span>
        </div>
        <div className="flex flex-wrap justify-center gap-3">
          <Link href="/appointments" className="btn-ghost">
            <CalendarDays size={16} aria-hidden /> Book a session
          </Link>
          <Link href="/client/journal/new" className="btn-gold">
            <PenLine size={16} aria-hidden /> Write in your journal
          </Link>
        </div>
      </Reveal>
    </div>
  );
}
