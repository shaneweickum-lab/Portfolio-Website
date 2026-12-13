"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Reveal } from "@/components/magic/reveal";
import { PageSkeleton } from "@/components/client/skeleton";
import { ErrorNote, PageHeader } from "@/components/client/page-header";
import { api } from "@/components/client/api";
import { NumerologyTabs } from "@/components/client/numerology-tabs";
import { CodexConstellation } from "@/components/numerology/codex-constellation";

interface Profile { id: string; label: string; birth_name: string; birth_date: string; hebrew_name: string | null; is_self: boolean; shared_at: string | null }
const EMPTY = { label: "", birth_name: "", birth_date: "", hebrew_name: "", is_self: false };
const MAX = 6;

export default function CodexPage() {
  const [list, setList] = useState<Profile[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState<(typeof EMPTY & { id?: string }) | null>(null);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    api<Profile[]>("/api/client/codex").then((d) => !cancelled && setList(d)).catch((e) => !cancelled && setError(e instanceof Error ? e.message : "Failed to load"));
    return () => { cancelled = true; };
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!form) return;
    setBusy(true); setFormError(null);
    try {
      const body = JSON.stringify({ label: form.label, birth_name: form.birth_name, birth_date: form.birth_date, hebrew_name: form.hebrew_name, is_self: form.is_self });
      const saved = form.id
        ? await api<Profile>(`/api/client/codex/${form.id}`, { method: "PATCH", body })
        : await api<Profile>("/api/client/codex", { method: "POST", body });
      setList((l) => {
        const rest = (l ?? []).filter((p) => p.id !== saved.id).map((p) => (saved.is_self ? { ...p, is_self: false } : p));
        return [saved, ...rest].sort((a, b) => Number(b.is_self) - Number(a.is_self));
      });
      setForm(null);
    } catch (err) { setFormError(err instanceof Error ? err.message : "Could not save"); }
    finally { setBusy(false); }
  }

  async function toggleShare(p: Profile) {
    const sharing = !p.shared_at;
    if (sharing && !window.confirm(`Share “${p.label}” (${p.birth_name}, born ${p.birth_date}) with Shane? He will be able to see this name, date of birth and the chart worked from them, until you stop sharing.`)) return;
    try {
      const saved = await api<Profile>(`/api/client/codex/${p.id}`, { method: "PATCH", body: JSON.stringify({ shared: sharing }) });
      setList((l) => (l ?? []).map((x) => (x.id === saved.id ? saved : x)));
    } catch (err) { setError(err instanceof Error ? err.message : "Could not update sharing"); }
  }

  async function remove(p: Profile) {
    if (!window.confirm(`Delete the profile “${p.label}”? This cannot be undone.`)) return;
    try { await api(`/api/client/codex/${p.id}`, { method: "DELETE" }); setList((l) => (l ?? []).filter((x) => x.id !== p.id)); }
    catch (err) { setError(err instanceof Error ? err.message : "Could not delete"); }
  }

  if (error && !list) return <ErrorNote message={error} />;
  if (!list) return <PageSkeleton />;

  const people = list.map((p) => ({ name: p.birth_name, dob: p.birth_date }));
  return (
    <div>
      <PageHeader eyebrow="Numerology" title="My people" subtitle="Save the names and birth dates you return to, and open a full chart or printable report for any of them. Only you can see these; delete them whenever you like." />
      <NumerologyTabs />
      {error ? <ErrorNote message={error} /> : null}

      <div className="space-y-4">
        {list.map((p) => (
          <Reveal key={p.id}>
            <div className="arcane-card static flex flex-wrap items-center justify-between gap-4 p-5">
              <div>
                <p className="font-display text-xl text-foreground">{p.label}{p.is_self ? <span className="ml-2 text-xs uppercase tracking-widest text-faint">you</span> : null}</p>
                <p className="text-sm text-muted">{p.birth_name} · {p.birth_date}{p.hebrew_name ? ` · ${p.hebrew_name}` : ""}</p>
                <p className="mt-1 text-xs text-faint">{p.shared_at ? `Shared with Shane since ${new Date(p.shared_at).toLocaleDateString()}. Only you can stop this.` : "Private to you."}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link href={`/client/codex/${p.id}`} className="btn-gold btn-sm">Open report</Link>
                <button type="button" className="btn-ghost btn-sm" aria-pressed={!!p.shared_at} onClick={() => toggleShare(p)}>{p.shared_at ? "Stop sharing" : "Share with Shane"}</button>
                <button type="button" className="btn-ghost btn-sm" onClick={() => setForm({ id: p.id, label: p.label, birth_name: p.birth_name, birth_date: p.birth_date, hebrew_name: p.hebrew_name ?? "", is_self: p.is_self })}>Edit</button>
                <button type="button" className="btn-ghost btn-sm" onClick={() => remove(p)}>Delete</button>
              </div>
            </div>
          </Reveal>
        ))}
        {list.length === 0 && !form ? <p className="text-muted">Nothing saved yet. Add yourself, or someone whose chart you would like to keep.</p> : null}
      </div>

      {form ? (
        <form onSubmit={save} className="arcane-card static mt-6 space-y-4 p-5 sm:p-6">
          <h2 className="text-2xl text-foreground">{form.id ? "Edit profile" : "New profile"}</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block"><span className="label">Label</span><input className="field" required maxLength={60} value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} placeholder="Me, Mum, Alex…" /></label>
            <label className="block"><span className="label">Full birth name</span><input className="field" required maxLength={120} value={form.birth_name} onChange={(e) => setForm({ ...form, birth_name: e.target.value })} /></label>
            <label className="block"><span className="label">Date of birth</span><input className="field" type="date" required value={form.birth_date} onChange={(e) => setForm({ ...form, birth_date: e.target.value })} /></label>
            <label className="block"><span className="label">Hebrew spelling (optional)</span><input className="field" dir="rtl" lang="he" maxLength={60} value={form.hebrew_name} onChange={(e) => setForm({ ...form, hebrew_name: e.target.value })} /></label>
          </div>
          <label className="flex items-center gap-2 text-sm text-muted"><input type="checkbox" checked={form.is_self} onChange={(e) => setForm({ ...form, is_self: e.target.checked })} /> This profile is me</label>
          <p className="text-xs text-faint">Only save details of someone else if they are happy for you to. Their name and date of birth are stored in your account and included in your data export.</p>
          {formError ? <p role="alert" className="text-sm text-danger">{formError}</p> : null}
          <div className="flex gap-3">
            <button type="submit" className="btn-gold" disabled={busy}>{busy ? "Saving…" : "Save"}</button>
            <button type="button" className="btn-ghost" onClick={() => { setForm(null); setFormError(null); }}>Cancel</button>
          </div>
        </form>
      ) : list.length < MAX ? (
        <p className="mt-6"><button type="button" className="btn-ghost" onClick={() => setForm({ ...EMPTY, is_self: !list.some((p) => p.is_self) })}>Add a profile</button></p>
      ) : <p className="mt-6 text-sm text-muted">You have saved the most profiles you can ({MAX}).</p>}

      {list.length >= 2 ? (
        <section className="mt-12">
          <h2 className="mb-4 text-2xl text-foreground">How your people relate</h2>
          <CodexConstellation initial={people} />
        </section>
      ) : null}
    </div>
  );
}
