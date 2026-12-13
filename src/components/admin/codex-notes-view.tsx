"use client";

import Link from "next/link";
import { useState } from "react";
import { adminRequest, useAdminData } from "@/components/admin/api";
import { ErrorState, LoadingState, PageHeader } from "@/components/admin/ui";
import { Switch } from "@/components/admin/editor-bits";
import { BIBLIOGRAPHY } from "@/lib/codex/bibliography";
import { CLASS_LABEL, type HistoricalClass } from "@/lib/codex/types";

interface Note { id: string; title: string; body: string; classification: HistoricalClass; sources: string[]; verified: boolean; published: boolean }

function NoteCard({ note, onSaved }: { note: Note; onSaved: (n: Note) => void }) {
  const [draft, setDraft] = useState(note);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const dirty = JSON.stringify(draft) !== JSON.stringify(note);

  async function save() {
    setBusy(true); setMsg(null);
    const r = await adminRequest<Note>(`/api/admin/codex/notes/${note.id}`, {
      method: "PATCH",
      body: JSON.stringify({ title: draft.title, body: draft.body, classification: draft.classification, sources: draft.sources, verified: draft.verified, published: draft.published }),
    });
    setBusy(false);
    if (r.ok && r.data) { onSaved(r.data); setDraft(r.data); setMsg("Saved"); } else setMsg(r.error);
  }

  return (
    <section className="arcane-card static space-y-4 p-5 sm:p-6">
      <input className="field font-display text-xl" value={draft.title} maxLength={160} onChange={(e) => setDraft({ ...draft, title: e.target.value })} aria-label="Title" />
      <textarea className="field min-h-32" value={draft.body} maxLength={5000} onChange={(e) => setDraft({ ...draft, body: e.target.value })} aria-label="Text" />
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block"><span className="label">Classification</span>
          <select className="field" value={draft.classification} onChange={(e) => setDraft({ ...draft, classification: e.target.value as HistoricalClass })}>
            {(Object.keys(CLASS_LABEL) as HistoricalClass[]).map((c) => (<option key={c} value={c}>{CLASS_LABEL[c]}</option>))}
          </select>
        </label>
        <label className="block"><span className="label">Source ids (comma separated)</span>
          <input className="field" value={draft.sources.join(", ")} onChange={(e) => setDraft({ ...draft, sources: e.target.value.split(",").map((s) => s.trim()).filter(Boolean) })} />
        </label>
      </div>
      <p className="text-xs text-faint">{draft.sources.length ? draft.sources.map((s) => BIBLIOGRAPHY[s] ?? `${s} (not in the bibliography)`).join(" · ") : "No sources cited."}</p>
      <div className="flex flex-wrap items-center gap-6">
        <Switch on={draft.verified} onChange={(v) => setDraft({ ...draft, verified: v })} label="Citations verified" />
        <Switch on={draft.published} onChange={(v) => setDraft({ ...draft, published: v })} label="Shown on the site" />
        <button type="button" className="btn-gold btn-sm" disabled={!dirty || busy} onClick={save}>{busy ? "Saving…" : "Save"}</button>
        {msg ? <span role="status" className="text-sm text-muted">{msg}</span> : null}
      </div>
    </section>
  );
}

interface Shared { id: string; label: string; birth_name: string; birth_date: string; hebrew_name: string | null; shared_at: string; client: { name: string; email: string } | { name: string; email: string }[] | null }

function SharedProfiles() {
  const { data } = useAdminData<Shared[]>("/api/admin/codex/shared");
  if (!data) return null;
  return (
    <section className="mb-12" aria-label="Shared with you">
      <h2 className="mb-2 text-2xl text-foreground">Shared with you</h2>
      <p className="mb-4 max-w-2xl text-sm text-muted">Names and birth dates clients have chosen to share before a session. They can stop sharing at any time, and it disappears from here when they do.</p>
      {data.length === 0 ? <p className="text-muted">Nothing shared yet.</p> : (
        <ul className="space-y-3">
          {data.map((p) => {
            const c = Array.isArray(p.client) ? p.client[0] : p.client;
            return (
              <li key={p.id} className="arcane-card static flex flex-wrap items-center justify-between gap-3 p-4">
                <div>
                  <p className="text-foreground">{p.birth_name} <span className="text-sm text-faint">({p.label})</span></p>
                  <p className="text-sm text-muted">Born {p.birth_date} · shared by {c?.name} · {new Date(p.shared_at).toLocaleDateString()}</p>
                </div>
                <Link href={`/admin/codex/shared/${p.id}`} className="btn-gold btn-sm">Open chart</Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

export function CodexNotesView() {
  const { data, error, loading, reload } = useAdminData<Note[]>("/api/admin/codex/notes");
  if (loading && !data) return <LoadingState />;
  if (error && !data) return <ErrorState message={error} onRetry={reload} />;
  return (
    <div>
      <PageHeader eyebrow="Numerology" title="Codex" />
      <SharedProfiles />
      <h2 className="mb-2 text-2xl text-foreground">Source notes</h2>
      <p className="mb-8 max-w-2xl text-muted">These notes appear beside the Codex. Mark what each one rests on, list its sources, and tick &ldquo;Citations verified&rdquo; only after you have checked them against the books. Unverified notes are labelled as such to visitors.</p>
      <div className="space-y-6">{(data ?? []).map((n) => (<NoteCard key={n.id} note={n} onSaved={() => {}} />))}</div>
    </div>
  );
}
