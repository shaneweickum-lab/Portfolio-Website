"use client";

import { useState } from "react";
import { adminRequest, useAdminData } from "@/components/admin/api";
import { EmptyState, ErrorState, LoadingState, PageHeader } from "@/components/admin/ui";

type School = "magick" | "technology";
type Kind = "announcement" | "resource" | "note";
interface Post { id: string; school: School; kind: Kind; title: string; body: string; url: string | null; pinned: boolean; published: boolean; created_at: string }
const KINDS: { id: Kind; label: string; hint: string }[] = [
  { id: "announcement", label: "Announcement", hint: "A short update. Students get a notification." },
  { id: "resource", label: "Resource", hint: "A link or reference for the pinned shelf." },
  { id: "note", label: "Class note", hint: "Something you want this school's students to read." },
];
const blank = { kind: "announcement" as Kind, title: "", body: "", url: "", pinned: false, published: true };

/** The teacher's board: what each school's students see at the top of their classroom. */
export function ClassroomsAdmin() {
  const [school, setSchool] = useState<School>("magick");
  const list = useAdminData<Post[]>(`/api/admin/classroom?school=${school}`);
  const [draft, setDraft] = useState(blank);
  const [editing, setEditing] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault(); setMsg(null); setBusy(true);
    const body = JSON.stringify({ ...draft, school });
    const res = editing
      ? await adminRequest<Post>(`/api/admin/classroom/${editing}`, { method: "PUT", body })
      : await adminRequest<Post>("/api/admin/classroom", { method: "POST", body });
    setBusy(false);
    if (!res.ok) return setMsg(res.error ?? "That did not work");
    setDraft(blank); setEditing(null); list.reload();
  }
  async function remove(p: Post) {
    if (!window.confirm(`Delete "${p.title}" from the board?`)) return;
    const res = await adminRequest(`/api/admin/classroom/${p.id}`, { method: "DELETE" });
    if (!res.ok) return setMsg(res.error ?? "That did not work");
    list.setData((x) => (x ?? []).filter((y) => y.id !== p.id));
  }
  function edit(p: Post) { setEditing(p.id); setDraft({ kind: p.kind, title: p.title, body: p.body, url: p.url ?? "", pinned: p.pinned, published: p.published }); window.scrollTo({ top: 0, behavior: "smooth" }); }

  return (
    <>
      <PageHeader eyebrow="Teaching" title="Classroom boards" />
      <p className="mb-5 max-w-2xl text-sm text-muted">Each school&apos;s classroom has its own board. Only students with an open course in that school can see it.</p>
      <div className="mb-6 flex flex-wrap gap-2" role="tablist" aria-label="School">
        {(["magick", "technology"] as const).map((s) => (
          <button key={s} type="button" role="tab" aria-selected={school === s} onClick={() => { setSchool(s); setEditing(null); setDraft(blank); }}
            className={`rounded-full border px-4 py-1.5 text-sm ${school === s ? "border-signal bg-signal/15 text-bright" : "border-border text-muted hover:text-foreground"}`}>
            {s === "magick" ? "School of Magick" : "School of Technology"}
          </button>
        ))}
      </div>

      <form onSubmit={save} className="arcane-card static mb-8 max-w-2xl space-y-4 p-5">
        <p className="eyebrow">{editing ? "Edit post" : "New post"}</p>
        {msg ? <p role="alert" className="text-sm text-danger">{msg}</p> : null}
        <div className="flex flex-wrap gap-2">
          {KINDS.map((k) => (
            <button key={k.id} type="button" aria-pressed={draft.kind === k.id} onClick={() => setDraft({ ...draft, kind: k.id })}
              className={`rounded-full border px-3 py-1 text-sm ${draft.kind === k.id ? "border-signal bg-signal/15 text-bright" : "border-border text-muted"}`}>{k.label}</button>
          ))}
        </div>
        <p className="text-xs text-faint">{KINDS.find((k) => k.id === draft.kind)?.hint}</p>
        <label className="block text-xs text-faint">Title<input className="field mt-1 w-full" maxLength={120} required value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} /></label>
        <label className="block text-xs text-faint">Text<textarea className="field mt-1 w-full" rows={4} maxLength={4000} value={draft.body} onChange={(e) => setDraft({ ...draft, body: e.target.value })} /></label>
        {draft.kind === "resource" && <label className="block text-xs text-faint">Link (https://…)<input className="field mt-1 w-full" type="url" value={draft.url} onChange={(e) => setDraft({ ...draft, url: e.target.value })} /></label>}
        <div className="flex flex-wrap gap-5 text-sm text-muted">
          <label className="flex items-center gap-2"><input type="checkbox" checked={draft.pinned} onChange={(e) => setDraft({ ...draft, pinned: e.target.checked })} /> Pin to the top</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={draft.published} onChange={(e) => setDraft({ ...draft, published: e.target.checked })} /> Visible to students</label>
        </div>
        <div className="flex gap-3">
          <button type="submit" disabled={busy || !draft.title.trim()} className="btn-gold btn-sm">{busy ? "Saving…" : editing ? "Save changes" : "Post to the board"}</button>
          {editing && <button type="button" className="btn-ghost btn-sm" onClick={() => { setEditing(null); setDraft(blank); }}>Cancel</button>}
        </div>
      </form>

      {list.loading && !list.data ? <LoadingState /> : list.error && !list.data ? <ErrorState message={list.error} onRetry={list.reload} /> : (list.data ?? []).length === 0 ? (
        <EmptyState title="The board is empty" hint="Post an announcement or pin a resource for this school's students." />
      ) : (
        <ul className="grid gap-3 lg:grid-cols-2">
          {(list.data ?? []).map((p) => (
            <li key={p.id} className="arcane-card static space-y-2 p-4">
              <p className="text-xs text-faint">{KINDS.find((k) => k.id === p.kind)?.label}{p.pinned ? " · Pinned" : ""}{p.published ? "" : " · Hidden"} · {new Date(p.created_at).toLocaleDateString("en-US")}</p>
              <p className="font-display text-xl text-foreground">{p.title}</p>
              {p.body ? <p className="whitespace-pre-wrap text-sm text-muted">{p.body}</p> : null}
              {p.url ? <p className="break-all text-sm text-ember">{p.url}</p> : null}
              <div className="flex gap-3"><button type="button" className="btn-ghost btn-sm" onClick={() => edit(p)}>Edit</button><button type="button" className="btn-ghost btn-danger btn-sm" onClick={() => remove(p)}>Delete</button></div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
