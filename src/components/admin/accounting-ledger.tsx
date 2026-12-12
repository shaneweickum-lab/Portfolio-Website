"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, Ban, CheckCircle2, Circle, Loader2, Lock, Pencil, Plus, RotateCcw, Trash2, X } from "lucide-react";
import { adminRequest } from "@/components/admin/api";
import { EmptyState } from "@/components/admin/ui";
import { KIND_LABEL, PAYMENT_METHODS, categoriesFor } from "@/lib/accounting-constants";
import { acct, prettyDate, usd, type AccountingData, type EntryKind, type LedgerRow } from "@/components/admin/accounting-types";

const SOURCE_LABEL = { session: "Session", course: "Course", manual: "Manual" } as const;
const KINDS: EntryKind[] = ["expense", "income", "refund", "tax"];

export interface EntryFormState { id: string | null; kind: EntryKind; date: string; amount: string; category: string; party: string; method: string; reference: string; notes: string }

const today = () => new Date().toLocaleDateString("en-CA");
export const blankEntry = (kind: EntryKind = "expense"): EntryFormState =>
  ({ id: null, kind, date: today(), amount: "", category: categoriesFor(kind)[0], party: "", method: "", reference: "", notes: "" });

export function EntryForm({ initial, onCancel, onSaved, closedThrough }: { initial: EntryFormState; onCancel: () => void; onSaved: () => void; closedThrough: string | null }) {
  const router = useRouter();
  const [f, setF] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const editing = f.id !== null;
  const inClosed = !!closedThrough && !!f.date && f.date <= closedThrough;

  async function save(addAnother = false) {
    setBusy(true);
    setError(null);
    const body = { kind: f.kind, entry_date: f.date, amount_usd: f.amount, category: f.category, party: f.party, payment_method: f.method, reference: f.reference, description: f.notes };
    const r = await adminRequest(editing ? `/api/admin/accounting/entries/${f.id}` : "/api/admin/accounting/entries", {
      method: editing ? "PATCH" : "POST", body: JSON.stringify(body),
    });
    setBusy(false);
    if (r.status === 401) return router.replace("/admin");
    if (!r.ok) return setError(r.error ?? "Could not save the entry");
    if (addAnother) {
      setF({ ...blankEntry(f.kind), date: f.date, category: f.category, method: f.method });
      onSaved();
      return;
    }
    onSaved();
    onCancel();
  }

  return (
    <div className="arcane-card static space-y-4 p-4 sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-xl text-foreground">{editing ? "Edit journal entry" : "New journal entry"}</h3>
        <button type="button" className="btn-ghost btn-sm !px-2.5" onClick={onCancel} aria-label="Close"><X size={14} aria-hidden /></button>
      </div>
      <div role="radiogroup" aria-label="Entry type" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {KINDS.map((k) => (
          <button key={k} type="button" role="radio" aria-checked={f.kind === k}
            onClick={() => setF({ ...f, kind: k, category: categoriesFor(k).includes(f.category) ? f.category : categoriesFor(k)[0] })}
            className={`rounded-full border px-3 py-2 text-sm ${f.kind === k ? "border-signal bg-signal/15 text-bright" : "border-border text-muted"}`}>
            {KIND_LABEL[k]}
          </button>
        ))}
      </div>
      {f.kind === "tax" ? (
        <p className="text-xs text-faint">Estimated tax payments are tracked in the Taxes tab. They leave your account but are not a business expense, so they don&apos;t lower profit.</p>
      ) : null}
      <div className="grid gap-3 sm:grid-cols-3">
        <div>
          <label className="label" htmlFor="ae-date">Date</label>
          <input id="ae-date" type="date" className="field" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} />
        </div>
        <div>
          <label className="label" htmlFor="ae-amt">Amount (USD)</label>
          <input id="ae-amt" inputMode="decimal" placeholder="0.00" className="field tabular-nums" value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value.replace(/[$,\s]/g, "") })} />
        </div>
        <div>
          <label className="label" htmlFor="ae-cat">Category</label>
          <select id="ae-cat" className="field" value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })}>
            {categoriesFor(f.kind).map((c) => <option key={c}>{c}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="ae-party">{f.kind === "expense" ? "Payee (vendor)" : f.kind === "refund" ? "Refunded to" : f.kind === "tax" ? "Paid to (IRS, state)" : "Received from"}</label>
          <input id="ae-party" className="field" maxLength={200} value={f.party} onChange={(e) => setF({ ...f, party: e.target.value })} />
        </div>
        <div>
          <label className="label" htmlFor="ae-method">Payment method</label>
          <select id="ae-method" className="field" value={f.method} onChange={(e) => setF({ ...f, method: e.target.value })}>
            <option value="">Not set</option>
            {PAYMENT_METHODS.map((m) => <option key={m}>{m}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="ae-ref">Receipt / invoice #</label>
          <input id="ae-ref" className="field" maxLength={80} value={f.reference} onChange={(e) => setF({ ...f, reference: e.target.value })} />
        </div>
      </div>
      <div>
        <label className="label" htmlFor="ae-notes">Memo</label>
        <textarea id="ae-notes" rows={2} className="field resize-y" maxLength={1000} value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} />
      </div>
      {inClosed ? <p className="flex items-center gap-1.5 text-sm text-[#e6c86e]"><Lock size={13} aria-hidden /> This date is in a closed period (books closed through {closedThrough}).</p> : null}
      {error ? <p role="alert" className="text-sm text-danger">{error}</p> : null}
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-gold btn-sm" onClick={() => save()} disabled={busy || !f.amount}>
          {busy ? <Loader2 size={14} className="animate-spin" aria-hidden /> : null} {editing ? "Save changes" : "Save entry"}
        </button>
        {!editing ? <button type="button" className="btn-ghost btn-sm" onClick={() => save(true)} disabled={busy || !f.amount}>Save &amp; add another</button> : null}
        <button type="button" className="btn-ghost btn-sm" onClick={onCancel} disabled={busy}>Cancel</button>
      </div>
    </div>
  );
}

type Status = "all" | "open" | "reconciled" | "voided";
type Sort = { key: "date" | "amount"; dir: 1 | -1 };

export function AccountingLedger({ data, onChanged }: { data: AccountingData; onChanged: () => void }) {
  const router = useRouter();
  const [kind, setKind] = useState<"all" | EntryKind>("all");
  const [status, setStatus] = useState<Status>("all");
  const [category, setCategory] = useState("");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<Sort>({ key: "date", dir: -1 });
  const [form, setForm] = useState<EntryFormState | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const closed = data.closed_through;
  const isLocked = (r: LedgerRow) => !!closed && r.date <= closed;

  const categories = useMemo(() => [...new Set(data.ledger.map((r) => r.category))].sort(), [data.ledger]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = data.ledger.filter((r) =>
      (kind === "all" || r.kind === kind) &&
      (status === "all" || (status === "voided" ? r.voided : status === "reconciled" ? r.reconciled && !r.voided : !r.reconciled && !r.voided)) &&
      (!category || r.category === category) &&
      (!q || [r.title, r.category, r.party ?? "", r.method ?? "", r.note ?? "", r.ref, r.reference ?? "", (r.cents / 100).toFixed(2)].some((x) => x.toLowerCase().includes(q))));
    // Running balance over the filtered, non-voided lines, oldest first.
    const chrono = [...list].sort((a, b) => (a.date === b.date ? a.id.localeCompare(b.id) : a.date < b.date ? -1 : 1));
    const bal = new Map<string, number>();
    let run = 0;
    for (const r of chrono) {
      if (!r.voided) run += r.kind === "income" ? r.cents : -r.cents;
      bal.set(r.id, run);
    }
    const sorted = sort.key === "date"
      ? (sort.dir === 1 ? chrono : [...chrono].reverse())
      : [...list].sort((a, b) => (a.cents - b.cents) * sort.dir);
    return sorted.map((r) => ({ ...r, balance: bal.get(r.id) ?? 0 }));
  }, [data.ledger, kind, status, category, query, sort]);

  const live = rows.filter((r) => !r.voided);
  const totalIn = live.filter((r) => r.kind === "income").reduce((t, r) => t + r.cents, 0);
  const totalOut = live.filter((r) => r.kind !== "income").reduce((t, r) => t + r.cents, 0);

  const sel = rows.filter((r) => selected.has(r.id));
  const selManual = sel.filter((r) => r.source === "manual");
  const allShownSelected = rows.length > 0 && rows.every((r) => selected.has(r.id));

  function toggle(id: string) {
    setSelected((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id); else n.add(id);
      return n;
    });
  }
  function toggleAll() {
    setSelected(allShownSelected ? new Set() : new Set(rows.map((r) => r.id)));
  }

  async function bulk(action: "void" | "unvoid" | "reconcile" | "unreconcile" | "delete", ids: string[], label: string) {
    let reason: string | null = null;
    if (action === "delete") {
      if (!window.confirm(`Permanently delete ${ids.length} manual ${ids.length === 1 ? "entry" : "entries"}? This can't be undone.`)) return;
    }
    if (action === "void") {
      reason = window.prompt(`Void ${ids.length} ${ids.length === 1 ? "line" : "lines"}? Voided lines stay in the ledger but are left out of every total.\n\nReason (optional):`, "");
      if (reason === null) return;
    }
    setBusy(label);
    setError(null);
    setNotice(null);
    const r = await adminRequest<{ done: number; skipped: string[] }>("/api/admin/accounting/bulk", { method: "POST", body: JSON.stringify({ action, ids, reason }) });
    setBusy(null);
    if (r.status === 401) return router.replace("/admin");
    if (!r.ok) return setError(r.error ?? "Could not update the lines");
    const skipped = r.data?.skipped.length ?? 0;
    setNotice(`${r.data?.done ?? 0} updated${skipped ? ` · ${skipped} skipped (${r.data!.skipped.some((s) => s.includes("closed")) ? "closed period" : "automatic income can only be voided"})` : ""}`);
    setSelected(new Set());
    onChanged();
  }

  function edit(r: LedgerRow) {
    setForm({ id: r.id, kind: r.kind, date: r.date, amount: (r.cents / 100).toFixed(2), category: r.category, party: r.party ?? "", method: r.method ?? "", reference: r.reference ?? "", notes: r.note ?? "" });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const sortBtn = (k: Sort["key"], children: React.ReactNode, className = "") => (
    <button type="button" className={`inline-flex items-center gap-1 uppercase hover:text-foreground ${className}`}
      onClick={() => setSort((s) => ({ key: k, dir: s.key === k ? (s.dir === 1 ? -1 : 1) : -1 }))}
      aria-label={`Sort by ${k}`}>
      {children}{sort.key === k ? (sort.dir === 1 ? <ArrowUp size={11} aria-hidden /> : <ArrowDown size={11} aria-hidden />) : null}
    </button>
  );

  const rowActions = (r: LedgerRow) => {
    const locked = isLocked(r);
    if (locked) return <span title={`Closed period (through ${closed})`} className="inline-flex text-faint"><Lock size={13} aria-label="Locked" /></span>;
    return (
      <span className="inline-flex gap-1">
        {r.source === "manual" && !r.voided ? (
          <button type="button" className="btn-ghost btn-sm !px-2" onClick={() => edit(r)} aria-label={`Edit ${r.ref}`} title="Edit"><Pencil size={12} aria-hidden /></button>
        ) : null}
        {r.voided ? (
          <button type="button" className="btn-ghost btn-sm !px-2" onClick={() => bulk("unvoid", [r.id], r.id)} aria-label={`Restore ${r.ref}`} title="Restore"><RotateCcw size={12} aria-hidden /></button>
        ) : (
          <button type="button" className="btn-ghost btn-sm !px-2" onClick={() => bulk("void", [r.id], r.id)} aria-label={`Void ${r.ref}`} title="Void"><Ban size={12} aria-hidden /></button>
        )}
        {r.source === "manual" ? (
          <button type="button" className="btn-ghost btn-sm !px-2 text-danger" onClick={() => bulk("delete", [r.id], r.id)} aria-label={`Delete ${r.ref}`} title="Delete"><Trash2 size={12} aria-hidden /></button>
        ) : null}
      </span>
    );
  };

  const rec = (r: LedgerRow) => r.voided ? <span className="text-faint">—</span> : (
    <button type="button" onClick={() => bulk(r.reconciled ? "unreconcile" : "reconcile", [r.id], `rec-${r.id}`)} disabled={busy === `rec-${r.id}`}
      aria-label={r.reconciled ? `Mark ${r.ref} not reconciled` : `Mark ${r.ref} reconciled`} title={r.reconciled ? "Reconciled" : "Not reconciled"}
      className={r.reconciled ? "text-ok" : "text-faint hover:text-foreground"}>
      {busy === `rec-${r.id}` ? <Loader2 size={15} className="animate-spin" aria-hidden /> : r.reconciled ? <CheckCircle2 size={15} aria-hidden /> : <Circle size={15} aria-hidden />}
    </button>
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-2xl text-sm text-muted">
          The general ledger. Paid sessions and courses post automatically when you confirm payment. Tick <CheckCircle2 size={12} className="inline" aria-label="reconciled" /> lines off against your Cash App or bank statement. Void a line to take it off the books without losing its history.
        </p>
        {!form ? <button type="button" className="btn-gold btn-sm" onClick={() => setForm(blankEntry())}><Plus size={14} aria-hidden /> New entry</button> : null}
      </div>

      {form ? <EntryForm key={form.id ?? "new"} initial={form} closedThrough={closed} onCancel={() => setForm(null)} onSaved={onChanged} /> : null}

      <div className="flex flex-wrap items-center gap-2">
        <div role="group" aria-label="Filter by type" className="flex flex-wrap gap-1.5">
          {(["all", ...KINDS] as const).map((k) => (
            <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)}
              className={`rounded-full border px-3 py-1.5 text-xs sm:text-sm ${kind === k ? "border-signal bg-signal/15 text-bright" : "border-border text-muted"}`}>
              {k === "all" ? "All" : k === "tax" ? "Taxes" : `${KIND_LABEL[k]}${k === "income" ? "" : "s"}`}
            </button>
          ))}
        </div>
        <select aria-label="Status" className="field !w-auto !py-1.5 text-sm" value={status} onChange={(e) => setStatus(e.target.value as Status)}>
          <option value="all">Any status</option>
          <option value="open">Not reconciled</option>
          <option value="reconciled">Reconciled</option>
          <option value="voided">Voided</option>
        </select>
        <select aria-label="Category" className="field !w-auto max-w-[12rem] !py-1.5 text-sm" value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="">All categories</option>
          {categories.map((c) => <option key={c}>{c}</option>)}
        </select>
        <input type="search" aria-label="Search the ledger" placeholder="Search memo, ref, amount…" className="field !py-1.5 max-w-xs flex-1 text-sm" value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>

      {error ? <p role="alert" className="rounded-lg border border-danger/40 bg-danger/10 px-3 py-2 text-sm text-danger">{error}</p> : null}
      {notice ? <p role="status" className="rounded-lg border border-ok/40 bg-ok/10 px-3 py-2 text-sm text-ok">{notice}</p> : null}

      {sel.length > 0 ? (
        <div className="sticky top-2 z-20 flex flex-wrap items-center gap-2 rounded-xl border border-signal/50 bg-surface/95 p-2.5 text-sm shadow-lg backdrop-blur">
          <span className="px-1 text-foreground">{sel.length} selected</span>
          <span className="text-faint">· {acct(sel.reduce((t, r) => t + (r.voided ? 0 : r.kind === "income" ? r.cents : -r.cents), 0))}</span>
          <span className="flex flex-1 flex-wrap justify-end gap-1.5">
            <button type="button" className="btn-ghost btn-sm" disabled={!!busy} onClick={() => bulk("reconcile", sel.map((r) => r.id), "bulk")}><CheckCircle2 size={13} aria-hidden /> Reconcile</button>
            <button type="button" className="btn-ghost btn-sm" disabled={!!busy} onClick={() => bulk("unreconcile", sel.map((r) => r.id), "bulk")}><Circle size={13} aria-hidden /> Unreconcile</button>
            <button type="button" className="btn-ghost btn-sm" disabled={!!busy} onClick={() => bulk("void", sel.filter((r) => !r.voided).map((r) => r.id), "bulk")}><Ban size={13} aria-hidden /> Void</button>
            {sel.some((r) => r.voided) ? <button type="button" className="btn-ghost btn-sm" disabled={!!busy} onClick={() => bulk("unvoid", sel.filter((r) => r.voided).map((r) => r.id), "bulk")}><RotateCcw size={13} aria-hidden /> Restore</button> : null}
            {selManual.length ? <button type="button" className="btn-ghost btn-sm text-danger" disabled={!!busy} onClick={() => bulk("delete", selManual.map((r) => r.id), "bulk")}><Trash2 size={13} aria-hidden /> Delete {selManual.length}</button> : null}
            <button type="button" className="btn-ghost btn-sm !px-2.5" onClick={() => setSelected(new Set())} aria-label="Clear selection"><X size={13} aria-hidden /></button>
          </span>
          {busy === "bulk" ? <Loader2 size={14} className="animate-spin text-signal" aria-hidden /> : null}
        </div>
      ) : null}

      {rows.length === 0 ? (
        <EmptyState title={data.ledger.length === 0 ? "Nothing recorded in this period" : "No lines match"} />
      ) : (
        <>
          {/* Desktop: a real ledger table */}
          <div className="arcane-card static hidden overflow-x-auto md:block">
            <table className="w-full min-w-[920px] text-sm">
              <thead>
                <tr className="border-b border-border text-left text-[11px] tracking-wider text-faint">
                  <th className="w-9 px-3 py-2.5"><input type="checkbox" aria-label="Select all shown" checked={allShownSelected} onChange={toggleAll} className="accent-[var(--accent-signal)]" /></th>
                  <th className="px-2 py-2.5 font-normal">{sortBtn("date", "Date")}</th>
                  <th className="px-2 py-2.5 font-normal uppercase">Ref</th>
                  <th className="px-2 py-2.5 font-normal uppercase">Description</th>
                  <th className="px-2 py-2.5 font-normal uppercase">Category</th>
                  <th className="px-2 py-2.5 text-right font-normal">{sortBtn("amount", "In", "justify-end")}</th>
                  <th className="px-2 py-2.5 text-right font-normal uppercase">Out</th>
                  <th className="px-2 py-2.5 text-right font-normal uppercase">Balance</th>
                  <th className="px-2 py-2.5 text-center font-normal uppercase" title="Reconciled">Rec</th>
                  <th className="px-3 py-2.5" />
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id} className={`border-b border-border/50 align-top last:border-0 hover:bg-surface-muted/40 ${selected.has(r.id) ? "bg-signal/5" : ""} ${r.voided ? "opacity-50" : ""}`}>
                    <td className="px-3 py-2.5"><input type="checkbox" aria-label={`Select ${r.ref}`} checked={selected.has(r.id)} onChange={() => toggle(r.id)} className="accent-[var(--accent-signal)]" /></td>
                    <td className="whitespace-nowrap px-2 py-2.5 tabular-nums text-muted">{r.date}</td>
                    <td className="whitespace-nowrap px-2 py-2.5 font-mono text-xs text-faint">{r.ref}</td>
                    <td className="px-2 py-2.5">
                      <p className={`text-foreground ${r.voided ? "line-through" : ""}`}>{r.title}</p>
                      <p className="text-xs text-faint">
                        {[r.party, r.method, r.reference ? `#${r.reference}` : null].filter(Boolean).join(" · ")}
                        {r.source !== "manual" ? <span className="ml-1 badge badge-confirmed !py-0 !text-[10px]">{SOURCE_LABEL[r.source]}</span> : null}
                        {r.voided ? <span className="ml-1 badge badge-cancelled !py-0 !text-[10px]">VOID{r.void_reason ? `: ${r.void_reason}` : ""}</span> : null}
                      </p>
                      {r.flag && !r.voided ? <p className="text-xs text-[#e6c86e]">{r.flag}</p> : null}
                    </td>
                    <td className="px-2 py-2.5 text-muted">{r.category}</td>
                    <td className="whitespace-nowrap px-2 py-2.5 text-right tabular-nums text-ok">{r.kind === "income" ? usd(r.cents) : ""}</td>
                    <td className="whitespace-nowrap px-2 py-2.5 text-right tabular-nums text-danger">{r.kind !== "income" ? usd(r.cents) : ""}</td>
                    <td className={`whitespace-nowrap px-2 py-2.5 text-right tabular-nums ${r.balance < 0 ? "text-danger" : "text-foreground"}`}>{sort.key === "date" ? acct(r.balance) : ""}</td>
                    <td className="px-2 py-2.5 text-center">{rec(r)}</td>
                    <td className="whitespace-nowrap px-3 py-2 text-right">{rowActions(r)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-border font-medium">
                  <td colSpan={5} className="px-3 py-3 text-right text-xs uppercase tracking-wider text-faint">
                    Totals · {rows.length} {rows.length === 1 ? "line" : "lines"}{rows.length !== live.length ? ` (${rows.length - live.length} void)` : ""}
                  </td>
                  <td className="px-2 py-3 text-right tabular-nums text-ok">{usd(totalIn)}</td>
                  <td className="px-2 py-3 text-right tabular-nums text-danger">{usd(totalOut)}</td>
                  <td className={`px-2 py-3 text-right tabular-nums ${totalIn - totalOut < 0 ? "text-danger" : "text-bright"}`}>{acct(totalIn - totalOut)}</td>
                  <td colSpan={2} />
                </tr>
              </tfoot>
            </table>
          </div>

          {/* Phones: cards */}
          <div className="space-y-2.5 md:hidden">
            <div className="flex items-center justify-between text-sm">
              <label className="flex items-center gap-2 text-muted">
                <input type="checkbox" checked={allShownSelected} onChange={toggleAll} className="accent-[var(--accent-signal)]" /> Select all
              </label>
              <span className="text-muted">Net <span className={totalIn - totalOut < 0 ? "text-danger" : "text-foreground"}>{acct(totalIn - totalOut)}</span></span>
            </div>
            {rows.map((r) => (
              <div key={r.id} className={`arcane-card static p-3.5 ${r.voided ? "opacity-55" : ""} ${selected.has(r.id) ? "!border-signal/60" : ""}`}>
                <div className="flex items-start gap-3">
                  <input type="checkbox" aria-label={`Select ${r.ref}`} checked={selected.has(r.id)} onChange={() => toggle(r.id)} className="mt-1 accent-[var(--accent-signal)]" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className={`break-words font-medium text-foreground ${r.voided ? "line-through" : ""}`}>{r.title}</p>
                      <p className={`shrink-0 font-display text-lg tabular-nums ${r.kind === "income" ? "text-ok" : "text-danger"}`}>{r.kind === "income" ? "+" : "−"}{usd(r.cents)}</p>
                    </div>
                    <p className="mt-0.5 break-words text-xs text-muted">
                      <span className="font-mono text-faint">{r.ref}</span> · {prettyDate(r.date)} · {r.category}{r.party ? ` · ${r.party}` : ""}
                    </p>
                    {r.flag && !r.voided ? <p className="mt-1 text-xs text-[#e6c86e]">{r.flag}</p> : null}
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      {r.source !== "manual" ? <span className="badge badge-confirmed">{SOURCE_LABEL[r.source]}</span> : null}
                      {r.kind !== "income" ? <span className="badge badge-cancelled">{KIND_LABEL[r.kind]}</span> : null}
                      {r.voided ? <span className="badge badge-cancelled">VOID</span> : null}
                      <span className="ml-auto flex items-center gap-2">{rec(r)}{rowActions(r)}</span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {data.ledger_total > data.ledger.length ? (
            <p className="text-sm text-muted">Showing the latest {data.ledger.length} of {data.ledger_total} lines. Export the CSV for everything.</p>
          ) : null}
        </>
      )}
    </div>
  );
}
