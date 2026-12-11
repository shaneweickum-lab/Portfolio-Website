"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowLeft, Check, CheckCheck, ExternalLink, Loader2, Mail, X } from "lucide-react";
import { sparkleBurst } from "@/lib/magic-events";
import { adminRequest, useAdminData } from "@/components/admin/api";
import {
  ErrorState, LoadingState, StatusBadge, formatWhen, money, one,
  type Status,
} from "@/components/admin/ui";

interface Detail {
  id: string;
  status: Status;
  scheduled_at: string;
  duration_minutes: number;
  timezone: string;
  amount_usd: number | string;
  payment_received_at: string | null;
  reading_summary: string | null;
  client_notes: string | null;
  created_at: string;
  updated_at: string;
  client: { id: string; name: string; email: string; timezone: string | null } | { id: string; name: string; email: string; timezone: string | null }[] | null;
  service: { id: string; name: string; description: string | null } | { id: string; name: string; description: string | null }[] | null;
}

const MAX_SUMMARY = 20000;
const CASH_TAG = process.env.NEXT_PUBLIC_CASH_APP_TAG ?? "$shane0423";

export function AppointmentDetail({ id }: { id: string }) {
  const router = useRouter();
  const { data, setData, error, loading, reload } = useAdminData<Detail>(`/api/admin/appointments/${id}`);

  const [busy, setBusy] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [confirmingCancel, setConfirmingCancel] = useState(false);
  const [summary, setSummary] = useState<string | null>(null); // null = untouched (use server value)
  const [saved, setSaved] = useState(false);

  async function patch(body: object, key: string) {
    setBusy(key);
    setActionError(null);
    const r = await adminRequest<Detail>(`/api/admin/appointments/${id}`, { method: "PATCH", body: JSON.stringify(body) });
    setBusy(null);
    if (r.status === 401) {
      router.replace("/admin");
      return null;
    }
    if (!r.ok || !r.data) {
      setActionError(r.error ?? "Update failed");
      return null;
    }
    setData(r.data);
    return r.data;
  }

  async function act(action: "confirm" | "complete" | "cancel", e?: React.MouseEvent<HTMLButtonElement>) {
    const rect = e?.currentTarget.getBoundingClientRect();
    const updated = await patch({ action }, action);
    setConfirmingCancel(false);
    if (updated && action !== "cancel" && rect) sparkleBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, 30);
  }

  async function saveSummary() {
    if (summary === null) return;
    const updated = await patch({ reading_summary: summary }, "summary");
    if (updated) {
      setSummary(null);
      setSaved(true);
      window.setTimeout(() => setSaved(false), 2500);
    }
  }

  if (loading && !data) return <LoadingState />;
  if (error && !data) return <ErrorState message={error} onRetry={reload} />;
  if (!data) return null;

  const client = one(data.client);
  const service = one(data.service);
  const summaryValue = summary ?? data.reading_summary ?? "";
  const dirty = summary !== null && summary !== (data.reading_summary ?? "");
  const cashUrl = `https://cash.app/${CASH_TAG}/${Number(data.amount_usd)}`;
  const canConfirm = data.status === "pending_payment";
  const canComplete = data.status === "confirmed";
  const canCancel = data.status === "pending_payment" || data.status === "confirmed";

  return (
    <>
      <Link href="/admin/appointments" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-bright">
        <ArrowLeft size={15} aria-hidden /> All appointments
      </Link>

      <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="eyebrow">{service?.name ?? "Session"}</p>
          <h1 className="mt-1 break-words text-3xl font-semibold text-foreground sm:text-4xl">{client?.name ?? "Unknown client"}</h1>
        </div>
        <StatusBadge status={data.status} />
      </div>

      {actionError ? (
        <p role="alert" className="mb-5 rounded-lg border border-danger/40 bg-danger/10 px-3 py-2 text-sm text-danger">{actionError}</p>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <div className="space-y-6">
          <section className="arcane-card static p-5 sm:p-6">
            <h2 className="mb-4 text-2xl text-foreground">Session</h2>
            <dl className="grid gap-4 text-sm sm:grid-cols-2">
              <div className="sm:col-span-2">
                <dt className="label">When ({data.timezone})</dt>
                <dd className="text-foreground">{formatWhen(data.scheduled_at, data.timezone, { long: true })}</dd>
                <dd className="mt-0.5 text-xs text-muted">Your time: {formatWhen(data.scheduled_at, undefined, { long: true })}</dd>
              </div>
              <div>
                <dt className="label">Service</dt>
                <dd className="text-foreground">{service?.name}</dd>
                {service?.description ? <dd className="mt-0.5 text-xs text-muted">{service.description}</dd> : null}
              </div>
              <div>
                <dt className="label">Duration</dt>
                <dd className="text-foreground">{data.duration_minutes} minutes</dd>
              </div>
            </dl>
          </section>

          <section className="arcane-card static p-5 sm:p-6">
            <h2 className="mb-4 text-2xl text-foreground">Client</h2>
            <dl className="grid gap-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="label">Name</dt>
                <dd className="text-foreground">{client?.name}</dd>
              </div>
              <div className="min-w-0">
                <dt className="label">Email</dt>
                <dd>
                  <a href={`mailto:${client?.email}`} className="inline-flex max-w-full items-center gap-1.5 break-all text-bright hover:underline">
                    <Mail size={14} className="shrink-0" aria-hidden /> {client?.email}
                  </a>
                </dd>
              </div>
              {data.client_notes ? (
                <div className="sm:col-span-2">
                  <dt className="label">Their note</dt>
                  <dd className="whitespace-pre-wrap rounded-lg border border-border bg-surface-muted/50 p-3 text-foreground">{data.client_notes}</dd>
                </div>
              ) : null}
            </dl>
          </section>

          <section className="arcane-card static p-5 sm:p-6">
            <h2 className="mb-1 text-2xl text-foreground">Reading summary</h2>
            <p className="mb-4 text-sm text-muted">Shared with the client in their Sanctuary once saved.</p>
            <label htmlFor="summary" className="sr-only">Reading summary</label>
            <textarea
              id="summary"
              rows={9}
              maxLength={MAX_SUMMARY}
              value={summaryValue}
              onChange={(e) => { setSummary(e.target.value); setSaved(false); }}
              className="field resize-y"
              placeholder="Cards drawn, themes, guidance offered…"
            />
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-faint">{summaryValue.length.toLocaleString()} / {MAX_SUMMARY.toLocaleString()}</span>
              <div className="flex items-center gap-3">
                {saved ? <span className="text-sm text-ok" role="status">Saved ✦</span> : null}
                <button type="button" className="btn-gold btn-sm" disabled={!dirty || busy === "summary"} onClick={saveSummary}>
                  {busy === "summary" ? <Loader2 size={14} className="animate-spin" /> : null}
                  Save summary
                </button>
              </div>
            </div>
          </section>
        </div>

        <aside className="space-y-6">
          <section className="arcane-card static p-5 sm:p-6">
            <h2 className="mb-3 text-2xl text-foreground">Payment</h2>
            <p className="font-display text-4xl font-semibold text-gilded">{money(data.amount_usd)}</p>
            <p className="mt-2 text-sm text-muted">
              {data.payment_received_at
                ? `Received ${formatWhen(data.payment_received_at, undefined)}`
                : data.status === "cancelled" ? "No payment collected." : "Waiting for the Cash App payment."}
            </p>
            {data.status === "pending_payment" ? (
              <a href={cashUrl} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-1.5 text-sm text-bright hover:underline">
                Cash App request link <ExternalLink size={13} aria-hidden />
              </a>
            ) : null}
          </section>

          <section className="arcane-card static p-5 sm:p-6">
            <h2 className="mb-4 text-2xl text-foreground">Actions</h2>
            <div className="flex flex-col gap-3">
              {canConfirm ? (
                <button type="button" className="btn-gold" disabled={busy !== null} onClick={(e) => act("confirm", e)}>
                  {busy === "confirm" ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />} Confirm payment received
                </button>
              ) : null}
              {canComplete ? (
                <button type="button" className="btn-gold" disabled={busy !== null} onClick={(e) => act("complete", e)}>
                  {busy === "complete" ? <Loader2 size={16} className="animate-spin" /> : <CheckCheck size={16} />} Mark completed
                </button>
              ) : null}
              {canCancel ? (
                confirmingCancel ? (
                  <div className="rounded-xl border border-danger/40 bg-danger/5 p-3" role="alertdialog" aria-label="Confirm cancellation">
                    <p className="mb-3 text-sm text-foreground">Cancel this appointment? This frees the time slot.</p>
                    <div className="flex gap-2">
                      <button type="button" className="btn-ghost btn-danger btn-sm flex-1" disabled={busy !== null} onClick={() => act("cancel")}>
                        {busy === "cancel" ? <Loader2 size={14} className="animate-spin" /> : <X size={14} />} Yes, cancel
                      </button>
                      <button type="button" className="btn-ghost btn-sm flex-1" onClick={() => setConfirmingCancel(false)}>Keep</button>
                    </div>
                  </div>
                ) : (
                  <button type="button" className="btn-ghost btn-danger" disabled={busy !== null} onClick={() => setConfirmingCancel(true)}>
                    <X size={16} /> Cancel appointment
                  </button>
                )
              ) : null}
              {!canConfirm && !canComplete && !canCancel ? (
                <p className="text-sm text-muted">No further actions: this appointment is {data.status}.</p>
              ) : null}
            </div>
          </section>

          <p className="px-1 text-xs text-faint">
            Booked {formatWhen(data.created_at)} · Updated {formatWhen(data.updated_at)}
          </p>
        </aside>
      </div>
    </>
  );
}
