"use client";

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

export function CodexNotesView() {
  const { data, error, loading, reload } = useAdminData<Note[]>("/api/admin/codex/notes");
  if (loading && !data) return <LoadingState />;
  if (error && !data) return <ErrorState message={error} onRetry={reload} />;
  return (
    <div>
      <PageHeader eyebrow="Numerology" title="Codex notes" />
      <p className="mb-8 max-w-2xl text-muted">These notes appear beside the Codex. Mark what each one rests on, list its sources, and tick &ldquo;Citations verified&rdquo; only after you have checked them against the books. Unverified notes are labelled as such to visitors.</p>
      <div className="space-y-6">{(data ?? []).map((n) => (<NoteCard key={n.id} note={n} onSaved={() => {}} />))}</div>
    </div>
  );
}
