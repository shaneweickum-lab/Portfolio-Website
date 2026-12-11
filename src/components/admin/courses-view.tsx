"use client";

import { useMemo, useState } from "react";
import { Check, Loader2, X } from "lucide-react";
import { adminRequest, useAdminData } from "@/components/admin/api";
import { EmptyState, ErrorState, LoadingState, PageHeader, money, one } from "@/components/admin/ui";

interface Person { id: string; name: string; email: string }
interface Row {
  id: string;
  status: "pending_payment" | "active";
  amount_usd: number | string;
  requested_at: string;
  paid_at: string | null;
  progress_percent: number | null;
  client: Person | Person[] | null;
  course: { id: string; title: string; slug: string } | { id: string; title: string; slug: string }[] | null;
}

const when = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

export function CoursesView() {
  const { data, setData, error, loading, reload } = useAdminData<Row[]>("/api/admin/enrollments");
  const [busy, setBusy] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const { pending, active } = useMemo(() => {
    const rows = data ?? [];
    return {
      pending: rows.filter((r) => r.status === "pending_payment").sort((a, b) => +new Date(a.requested_at) - +new Date(b.requested_at)),
      active: rows.filter((r) => r.status === "active"),
    };
  }, [data]);

  async function act(row: Row, action: "confirm" | "decline" | "revoke") {
    if (action === "revoke" && !window.confirm("Remove this person's access and their progress in the course? Do this after a refund.")) return;
    if (action === "decline" && !window.confirm("Decline this request? It will be removed.")) return;
    setBusy(row.id);
    setActionError(null);
    const r = await adminRequest<{ status: string }>(`/api/admin/enrollments/${row.id}`, { method: "PATCH", body: JSON.stringify({ action }) });
    setBusy(null);
    if (!r.ok) return setActionError(r.error ?? "Could not update that enrolment");
    setData((prev) =>
      (prev ?? []).flatMap((x) =>
        x.id !== row.id ? [x] : action === "confirm" ? [{ ...x, status: "active" as const, paid_at: new Date().toISOString() }] : []
      )
    );
  }

  function Card({ row }: { row: Row }) {
    const c = one(row.client);
    const course = one(row.course);
    const isPending = row.status === "pending_payment";
    return (
      <li className="arcane-card static p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="font-display text-xl font-semibold text-foreground">{course?.title ?? "Course"}</p>
            <p className="mt-1 break-words text-sm text-muted">
              {c?.name ?? "Client"} · <span className="break-all">{c?.email}</span>
            </p>
            <p className="mt-1 text-xs text-faint">
              {isPending ? `Requested ${when(row.requested_at)}` : `Paid ${row.paid_at ? when(row.paid_at) : ""} · ${row.progress_percent ?? 0}% complete`}
            </p>
          </div>
          <p className="font-display text-2xl text-signal">{money(row.amount_usd)}</p>
        </div>
        <div className="mt-4 flex flex-wrap gap-3">
          {isPending ? (
            <>
              <button type="button" className="btn-gold btn-sm" disabled={busy === row.id} onClick={() => act(row, "confirm")}>
                {busy === row.id ? <Loader2 size={14} className="animate-spin" aria-hidden /> : <Check size={14} aria-hidden />} Payment received
              </button>
              <button type="button" className="btn-ghost btn-sm" disabled={busy === row.id} onClick={() => act(row, "decline")}>
                <X size={14} aria-hidden /> Decline
              </button>
            </>
          ) : (
            <button type="button" className="btn-ghost btn-sm" disabled={busy === row.id} onClick={() => act(row, "revoke")}>
              Revoke access
            </button>
          )}
        </div>
      </li>
    );
  }

  return (
    <>
      <PageHeader eyebrow="DreamWell School" title="Courses" />
      {actionError ? <p role="alert" className="mb-4 rounded-lg border border-danger/40 bg-danger/10 px-3 py-2 text-sm text-danger">{actionError}</p> : null}

      {loading && !data ? <LoadingState /> : error && !data ? <ErrorState message={error} onRetry={reload} /> : (
        <div className="space-y-10">
          <section>
            <h2 className="eyebrow mb-4">✦ Awaiting payment ({pending.length})</h2>
            {pending.length === 0 ? (
              <EmptyState title="Nothing waiting" hint="Course purchase requests appear here. Check Cash App, then tap Payment received to unlock the course." />
            ) : (
              <ul className="space-y-4">{pending.map((r) => <Card key={r.id} row={r} />)}</ul>
            )}
          </section>
          <section>
            <h2 className="eyebrow mb-4">✦ Enrolled students ({active.length})</h2>
            {active.length === 0 ? (
              <EmptyState title="No paid enrolments yet" />
            ) : (
              <ul className="space-y-4">{active.map((r) => <Card key={r.id} row={r} />)}</ul>
            )}
          </section>
        </div>
      )}
    </>
  );
}
