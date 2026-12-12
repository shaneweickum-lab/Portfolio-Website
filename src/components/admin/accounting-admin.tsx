"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { History, Loader2, Lock, LockOpen, Trash2 } from "lucide-react";
import { adminRequest, useAdminData } from "@/components/admin/api";
import { EmptyState, ErrorState, LoadingState } from "@/components/admin/ui";
import { usd, type AccountingData, type AuditItem } from "@/components/admin/accounting-types";

const ACTION_LABEL: Record<string, string> = {
  "entry.create": "Added", "entry.update": "Edited", "entry.delete": "Deleted",
  "bulk.void": "Voided", "bulk.unvoid": "Restored", "bulk.reconcile": "Reconciled", "bulk.unreconcile": "Unreconciled", "bulk.delete": "Deleted",
  "recurring.create": "Recurring", "recurring.update": "Recurring", "recurring.delete": "Recurring", "recurring.post": "Posted", settings: "Settings",
};

export function AccountingActivity() {
  const { data, error, loading, reload } = useAdminData<{ items: AuditItem[] }>("/api/admin/accounting/audit");
  if (loading && !data) return <LoadingState />;
  if (error && !data) return <ErrorState message={error} onRetry={reload} />;
  if (!data?.items.length) return <EmptyState title="No changes recorded yet" hint="Every entry added, edited, voided or deleted is logged here." />;
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted">The audit trail: every change to the books, newest first (latest 300).</p>
      <ol className="arcane-card static divide-y divide-border/60">
        {data.items.map((a) => (
          <li key={a.id} className="flex flex-col gap-1 p-3.5 sm:flex-row sm:items-baseline sm:gap-4">
            <time className="shrink-0 text-xs tabular-nums text-faint sm:w-40" dateTime={a.at}>
              {new Date(a.at).toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" })}
            </time>
            <span className={`badge shrink-0 self-start ${a.action.includes("delete") ? "badge-cancelled" : a.action.includes("void") ? "badge-pending" : "badge-confirmed"}`}>
              {ACTION_LABEL[a.action] ?? a.action}
            </span>
            <p className="min-w-0 flex-1 break-words text-sm text-foreground">{a.summary}</p>
            {a.admin_email ? <span className="shrink-0 text-xs text-faint">{a.admin_email}</span> : null}
          </li>
        ))}
      </ol>
    </div>
  );
}

export function AccountingSettings({ data, onChanged }: { data: AccountingData; onChanged: () => void }) {
  const router = useRouter();
  const [pct, setPct] = useState(String(data.set_aside_percent));
  const yesterday = (() => { const d = new Date(); d.setDate(d.getDate() - 1); return d.toLocaleDateString("en-CA"); })();
  const [close, setClose] = useState(data.closed_through ?? yesterday);
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function patch(key: string, body: object, ok: string) {
    setBusy(key);
    setMsg(null);
    const r = await adminRequest("/api/admin/accounting/settings", { method: "PATCH", body: JSON.stringify(body) });
    setBusy(null);
    if (r.status === 401) return router.replace("/admin");
    if (!r.ok) return setMsg({ ok: false, text: r.error ?? "Could not save" });
    setMsg({ ok: true, text: ok });
    onChanged();
  }

  // Testing helper: every manual entry in the current period that isn't locked.
  const manual = data.ledger.filter((r) => r.source === "manual" && !(data.closed_through && r.date <= data.closed_through));
  const auto = data.ledger.filter((r) => r.source !== "manual" && !r.voided && !(data.closed_through && r.date <= data.closed_through));

  async function wipe(kind: "delete" | "void") {
    const list = kind === "delete" ? manual : auto;
    const word = kind === "delete" ? "DELETE" : "VOID";
    const typed = window.prompt(
      kind === "delete"
        ? `This permanently deletes all ${list.length} manual entries dated ${data.range.from} to ${data.range.to} (${usd(list.reduce((t, r) => t + r.cents, 0))}). Session and course income is not touched.\n\nType DELETE to confirm.`
        : `This voids all ${list.length} session and course income lines dated ${data.range.from} to ${data.range.to}, taking them off the books. Appointments and enrolments are not changed, and you can restore lines from the Ledger.\n\nType VOID to confirm.`,
    );
    if (typed?.trim().toUpperCase() !== word) return;
    setBusy(kind);
    setMsg(null);
    let done = 0;
    for (let i = 0; i < list.length; i += 500) {
      const r = await adminRequest<{ done: number }>("/api/admin/accounting/bulk", {
        method: "POST", body: JSON.stringify({ action: kind, ids: list.slice(i, i + 500).map((x) => x.id), reason: kind === "void" ? "Test data" : null }),
      });
      if (r.status === 401) return router.replace("/admin");
      if (!r.ok) { setBusy(null); setMsg({ ok: false, text: r.error ?? "Could not finish" }); onChanged(); return; }
      done += r.data?.done ?? 0;
    }
    setBusy(null);
    setMsg({ ok: true, text: `${kind === "delete" ? "Deleted" : "Voided"} ${done} ${done === 1 ? "line" : "lines"}` });
    onChanged();
  }

  return (
    <div className="space-y-6">
      {msg ? <p role={msg.ok ? "status" : "alert"} className={`rounded-lg border px-3 py-2 text-sm ${msg.ok ? "border-ok/40 bg-ok/10 text-ok" : "border-danger/40 bg-danger/10 text-danger"}`}>{msg.text}</p> : null}

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="arcane-card static p-4 sm:p-6">
          <h2 className="eyebrow mb-3">✦ Tax set-aside rate</h2>
          <label className="label" htmlFor="acct-pct">Percent of net profit to set aside</label>
          <div className="flex items-center gap-3">
            <input id="acct-pct" inputMode="decimal" className="field max-w-[8rem]" value={pct} onChange={(e) => setPct(e.target.value)} />
            <button type="button" className="btn-ghost btn-sm" disabled={!!busy || Number(pct) === data.set_aside_percent}
              onClick={() => patch("pct", { tax_set_aside_percent: pct }, "Tax set-aside rate saved")}>
              {busy === "pct" ? <Loader2 size={14} className="animate-spin" aria-hidden /> : null} Save
            </button>
          </div>
          <p className="mt-3 text-xs text-faint">Drives the set-aside figure and the quarterly estimates. Many self-employed people use 25–30%; ask your tax preparer.</p>
        </section>

        <section className="arcane-card static p-4 sm:p-6">
          <h2 className="eyebrow mb-3">✦ Close the books</h2>
          <p className="mb-3 text-sm text-muted">
            {data.closed_through
              ? <><Lock size={13} className="mr-1 inline text-signal" aria-hidden />Closed through <span className="text-foreground">{data.closed_through}</span>. Lines on or before that date can&apos;t be added, edited, voided or deleted.</>
              : <>The books are open. Close a period after you&apos;ve reconciled it or filed taxes for it, so nothing in it changes by accident.</>}
          </p>
          <label className="label" htmlFor="acct-close">Close through</label>
          <div className="flex flex-wrap items-center gap-2">
            <input id="acct-close" type="date" className="field !w-auto" max={yesterday} value={close} onChange={(e) => setClose(e.target.value)} />
            <button type="button" className="btn-ghost btn-sm" disabled={!!busy || !close || close === data.closed_through}
              onClick={() => window.confirm(`Lock every line dated on or before ${close}?`) && patch("close", { closed_through: close }, `Books closed through ${close}`)}>
              {busy === "close" ? <Loader2 size={14} className="animate-spin" aria-hidden /> : <Lock size={13} aria-hidden />} Close period
            </button>
            {data.closed_through ? (
              <button type="button" className="btn-ghost btn-sm" disabled={!!busy}
                onClick={() => window.confirm("Reopen every closed period?") && patch("open", { closed_through: null }, "Books reopened")}>
                {busy === "open" ? <Loader2 size={14} className="animate-spin" aria-hidden /> : <LockOpen size={13} aria-hidden />} Reopen
              </button>
            ) : null}
          </div>
        </section>
      </div>

      <section className="arcane-card static !border-danger/40 p-4 sm:p-6">
        <h2 className="eyebrow mb-1 !text-danger">✦ Clear test data</h2>
        <p className="mb-4 text-sm text-muted">
          For cleaning up after testing. Works on the period chosen above ({data.range.label.toLowerCase()}: {data.range.from} to {data.range.to}) and skips closed periods.
          To remove only some lines, select them in the Ledger instead. Every action here is written to the Activity log.
        </p>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn-ghost btn-sm text-danger" disabled={!!busy || manual.length === 0} onClick={() => wipe("delete")}>
            {busy === "delete" ? <Loader2 size={14} className="animate-spin" aria-hidden /> : <Trash2 size={13} aria-hidden />} Delete {manual.length} manual {manual.length === 1 ? "entry" : "entries"}
          </button>
          <button type="button" className="btn-ghost btn-sm" disabled={!!busy || auto.length === 0} onClick={() => wipe("void")}>
            {busy === "void" ? <Loader2 size={14} className="animate-spin" aria-hidden /> : <History size={13} aria-hidden />} Void {auto.length} session/course {auto.length === 1 ? "line" : "lines"}
          </button>
        </div>
        {data.ledger_total > data.ledger.length ? <p className="mt-2 text-xs text-faint">Only the latest {data.ledger.length} lines are included; choose a shorter period to reach the rest.</p> : null}
      </section>
    </div>
  );
}
