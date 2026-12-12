"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Pause, Pencil, Play, Plus, Repeat, Send, Trash2, X } from "lucide-react";
import { adminRequest, useAdminData } from "@/components/admin/api";
import { EmptyState, ErrorState, LoadingState } from "@/components/admin/ui";
import { FREQUENCIES, PAYMENT_METHODS, categoriesFor } from "@/lib/accounting-constants";
import { prettyDate, usd, type Frequency, type RecurringItem } from "@/components/admin/accounting-types";

interface Form { id: string | null; name: string; kind: "income" | "expense"; category: string; amount: string; party: string; method: string; frequency: Frequency; next_date: string; end_date: string }
const blank = (): Form => ({ id: null, name: "", kind: "expense", category: categoriesFor("expense")[0], amount: "", party: "", method: "", frequency: "monthly", next_date: new Date().toLocaleDateString("en-CA"), end_date: "" });
const FREQ = Object.fromEntries(FREQUENCIES) as Record<Frequency, string>;

export function AccountingRecurring({ onChanged }: { onChanged: () => void }) {
  const router = useRouter();
  const { data, error, loading, reload } = useAdminData<{ items: RecurringItem[]; today: string }>("/api/admin/accounting/recurring");
  const [form, setForm] = useState<Form | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function call(key: string, url: string, init: RequestInit, done?: (d: unknown) => string) {
    setBusy(key);
    setMsg(null);
    const r = await adminRequest<unknown>(url, init);
    setBusy(null);
    if (r.status === 401) return router.replace("/admin");
    if (!r.ok) return setMsg({ ok: false, text: r.error ?? "Something went wrong" });
    if (done) setMsg({ ok: true, text: done(r.data) });
    reload();
    onChanged();
    return true;
  }

  async function save() {
    if (!form) return;
    const body = { name: form.name, kind: form.kind, category: form.category, amount_usd: form.amount, party: form.party, payment_method: form.method, frequency: form.frequency, next_date: form.next_date, end_date: form.end_date || null };
    const ok = await call("save", form.id ? `/api/admin/accounting/recurring/${form.id}` : "/api/admin/accounting/recurring", { method: form.id ? "PATCH" : "POST", body: JSON.stringify(body) });
    if (ok) setForm(null);
  }

  const posted = (d: unknown) => {
    const r = d as { posted: number; skipped: string[] };
    return `Posted ${r.posted} ${r.posted === 1 ? "entry" : "entries"} to the ledger${r.skipped.length ? ` · skipped ${r.skipped.length} in a closed period` : ""}`;
  };
  const due = data?.items.filter((i) => i.due) ?? [];
  const monthly = (data?.items ?? []).filter((i) => i.active && i.kind === "expense")
    .reduce((t, i) => t + Number(i.amount_usd) * 100 * ({ weekly: 52 / 12, monthly: 1, quarterly: 1 / 3, yearly: 1 / 12 }[i.frequency]), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-xl text-sm text-muted">
          Bills and income that repeat: hosting, subscriptions, insurance, a regular client. When one comes due, post it and it lands in the ledger as a normal entry.
        </p>
        <div className="flex gap-2">
          {due.length ? (
            <button type="button" className="btn-gold btn-sm" disabled={!!busy} onClick={() => call("all", "/api/admin/accounting/recurring/post", { method: "POST", body: "{}" }, posted)}>
              {busy === "all" ? <Loader2 size={14} className="animate-spin" aria-hidden /> : <Send size={14} aria-hidden />} Post all due ({due.length})
            </button>
          ) : null}
          {!form ? <button type="button" className="btn-ghost btn-sm" onClick={() => setForm(blank())}><Plus size={14} aria-hidden /> New recurring</button> : null}
        </div>
      </div>

      {msg ? <p role={msg.ok ? "status" : "alert"} className={`rounded-lg border px-3 py-2 text-sm ${msg.ok ? "border-ok/40 bg-ok/10 text-ok" : "border-danger/40 bg-danger/10 text-danger"}`}>{msg.text}</p> : null}

      {form ? (
        <div className="arcane-card static space-y-4 p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <h3 className="text-xl text-foreground">{form.id ? "Edit recurring entry" : "New recurring entry"}</h3>
            <button type="button" className="btn-ghost btn-sm !px-2.5" onClick={() => setForm(null)} aria-label="Close"><X size={14} aria-hidden /></button>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="label" htmlFor="rc-name">Name</label>
              <input id="rc-name" className="field" maxLength={120} placeholder="e.g. Vercel hosting" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div>
              <label className="label" htmlFor="rc-kind">Type</label>
              <select id="rc-kind" className="field" value={form.kind} onChange={(e) => { const k = e.target.value as Form["kind"]; setForm({ ...form, kind: k, category: categoriesFor(k)[0] }); }}>
                <option value="expense">Expense</option>
                <option value="income">Income</option>
              </select>
            </div>
            <div>
              <label className="label" htmlFor="rc-amt">Amount (USD)</label>
              <input id="rc-amt" inputMode="decimal" className="field tabular-nums" placeholder="0.00" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value.replace(/[$,\s]/g, "") })} />
            </div>
            <div>
              <label className="label" htmlFor="rc-cat">Category</label>
              <select id="rc-cat" className="field" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                {categoriesFor(form.kind).map((c) => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="rc-freq">Repeats</label>
              <select id="rc-freq" className="field" value={form.frequency} onChange={(e) => setForm({ ...form, frequency: e.target.value as Frequency })}>
                {FREQUENCIES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="rc-next">Next date</label>
              <input id="rc-next" type="date" className="field" value={form.next_date} onChange={(e) => setForm({ ...form, next_date: e.target.value })} />
            </div>
            <div>
              <label className="label" htmlFor="rc-end">Ends (optional)</label>
              <input id="rc-end" type="date" className="field" value={form.end_date} onChange={(e) => setForm({ ...form, end_date: e.target.value })} />
            </div>
            <div>
              <label className="label" htmlFor="rc-method">Payment method</label>
              <select id="rc-method" className="field" value={form.method} onChange={(e) => setForm({ ...form, method: e.target.value })}>
                <option value="">Not set</option>
                {PAYMENT_METHODS.map((m) => <option key={m}>{m}</option>)}
              </select>
            </div>
            <div className="sm:col-span-3">
              <label className="label" htmlFor="rc-party">{form.kind === "expense" ? "Payee" : "From"}</label>
              <input id="rc-party" className="field" maxLength={200} value={form.party} onChange={(e) => setForm({ ...form, party: e.target.value })} />
            </div>
          </div>
          <p className="text-xs text-faint">Tip: for monthly bills pick a day from 1 to 28 so the date never shifts in short months.</p>
          <div className="flex gap-2">
            <button type="button" className="btn-gold btn-sm" onClick={save} disabled={busy === "save" || !form.name.trim() || !form.amount}>
              {busy === "save" ? <Loader2 size={14} className="animate-spin" aria-hidden /> : null} Save
            </button>
            <button type="button" className="btn-ghost btn-sm" onClick={() => setForm(null)}>Cancel</button>
          </div>
        </div>
      ) : null}

      {loading && !data ? <LoadingState /> : error && !data ? <ErrorState message={error} onRetry={reload} /> : data && data.items.length === 0 ? (
        <EmptyState title="No recurring entries yet" hint="Add your regular bills so you never forget to record them." />
      ) : data ? (
        <>
          <p className="text-sm text-muted">Fixed costs about <span className="text-foreground">{usd(Math.round(monthly))}</span> a month ({usd(Math.round(monthly * 12))} a year).</p>
          <ul className="space-y-2.5">
            {data.items.map((i) => (
              <li key={i.id} className={`arcane-card static flex flex-wrap items-center gap-3 p-3.5 sm:p-4 ${!i.active ? "opacity-55" : ""} ${i.due ? "!border-signal/60" : ""}`}>
                <Repeat size={16} className="shrink-0 text-signal" aria-hidden />
                <div className="min-w-0 flex-1">
                  <p className="break-words font-medium text-foreground">{i.name}</p>
                  <p className="text-xs text-muted">
                    {FREQ[i.frequency]} · {i.category}{i.party ? ` · ${i.party}` : ""} ·{" "}
                    {i.active ? <>next <span className={i.due ? "text-[#e6c86e]" : "text-foreground"}>{prettyDate(i.next_date)}</span></> : "paused"}
                    {i.end_date ? ` · ends ${prettyDate(i.end_date)}` : ""}
                  </p>
                </div>
                <p className={`font-display text-lg tabular-nums ${i.kind === "income" ? "text-ok" : "text-danger"}`}>{i.kind === "income" ? "+" : "−"}{usd(Math.round(Number(i.amount_usd) * 100))}</p>
                <span className="flex gap-1">
                  {i.due ? (
                    <button type="button" className="btn-gold btn-sm" disabled={!!busy} onClick={() => call(i.id, "/api/admin/accounting/recurring/post", { method: "POST", body: JSON.stringify({ id: i.id }) }, posted)}>
                      {busy === i.id ? <Loader2 size={13} className="animate-spin" aria-hidden /> : <Send size={13} aria-hidden />} Post
                    </button>
                  ) : null}
                  <button type="button" className="btn-ghost btn-sm !px-2.5" title={i.active ? "Pause" : "Resume"} aria-label={i.active ? `Pause ${i.name}` : `Resume ${i.name}`} disabled={!!busy}
                    onClick={() => call(`p-${i.id}`, `/api/admin/accounting/recurring/${i.id}`, { method: "PATCH", body: JSON.stringify({ active: !i.active }) })}>
                    {i.active ? <Pause size={13} aria-hidden /> : <Play size={13} aria-hidden />}
                  </button>
                  <button type="button" className="btn-ghost btn-sm !px-2.5" title="Edit" aria-label={`Edit ${i.name}`}
                    onClick={() => setForm({ id: i.id, name: i.name, kind: i.kind, category: i.category, amount: Number(i.amount_usd).toFixed(2), party: i.party ?? "", method: i.payment_method ?? "", frequency: i.frequency, next_date: i.next_date, end_date: i.end_date ?? "" })}>
                    <Pencil size={13} aria-hidden />
                  </button>
                  <button type="button" className="btn-ghost btn-sm !px-2.5 text-danger" title="Delete" aria-label={`Delete ${i.name}`} disabled={!!busy}
                    onClick={() => window.confirm(`Delete "${i.name}"? Entries it already posted stay in the ledger.`) && call(`d-${i.id}`, `/api/admin/accounting/recurring/${i.id}`, { method: "DELETE" })}>
                    <Trash2 size={13} aria-hidden />
                  </button>
                </span>
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </div>
  );
}
