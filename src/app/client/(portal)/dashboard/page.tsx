"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BookOpen, CalendarDays, GraduationCap, MessageSquareHeart, Moon, PenLine, Sparkles, WandSparkles } from "lucide-react";
import { InstallCard } from "@/components/pwa/install-card";
import { NotificationsNudge } from "@/components/client/notifications-card";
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

const QUICK = [
  { href: "/client/studio", label: "Studio", hint: "Draw a reading", Icon: WandSparkles },
  { href: "/client/learning", label: "Learning", hint: "Your courses", Icon: GraduationCap },
  { href: "/client/journal/new", label: "Journal", hint: "Write tonight", Icon: PenLine },
  { href: "/appointments", label: "Book", hint: "Reserve time", Icon: Sparkles },
];

interface Data {
  client: ClientInfo;
  verified: boolean;
  appointments: ClientAppointment[];
  needsVerification: boolean;
  journalCount: number;
  reviewed: Set<string>;
  loadedAt: number;
}

export default function DashboardPage() {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [me, appts, journal, words] = await Promise.all([
          api<{ client: ClientInfo; verified: boolean }>("/api/auth/me"),
          api<{ appointments: ClientAppointment[]; needsVerification: boolean }>("/api/client/appointments"),
          api<JournalEntry[]>("/api/client/journal"),
          // Optional: the dashboard still loads if this fails.
          api<{ testimonials: { appointment_id: string | null }[] }>("/api/client/testimonials").catch(() => ({ testimonials: [] })),
        ]);
        if (!cancelled)
          setData({
            client: me.client,
            verified: me.verified,
            appointments: appts.appointments,
            needsVerification: appts.needsVerification,
            journalCount: journal.length,
            reviewed: new Set(words.testimonials.map((t) => t.appointment_id).filter((x): x is string => !!x)),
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
  // The most recent completed session (within ~2 months) they haven't written about yet.
  const toShare = data.appointments
    .filter((a) => a.status === "completed" && !data.reviewed.has(a.id) && now - new Date(a.scheduled_at).getTime() < 60 * 86_400_000)
    .sort((a, b) => +new Date(b.scheduled_at) - +new Date(a.scheduled_at))[0];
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

      <InstallCard />
      <NotificationsNudge />

      <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
        {stats.map(({ label, value, href, Icon }, i) => (
          <Reveal key={label} delay={i * 0.08}>
            <Link href={href} className="arcane-card press block h-full p-4 sm:p-6">
              <Icon size={18} className="mb-3 text-signal sm:mb-4" aria-hidden />
              <p className="font-display text-4xl font-semibold text-bright sm:text-5xl">{value}</p>
              <p className="mt-1 text-xs leading-snug text-muted sm:text-sm">{label}</p>
            </Link>
          </Reveal>
        ))}
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_16rem] lg:items-start">
        <div className="min-w-0">
      <Reveal delay={0.1} className="min-w-0">
        <section className="arcane-card static p-5 sm:p-8">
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
              <Link href="/appointments" className="btn-gold mt-5 w-full sm:w-auto">
                <Sparkles size={16} aria-hidden /> Reserve a session
              </Link>
            </div>
          )}
        </section>
      </Reveal>

      {toShare ? (
        <Reveal delay={0.12} className="mt-6">
          <section className="arcane-card static flex flex-col gap-4 border-signal/40 p-6 sm:flex-row sm:items-center">
            <MessageSquareHeart size={28} className="shrink-0 text-signal" aria-hidden />
            <div className="flex-1">
              <p className="font-display text-2xl text-foreground">How was your {serviceName(toShare)}?</p>
              <p className="text-sm text-muted">A few words help other seekers find their way. Shane reads every one before anything is shared.</p>
            </div>
            <Link href={`/client/appointments?share=${toShare.id}`} className="btn-gold btn-sm w-full shrink-0 sm:w-auto">Share your experience</Link>
          </section>
        </Reveal>
      ) : null}

        </div>
        <Reveal delay={0.12}>
          <aside aria-label="Quick links" className="rounded-2xl border border-signal/15 bg-white/[0.02] p-4 lg:p-5">
            <p className="eyebrow mb-3">✦ Open</p>
            <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-1">
              {QUICK.map(({ href, label, hint, Icon }) => (
                <Link key={href} href={href} className="press flex items-center gap-3 rounded-xl border border-signal/10 p-3 transition-colors hover:border-signal/30">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-signal/12 text-signal"><Icon size={19} aria-hidden /></span>
                  <span className="min-w-0">
                    <span className="block truncate text-[15px] text-foreground">{label}</span>
                    <span className="block truncate text-xs text-faint">{hint}</span>
                  </span>
                </Link>
              ))}
            </div>
          </aside>
        </Reveal>
      </div>

      <Reveal delay={0.15} className="mt-8">
        <div className="divider-ornate mb-6" aria-hidden>
          <span>✦</span>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:justify-center">
          <Link href="/appointments" className="btn-ghost">
            <CalendarDays size={16} aria-hidden /> Reserve a session
          </Link>
          <Link href="/client/journal/new" className="btn-gold">
            <PenLine size={16} aria-hidden /> Write in your journal
          </Link>
        </div>
      </Reveal>
    </div>
  );
}
