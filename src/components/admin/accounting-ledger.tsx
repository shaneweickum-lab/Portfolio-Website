"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import { adminRequest } from "@/components/admin/api";
import { EmptyState } from "@/components/admin/ui";
import { PAYMENT_METHODS, categoriesFor } from "@/lib/accounting-constants";
import { usd, type AccountingData, type EntryKind, type LedgerRow } from "@/components/admin/accounting-types";

const KIND_LABEL: Record<EntryKind, string> = { income: "Income", expense: "Expense", refund: "Refund" };
const SOURCE_LABEL = { session: "Session", course: "Course", manual: "Manual" } as const;

const prettyDate = (d: string) =>
  new Date(`${d}T12:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

interface FormState { id: string | null; kind: EntryKind; date: string; amount: string; category: string; party: string; method: string; notes: string }

const today = () => new Date().toLocaleDateString("en-CA");
const blank = (kind: EntryKind = "expense"): FormState => ({ id: null, kind, date: today(), amount: "", category: categoriesFor(kind)[0], party: "", method: "", notes: "" });

function EntryForm({ initial, onCancel, onSaved }: { initial: FormState; onCancel: () => void; onSaved: () => void }) {
  const router = useRouter();
  const [f, setF] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const editing = f.id !== null;

  async function save() {
    setBusy(true);
    setError(null);
    const body = { kind: f.kind, entry_date: f.date, amount_usd: f.amount, category: f.category, party: f.party, payment_method: f.method, description: f.notes };
    const r = await adminRequest(editing ? `/api/admin/accounting/entries/${f.id}` : "/api/admin/accounting/entries", {
      method: editing ? "PATCH" : "POST", body: JSON.stringify(body),
    });
    setBusy(false);
    if (r.status === 401) return router.replace("/admin");
    if (!r.ok) return setError(r.error ?? "Could not save the entry");
    onSaved();
  }

  return (
    <div className="arcane-card static space-y-4 p-4 sm:p-5">
      <h3 className="text-xl text-foreground">{editing ? "Edit entry" : "Add an entry"}</h3>
      <div role="radiogroup" aria-label="Entry type" className="flex gap-2">
        {(["expense", "income", "refund"] as const).map((k) => (
          <button key={k} type="button" role="radio" aria-checked={f.kind === k}
            onClick={() => setF({ ...f, kind: k, category: categoriesFor(k).includes(f.category) ? f.category : categoriesFor(k)[0] })}
            className={`flex-1 rounded-full border px-3 py-2 text-sm ${f.kind === k ? "border-signal bg-signal/15 text-bright" : "border-border text-muted"}`}>
            {KIND_LABEL[k]}
          </button>
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="ae-date">Date</label>
          <input id="ae-date" type="date" className="field" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} />
        </div>
        <div>
          <label className="label" htmlFor="ae-amt">Amount (USD)</label>
          <input id="ae-amt" inputMode="decimal" placeholder="0.00" className="field" value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} />
        </div>
        <div>
          <label className="label" htmlFor="ae-cat">Category</label>
          <select id="ae-cat" className="field" value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })}>
            {categoriesFor(f.kind).map((c) => <option key={c}>{c}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="ae-method">Payment method</label>
          <select id="ae-method" className="field" value={f.method} onChange={(e) => setF({ ...f, method: e.target.value })}>
            <option value="">Not set</option>
            {PAYMENT_METHODS.map((m) => <option key={m}>{m}</option>)}
          </select>
        </div>
      </div>
      <div>
        <label className="label" htmlFor="ae-party">{f.kind === "expense" ? "Paid to (vendor)" : f.kind === "refund" ? "Refunded to" : "From"}</label>
        <input id="ae-party" className="field" maxLength={200} value={f.party} onChange={(e) => setF({ ...f, party: e.target.value })} />
      </div>
      <div>
        <label className="label" htmlFor="ae-notes">Notes</label>
        <textarea id="ae-notes" rows={2} className="field resize-y" maxLength={1000} value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} />
      </div>
      {error ? <p role="alert" className="text-sm text-danger">{error}</p> : null}
      <div className="flex gap-2">
        <button type="button" className="btn-gold btn-sm" onClick={save} disabled={busy || !f.amount}>
          {busy ? <Loader2 size={14} className="animate-spin" aria-hidden /> : null} {editing ? "Save changes" : "Add entry"}
        </button>
        <button type="button" className="btn-ghost btn-sm" onClick={onCancel} disabled={busy}>Cancel</button>
      </div>
    </div>
  );
}

export function AccountingLedger({ data, onChanged }: { data: AccountingData; onChanged: () => void }) {
  const router = useRouter();
  const [filter, setFilter] = useState<"all" | EntryKind>("all");
  const [query, setQuery] = useState("");
  const [form, setForm] = useState<FormState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return data.ledger.filter((r) =>
      (filter === "all" || r.kind === filter) &&
      (!q || [r.title, r.category, r.party ?? "", r.method ?? "", r.note ?? ""].some((x) => x.toLowerCase().includes(q))));
  }, [data.ledger, filter, query]);

  const shownTotal = rows.reduce((t, r) => t + (r.kind === "income" ? r.cents : -r.cents), 0);

  function edit(r: LedgerRow) {
    setForm({ id: r.id, kind: r.kind, date: r.date, amount: (r.cents / 100).toFixed(2), category: r.category, party: r.party ?? "", method: r.method ?? "", notes: r.note ?? "" });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function remove(r: LedgerRow) {
    if (!window.confirm(`Delete this ${KIND_LABEL[r.kind].toLowerCase()} entry (${usd(r.cents)}, ${prettyDate(r.date)})?`)) return;
    setBusyId(r.id);
    setError(null);
    const res = await adminRequest(`/api/admin/accounting/entries/${r.id}`, { method: "DELETE" });
    setBusyId(null);
    if (res.status === 401) return router.replace("/admin");
    if (!res.ok) return setError(res.error ?? "Could not delete the entry");
    onChanged();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-xl text-sm text-muted">
          Paid sessions and courses are added automatically the day you confirm the payment. Add anything else here: expenses, other income, and refunds you pay out.
        </p>
        {!form ? <button type="button" className="btn-gold btn-sm" onClick={() => setForm(blank())}><Plus size={14} aria-hidden /> Add entry</button> : null}
      </div>

      {form ? <EntryForm key={form.id ?? "new"} initial={form} onCancel={() => setForm(null)} onSaved={() => { setForm(null); onChanged(); }} /> : null}

      <div className="flex flex-wrap items-center gap-3">
        <div role="group" aria-label="Filter by type" className="flex flex-wrap gap-2">
          {(["all", "income", "expense", "refund"] as const).map((k) => (
            <button key={k} type="button" aria-pressed={filter === k} onClick={() => setFilter(k)}
              className={`rounded-full border px-3.5 py-1.5 text-sm ${filter === k ? "border-signal bg-signal/15 text-bright" : "border-border text-muted"}`}>
              {k === "all" ? "All" : `${KIND_LABEL[k]}${k === "income" ? "" : "s"}`}
            </button>
          ))}
        </div>
        <input type="search" aria-label="Search the ledger" placeholder="Search" className="field max-w-xs flex-1" value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>

      {error ? <p role="alert" className="rounded-lg border border-danger/40 bg-danger/10 px-3 py-2 text-sm text-danger">{error}</p> : null}

      {rows.length === 0 ? (
        <EmptyState title={data.ledger.length === 0 ? "Nothing recorded in this period" : "No entries match"} />
      ) : (
        <>
          <p className="text-sm text-muted">
            {rows.length} {rows.length === 1 ? "entry" : "entries"} · net <span className={shownTotal < 0 ? "text-danger" : "text-foreground"}>{usd(shownTotal)}</span>
            {data.ledger_total > data.ledger.length ? ` · showing the latest ${data.ledger.length} of ${data.ledger_total}. Export the CSV for everything.` : ""}
          </p>
          <ul className="space-y-3">
            {rows.map((r) => (
              <li key={r.id} className="arcane-card static p-3.5 sm:p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="break-words font-medium text-foreground">{r.title}</p>
                    <p className="mt-0.5 break-words text-xs text-muted">
                      {prettyDate(r.date)} · {r.category}{r.party ? ` · ${r.party}` : ""}{r.method ? ` · ${r.method}` : ""}
                    </p>
                  </div>
                  <p className={`shrink-0 font-display text-xl tabular-nums ${r.kind === "income" ? "text-ok" : "text-danger"}`}>
                    {r.kind === "income" ? "+" : "−"}{usd(r.cents)}
                  </p>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <span className={`badge ${r.source === "manual" ? "badge-pending" : "badge-confirmed"}`}>{SOURCE_LABEL[r.source]}</span>
                  {r.kind !== "income" ? <span className="badge badge-cancelled">{KIND_LABEL[r.kind]}</span> : null}
                  {r.flag ? <span className="text-xs text-[#e6c86e]">{r.flag}</span> : null}
                  {r.source === "manual" ? (
                    <span className="ml-auto flex gap-1">
                      <button type="button" className="btn-ghost btn-sm !px-2.5" onClick={() => edit(r)} aria-label={`Edit ${r.title}`}><Pencil size={13} aria-hidden /></button>
                      <button type="button" className="btn-ghost btn-sm !px-2.5 text-danger" disabled={busyId === r.id} onClick={() => remove(r)} aria-label={`Delete ${r.title}`}>
                        {busyId === r.id ? <Loader2 size={13} className="animate-spin" aria-hidden /> : <Trash2 size={13} aria-hidden />}
                      </button>
                    </span>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
