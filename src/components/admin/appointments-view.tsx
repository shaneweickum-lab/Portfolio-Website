"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo, useState } from "react";
import { Plus, Search } from "lucide-react";
import { NewAppointment } from "@/components/admin/new-appointment";
import { SessionsCalendar } from "@/components/admin/sessions-calendar";
import { SessionsTabs } from "@/components/admin/sessions-tabs";
import { useAdminData } from "@/components/admin/api";
import {
  EmptyState, ErrorState, LoadingState, PageHeader, StatusBadge, STATUS_LABEL, formatWhen, money, one,
  type AppointmentRow, type Status,
} from "@/components/admin/ui";

const FILTERS: ("all" | Status)[] = ["all", "pending_payment", "confirmed", "completed", "no_show", "cancelled"];
type Sort = "date_desc" | "date_asc" | "amount_desc";

/** Sessions: a week calendar (default) or the searchable list, plus booking on a client's behalf. */
export function AppointmentsView() {
  const params = useSearchParams();
  const view = params.get("view") === "list" || params.get("status") ? "list" : "calendar";
  const [panel, setPanel] = useState<{ tz?: string; at?: { date: string; minute: number } } | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [booked, setBooked] = useState<string | null>(null);
  const openNew = useCallback((tz: string, at?: { date: string; minute: number }) => setPanel({ tz, at }), []);
  const close = useCallback(() => setPanel(null), []);

  return (
    <>
      <PageHeader eyebrow="Sessions" title="Appointments">
        <button type="button" className="btn-gold btn-sm" onClick={() => setPanel({})}>
          <Plus size={15} aria-hidden /> New appointment
        </button>
      </PageHeader>
      <SessionsTabs active={view} />
      {booked ? (
        <p role="status" className="mb-5 rounded-xl border border-ok/40 bg-ok/10 px-4 py-3 text-sm text-ok">
          Session booked. <Link href={`/admin/appointments/${booked}`} className="underline underline-offset-4">Open it</Link>
        </p>
      ) : null}
      {view === "calendar" ? <SessionsCalendar onNew={openNew} refreshKey={refreshKey} /> : <AppointmentsList key={refreshKey} />}
      {panel ? (
        <NewAppointment tz={panel.tz} initial={panel.at ? { date: panel.at.date, minute: panel.at.minute } : undefined} onClose={close}
          onBooked={(id) => { setPanel(null); setBooked(id); setRefreshKey((k) => k + 1); }} />
      ) : null}
    </>
  );
}

function AppointmentsList() {
  const router = useRouter();
  const params = useSearchParams();
  const raw = params.get("status");
  const status: "all" | Status = FILTERS.includes(raw as Status) ? (raw as Status) : "all";

  const { data, error, loading, reload } = useAdminData<AppointmentRow[]>("/api/admin/appointments");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<Sort>("date_desc");

  function setStatus(next: "all" | Status) {
    router.replace(next === "all" ? "/admin/appointments?view=list" : `/admin/appointments?view=list&status=${next}`, { scroll: false });
  }

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = (data ?? []).filter((r) => {
      if (status !== "all" && r.status !== status) return false;
      if (!q) return true;
      const c = one(r.client);
      return (c?.name ?? "").toLowerCase().includes(q) || (c?.email ?? "").toLowerCase().includes(q);
    });
    list.sort((a, b) =>
      sort === "amount_desc"
        ? Number(b.amount_usd) - Number(a.amount_usd)
        : sort === "date_asc"
          ? +new Date(a.scheduled_at) - +new Date(b.scheduled_at)
          : +new Date(b.scheduled_at) - +new Date(a.scheduled_at)
    );
    return list;
  }, [data, status, query, sort]);

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: data?.length ?? 0 };
    for (const r of data ?? []) c[r.status] = (c[r.status] ?? 0) + 1;
    return c;
  }, [data]);

  return (
    <>
      <div className="mb-5 flex flex-wrap gap-2" role="tablist" aria-label="Filter by status">
        {FILTERS.map((f) => {
          const active = status === f;
          return (
            <button
              key={f}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setStatus(f)}
              className={`rounded-full border px-4 py-1.5 text-sm transition-colors ${
                active
                  ? "border-signal bg-signal/15 text-bright"
                  : "border-border text-muted hover:border-signal/50 hover:text-foreground"
              }`}
            >
              {f === "all" ? "All" : STATUS_LABEL[f]}
              <span className="ml-1.5 text-xs opacity-70">{counts[f] ?? 0}</span>
            </button>
          );
        })}
      </div>

      <div className="mb-6 grid gap-3 sm:grid-cols-[1fr_auto]">
        <div className="relative">
          <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-faint" aria-hidden />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search client name or email"
            aria-label="Search client name or email"
            className="field pl-10"
          />
        </div>
        <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label="Sort" className="field sm:w-52">
          <option value="date_desc">Newest session first</option>
          <option value="date_asc">Oldest session first</option>
          <option value="amount_desc">Highest amount</option>
        </select>
      </div>

      {loading && !data ? <LoadingState /> : error && !data ? <ErrorState message={error} onRetry={reload} /> : rows.length === 0 ? (
        <EmptyState title="No appointments found" hint="Try another filter or search term." />
      ) : (
        <>
          {/* Desktop table */}
          <div className="arcane-card static hidden overflow-hidden md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-signal/15 text-xs uppercase tracking-[0.14em] text-ember">
                <tr>
                  <th className="px-5 py-3 font-medium">When</th>
                  <th className="px-5 py-3 font-medium">Client</th>
                  <th className="px-5 py-3 font-medium">Service</th>
                  <th className="px-5 py-3 font-medium">Amount</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {rows.map((r) => {
                  const c = one(r.client);
                  const s = one(r.service);
                  return (
                    <tr key={r.id} className="transition-colors hover:bg-signal/5">
                      <td className="px-5 py-3.5">
                        <Link href={`/admin/appointments/${r.id}`} className="block text-foreground hover:text-bright">
                          {formatWhen(r.scheduled_at, r.timezone)}
                        </Link>
                      </td>
                      <td className="max-w-[16rem] px-5 py-3.5">
                        <p className="truncate text-foreground">{c?.name}</p>
                        <p className="truncate text-xs text-muted">{c?.email}</p>
                      </td>
                      <td className="px-5 py-3.5 text-muted">{s?.name}</td>
                      <td className="px-5 py-3.5 text-bright">{money(r.amount_usd)}</td>
                      <td className="px-5 py-3.5"><StatusBadge status={r.status} /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <ul className="space-y-3 md:hidden">
            {rows.map((r) => {
              const c = one(r.client);
              const s = one(r.service);
              return (
                <li key={r.id}>
                  <Link href={`/admin/appointments/${r.id}`} className="arcane-card block p-4">
                    <div className="flex items-start justify-between gap-3">
                      <p className="min-w-0 truncate font-medium text-foreground">{s?.name}</p>
                      <StatusBadge status={r.status} />
                    </div>
                    <p className="mt-1 text-sm text-muted">{formatWhen(r.scheduled_at, r.timezone)}</p>
                    <div className="mt-2 flex items-end justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm text-foreground">{c?.name}</p>
                        <p className="truncate text-xs text-muted">{c?.email}</p>
                      </div>
                      <p className="shrink-0 text-bright">{money(r.amount_usd)}</p>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </>
  );
}
