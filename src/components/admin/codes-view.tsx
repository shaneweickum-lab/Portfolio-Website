"use client";

import { useState } from "react";
import { Loader2, Plus } from "lucide-react";
import { adminRequest, useAdminData } from "@/components/admin/api";
import { EmptyState, ErrorState, LoadingState, PageHeader, one } from "@/components/admin/ui";

interface Code {
  id: string; code: string; description: string | null; kind: "free" | "percent" | "amount"; value: number | string;
  applies_to: "course" | "appointment" | "access"; service_id: string | null; service: { name: string } | { name: string }[] | null;
  course_id: string | null; max_uses: number | null; uses: number; expires_at: string | null; active: boolean;
  course: { title: string } | { title: string }[] | null;
}
interface Redemption { id: string; created_at: string; amount_before: number | string; amount_after: number | string; client: { name: string; email: string } | { name: string; email: string }[] | null }
interface ServiceOpt { id: string; name: string }
interface CourseOpt { id: string; title: string }

const label = (c: Pick<Code, "kind" | "value">) => (c.kind === "free" ? "Free access" : c.kind === "percent" ? `${Number(c.value)}% off` : `$${Number(c.value).toFixed(2)} off`);
const randomCode = () => {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no look-alikes (0/O, 1/I)
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
};
const status = (c: Code) =>
  !c.active ? "Off" : c.expires_at && new Date(c.expires_at) <= new Date() ? "Expired" : c.max_uses !== null && c.uses >= c.max_uses ? "Used up" : "Active";

export function CodesView() {
  const { data, setData, error, loading, reload } = useAdminData<Code[]>("/api/admin/codes");
  const { data: courses } = useAdminData<CourseOpt[]>("/api/admin/courses");
  const { data: services } = useAdminData<ServiceOpt[]>("/api/admin/services");
  const [form, setForm] = useState({ code: "", applies_to: "course", kind: "free", value: "", course_id: "", service_id: "", max_uses: "", expires_at: "", description: "" });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [who, setWho] = useState<Redemption[] | null>(null);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setMsg(null);
    const r = await adminRequest<Code>("/api/admin/codes", {
      method: "POST",
      body: JSON.stringify({ ...form, value: form.kind === "free" ? 0 : form.value, course_id: form.course_id || null, service_id: form.service_id || null, max_uses: form.max_uses || null, expires_at: form.expires_at ? new Date(form.expires_at + "T23:59:59").toISOString() : null }),
    });
    setBusy(false);
    if (!r.ok || !r.data) return setMsg(r.error ?? "Could not create the code");
    setData((p) => [r.data!, ...(p ?? [])]);
    setForm({ code: "", applies_to: "course", kind: "free", value: "", course_id: "", service_id: "", max_uses: "", expires_at: "", description: "" });
  }
  async function patch(c: Code, body: object) {
    setMsg(null);
    const r = await adminRequest<Partial<Code>>(`/api/admin/codes/${c.id}`, { method: "PATCH", body: JSON.stringify(body) });
    if (!r.ok) return setMsg(r.error ?? "Could not update");
    setData((p) => (p ?? []).map((x) => (x.id === c.id ? { ...x, ...r.data } : x)));
  }
  async function remove(c: Code) {
    if (!window.confirm(`Remove the code ${c.code}?`)) return;
    const r = await adminRequest(`/api/admin/codes/${c.id}`, { method: "DELETE" });
    if (!r.ok) return setMsg(r.error ?? "Could not remove");
    setData((p) => (p ?? []).filter((x) => x.id !== c.id));
  }
  async function toggleWho(c: Code) {
    if (open === c.id) return setOpen(null);
    setOpen(c.id); setWho(null);
    const r = await adminRequest<Redemption[]>(`/api/admin/codes/${c.id}`);
    setWho(r.data ?? []);
  }

  return (
    <>
      <PageHeader eyebrow="Access & offers" title="Codes" />
      <form onSubmit={create} className="arcane-card static mb-10 space-y-4 p-5 sm:p-6">
        <h2 className="eyebrow">✦ New code</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="pc-code" className="label">Code</label>
            <div className="flex gap-2">
              <input id="pc-code" className="field uppercase" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} maxLength={32} placeholder="WELCOME2027" autoComplete="off" />
              <button type="button" className="btn-ghost btn-sm shrink-0" onClick={() => setForm({ ...form, code: randomCode() })}>Generate</button>
            </div>
          </div>
          <div>
            <label htmlFor="pc-for" className="label">What it is for</label>
            <select id="pc-for" className="field" value={form.applies_to} onChange={(e) => setForm({ ...form, applies_to: e.target.value, kind: e.target.value === "access" ? "free" : form.kind })}>
              <option value="course">A course</option>
              <option value="appointment">A session booking</option>
              <option value="access">Friends access (an invitation)</option>
            </select>
          </div>
          <div>
            <label htmlFor="pc-kind" className="label">What it gives</label>
            <select id="pc-kind" className="field" disabled={form.applies_to === "access"} value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value })}>
              <option value="free">Free access</option>
              <option value="percent">Percentage off</option>
              <option value="amount">Dollar amount off</option>
            </select>
          </div>
          {form.kind !== "free" ? (
            <div>
              <label htmlFor="pc-val" className="label">{form.kind === "percent" ? "Percent off (1 to 100)" : "Dollars off"}</label>
              <input id="pc-val" className="field" inputMode="decimal" value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })} />
            </div>
          ) : null}
          {form.applies_to === "course" ? (
            <div>
              <label htmlFor="pc-course" className="label">Works for</label>
              <select id="pc-course" className="field" value={form.course_id} onChange={(e) => setForm({ ...form, course_id: e.target.value })}>
                <option value="">Any paid course</option>
                {(courses ?? []).map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
              </select>
            </div>
          ) : form.applies_to === "appointment" ? (
            <div>
              <label htmlFor="pc-service" className="label">Works for</label>
              <select id="pc-service" className="field" value={form.service_id} onChange={(e) => setForm({ ...form, service_id: e.target.value })}>
                <option value="">Any session</option>
                {(services ?? []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
          ) : null}
          <div>
            <label htmlFor="pc-max" className="label">How many times it can be used</label>
            <input id="pc-max" className="field" inputMode="numeric" value={form.max_uses} onChange={(e) => setForm({ ...form, max_uses: e.target.value })} placeholder="Leave empty for unlimited" />
          </div>
          <div>
            <label htmlFor="pc-exp" className="label">Last day it works <span className="normal-case tracking-normal text-faint">(optional)</span></label>
            <input id="pc-exp" type="date" className="field" value={form.expires_at} onChange={(e) => setForm({ ...form, expires_at: e.target.value })} />
          </div>
        </div>
        <div>
          <label htmlFor="pc-desc" className="label">Note to yourself <span className="normal-case tracking-normal text-faint">(optional)</span></label>
          <input id="pc-desc" className="field" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} maxLength={200} placeholder="Who or what this is for" />
        </div>
        {msg ? <p role="alert" className="text-sm text-danger">{msg}</p> : null}
        <button type="submit" className="btn-gold" disabled={busy}>
          {busy ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <Plus size={16} aria-hidden />} Create code
        </button>
        <p className="text-xs text-faint">Each person can use a code once. A code that covers the whole price unlocks the course or confirms the session straight away. A partial discount lowers the amount they are asked to pay. If a booking is cancelled or its hold runs out, the code\u2019s use is given back.</p>
      </form>

      {loading && !data ? <LoadingState /> : error && !data ? <ErrorState message={error} onRetry={reload} /> : (data ?? []).length === 0 ? (
        <EmptyState title="No codes yet" hint="Create one above and share it with the person you want to give access." />
      ) : (
        <ul className="space-y-4">
          {(data ?? []).map((c) => {
            const st = status(c);
            return (
              <li key={c.id} className="arcane-card static p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-mono text-xl tracking-wider text-foreground">{c.code}</p>
                    <p className="mt-1 text-sm text-muted">{c.applies_to === "access" ? "Friends access" : label(c)} · {c.applies_to === "access" ? "invitation" : c.applies_to === "appointment" ? (one(c.service)?.name ?? "any session") : (one(c.course)?.title ?? "any paid course")}</p>
                    {c.description ? <p className="mt-1 text-xs text-faint">{c.description}</p> : null}
                    <p className="mt-1 text-xs text-faint">
                      Used {c.uses}{c.max_uses !== null ? ` of ${c.max_uses}` : " (no limit)"}{c.expires_at ? ` · until ${new Date(c.expires_at).toLocaleDateString("en-US")}` : ""}
                    </p>
                  </div>
                  <span className={`rounded-full border px-3 py-1 text-xs ${st === "Active" ? "border-signal text-bright" : "border-border text-faint"}`}>{st}</span>
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <button type="button" className="btn-ghost btn-sm" onClick={() => patch(c, { active: !c.active })}>{c.active ? "Switch off" : "Switch on"}</button>
                  <button type="button" className="btn-ghost btn-sm" onClick={() => {
                    const v = window.prompt("How many times can this code be used in total? Leave empty for unlimited.", c.max_uses?.toString() ?? "");
                    if (v !== null) patch(c, { max_uses: v.trim() === "" ? null : Number(v) });
                  }}>Change limit</button>
                  <button type="button" className="btn-ghost btn-sm" aria-expanded={open === c.id} onClick={() => toggleWho(c)}>Who used it</button>
                  {c.uses === 0 ? <button type="button" className="btn-ghost btn-sm" onClick={() => remove(c)}>Remove</button> : null}
                </div>
                {open === c.id ? (
                  <ul className="mt-3 space-y-1 border-t border-white/10 pt-3 text-xs text-muted">
                    {who === null ? <li>Loading…</li> : who.length === 0 ? <li>Nobody yet.</li> : who.map((w) => {
                      const cl = one(w.client);
                      return <li key={w.id}>{cl?.name ?? "A student"} · <span className="break-all">{cl?.email}</span> · {new Date(w.created_at).toLocaleDateString("en-US")} · ${Number(w.amount_before).toFixed(2)} → ${Number(w.amount_after).toFixed(2)}</li>;
                    })}
                  </ul>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
