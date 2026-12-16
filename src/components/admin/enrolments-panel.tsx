"use client";

import { useMemo, useState } from "react";
import { ChevronDown } from "lucide-react";
import { Check, Loader2, X } from "lucide-react";
import { adminRequest, useAdminData } from "@/components/admin/api";
import { EmptyState, ErrorState, LoadingState, money, one } from "@/components/admin/ui";

interface Person { id: string; name: string; email: string }
interface Row {
  id: string;
  status: "pending_payment" | "active";
  amount_usd: number | string;
  requested_at: string;
  paid_at: string | null;
  payment_method?: string | null;
  progress_percent: number | null;
  client: Person | Person[] | null;
  course: { id: string; title: string; slug: string } | { id: string; title: string; slug: string }[] | null;
}

const when = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

interface LessonRow { title: string; slug: string; completed_at: string | null; score: number | null; quiz: boolean }

function ProgressDetail({ id }: { id: string }) {
  const { data, error, loading } = useAdminData<LessonRow[]>(`/api/admin/enrollments/${id}/progress`);
  if (loading && !data) return <p className="mt-3 text-xs text-faint">Loading…</p>;
  if (error || !data) return <p className="mt-3 text-xs text-danger">{error ?? "Could not load progress"}</p>;
  return (
    <ol className="mt-3 space-y-1 border-t border-white/10 pt-3 text-xs">
      {data.map((l, i) => (
        <li key={l.slug} className="flex items-baseline justify-between gap-3">
          <span className={l.completed_at ? "text-foreground" : "text-faint"}>{i + 1}. {l.title}</span>
          <span className="shrink-0 text-muted">
            {l.quiz && l.score != null ? `best ${l.score}% · ` : ""}{l.completed_at ? "done" : l.quiz && l.score != null ? "not passed" : "—"}
          </span>
        </li>
      ))}
    </ol>
  );
}

export function EnrolmentsPanel() {
  const { data, setData, error, loading, reload } = useAdminData<Row[]>("/api/admin/enrollments");
  const [busy, setBusy] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);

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
              {isPending ? `Requested ${when(row.requested_at)}` : `Paid ${row.paid_at ? when(row.paid_at) : ""}${row.payment_method === "stripe" ? " by card" : ""} · ${row.progress_percent ?? 0}% complete`}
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
            <>
              <button type="button" className="btn-ghost btn-sm" aria-expanded={openId === row.id} onClick={() => setOpenId(openId === row.id ? null : row.id)}>
                <ChevronDown size={14} aria-hidden className={openId === row.id ? "rotate-180" : ""} /> Progress
              </button>
              <button type="button" className="btn-ghost btn-sm" disabled={busy === row.id} onClick={() => act(row, "revoke")}>
                Revoke access
              </button>
            </>
          )}
        </div>
        {!isPending && openId === row.id ? <ProgressDetail id={row.id} /> : null}
      </li>
    );
  }

  return (
    <>
      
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
