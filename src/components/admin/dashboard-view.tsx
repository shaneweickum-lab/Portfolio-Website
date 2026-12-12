"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { CalendarCheck, Coins, Hourglass, ScrollText, Check, Loader2, MessageSquareQuote } from "lucide-react";
import { usePendingTestimonials } from "@/components/admin/community-tabs";
import { Reveal } from "@/components/magic/reveal";
import { sparkleBurst } from "@/lib/magic-events";
import { adminRequest, useAdminData } from "@/components/admin/api";
import {
  AnimatedNumber, ErrorState, LoadingState, PageHeader, StatusBadge, formatWhen, money, one,
  type AppointmentRow,
} from "@/components/admin/ui";
import { useRouter } from "next/navigation";

export function DashboardView() {
  const router = useRouter();
  const { data, setData, error, loading, reload } = useAdminData<AppointmentRow[]>("/api/admin/appointments");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [now] = useState(() => Date.now());
  const pendingWords = usePendingTestimonials();

  const stats = useMemo(() => {
    const rows = data ?? [];
    const sum = (s: string[]) => rows.filter((r) => s.includes(r.status)).reduce((t, r) => t + Number(r.amount_usd || 0), 0);
    return {
      pending: rows.filter((r) => r.status === "pending_payment"),
      upcoming: rows
        .filter((r) => r.status === "confirmed" && new Date(r.scheduled_at).getTime() >= now)
        .sort((a, b) => +new Date(a.scheduled_at) - +new Date(b.scheduled_at)),
      completed: rows.filter((r) => r.status === "completed").length,
      revenue: sum(["confirmed", "completed"]),
    };
  }, [data, now]);

  async function confirm(row: AppointmentRow, e: React.MouseEvent<HTMLButtonElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    setBusyId(row.id);
    setActionError(null);
    const r = await adminRequest<{ status: AppointmentRow["status"]; payment_received_at: string | null }>(
      `/api/admin/appointments/${row.id}`,
      { method: "PATCH", body: JSON.stringify({ action: "confirm" }) }
    );
    setBusyId(null);
    if (r.status === 401) return router.replace("/admin");
    if (!r.ok || !r.data) return setActionError(r.error ?? "Could not confirm payment");
    sparkleBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, 24);
    const next = r.data;
    setData((prev) => (prev ?? []).map((a) => (a.id === row.id ? { ...a, status: next.status, payment_received_at: next.payment_received_at } : a)));
  }

  if (loading && !data) return <LoadingState />;
  if (error && !data) return <ErrorState message={error} onRetry={reload} />;

  const tiles = [
    { label: "Awaiting payment", value: stats.pending.length, icon: Hourglass, tone: "text-[#e6c86e]" },
    { label: "Upcoming sessions", value: stats.upcoming.length, icon: CalendarCheck, tone: "text-ok" },
    { label: "Completed", value: stats.completed, icon: ScrollText, tone: "text-[#9bb8ff]" },
    { label: "Revenue", value: stats.revenue, icon: Coins, tone: "text-bright", currency: true },
  ];

  return (
    <>
      <PageHeader eyebrow="Overview" title="Dashboard">
        <Link href="/admin/appointments" className="btn-ghost btn-sm">All appointments</Link>
      </PageHeader>

      <div className="mb-10 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {tiles.map((t, i) => (
          <Reveal key={t.label} delay={i * 0.07}>
            <div className="arcane-card static h-full p-4 sm:p-5">
              <t.icon size={18} className={t.tone} aria-hidden />
              <p className="mt-3 break-words font-display text-3xl font-semibold text-foreground sm:text-4xl">
                <AnimatedNumber value={t.value} currency={t.currency} />
              </p>
              <p className="mt-1 text-xs uppercase tracking-[0.14em] text-muted">{t.label}</p>
            </div>
          </Reveal>
        ))}
      </div>

      {actionError ? (
        <p role="alert" className="mb-4 rounded-lg border border-danger/40 bg-danger/10 px-3 py-2 text-sm text-danger">{actionError}</p>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-2">
        <section aria-labelledby="attention">
          <h2 id="attention" className="mb-3 text-2xl text-foreground">Needs your attention</h2>
          {pendingWords > 0 ? (
            <Link href="/admin/testimonials" className="arcane-card mb-3 flex items-center gap-3 p-4">
              <MessageSquareQuote size={18} className="shrink-0 text-signal" aria-hidden />
              <span className="flex-1 text-sm text-foreground">
                {pendingWords === 1 ? "A client shared their experience." : `${pendingWords} clients shared their experience.`}
                <span className="text-muted"> Review before it goes on the site.</span>
              </span>
              <span className="btn-ghost btn-sm shrink-0">Review</span>
            </Link>
          ) : null}
          {stats.pending.length === 0 ? (
            <div className="arcane-card static p-6 text-sm text-muted">No payments waiting. All is in order. ✦</div>
          ) : (
            <ul className="space-y-3">
              {stats.pending.slice(0, 8).map((row) => {
                const client = one(row.client);
                const service = one(row.service);
                return (
                  <li key={row.id} className="arcane-card static flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <Link href={`/admin/appointments/${row.id}`} className="min-w-0 flex-1">
                      <p className="truncate font-medium text-foreground">{client?.name ?? "Unknown client"}</p>
                      <p className="truncate text-sm text-muted">{service?.name} · {formatWhen(row.scheduled_at, row.timezone)}</p>
                      <p className="text-sm text-bright">{money(row.amount_usd)}</p>
                    </Link>
                    <button
                      type="button"
                      className="btn-gold btn-sm shrink-0"
                      disabled={busyId === row.id}
                      onClick={(e) => confirm(row, e)}
                    >
                      {busyId === row.id ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
                      Confirm payment
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section aria-labelledby="upcoming">
          <h2 id="upcoming" className="mb-3 text-2xl text-foreground">Next sessions</h2>
          {stats.upcoming.length === 0 ? (
            <div className="arcane-card static p-6 text-sm text-muted">Nothing confirmed on the calendar yet.</div>
          ) : (
            <ul className="space-y-3">
              {stats.upcoming.slice(0, 6).map((row) => {
                const client = one(row.client);
                const service = one(row.service);
                return (
                  <li key={row.id}>
                    <Link href={`/admin/appointments/${row.id}`} className="arcane-card flex items-center justify-between gap-3 p-4">
                      <div className="min-w-0">
                        <p className="truncate font-medium text-foreground">{service?.name}</p>
                        <p className="truncate text-sm text-muted">{client?.name} · {formatWhen(row.scheduled_at, row.timezone)}</p>
                      </div>
                      <StatusBadge status={row.status} />
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
