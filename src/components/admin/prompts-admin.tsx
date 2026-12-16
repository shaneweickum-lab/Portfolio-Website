"use client";

import { useState } from "react";
import { adminRequest, useAdminData } from "@/components/admin/api";
import { CommunityTabs } from "@/components/admin/community-tabs";
import { EmptyState, ErrorState, LoadingState, PageHeader } from "@/components/admin/ui";
import { assemblePrompt } from "@/data/patterns";

type Status = "pending" | "published" | "rejected";
interface Row {
  id: string; title: string; pattern: string | null; role: string | null; task: string; context: string | null; format: string | null; constraints: string | null;
  note: string; status: Status; review_note: string; created_at: string; author: { handle: string; display_name: string } | null;
}
const TABS: { id: Status; label: string }[] = [{ id: "pending", label: "Waiting" }, { id: "published", label: "Published" }, { id: "rejected", label: "Declined" }];

export function PromptsAdmin() {
  const [status, setStatus] = useState<Status>("pending");
  const list = useAdminData<Row[]>(`/api/admin/prompts?status=${status}`);
  const [msg, setMsg] = useState<string | null>(null);
  const [edits, setEdits] = useState<Record<string, { title: string; task: string; note: string }>>({});
  const get = (r: Row) => edits[r.id] ?? { title: r.title, task: r.task, note: "" };
  const set = (r: Row, patch: Partial<{ title: string; task: string; note: string }>) => setEdits((p) => ({ ...p, [r.id]: { ...get(r), ...patch } }));

  async function act(r: Row, action: "publish" | "reject" | "unpublish") {
    if (action === "unpublish" && !window.confirm(`Take "${r.title}" off the community list?`)) return;
    setMsg(null);
    const e = get(r);
    const res = await adminRequest(`/api/admin/prompts/${r.id}`, { method: "PATCH", body: JSON.stringify({ action, review_note: e.note, title: e.title, task: e.task }) });
    if (!res.ok) return setMsg(res.error ?? "That did not work");
    list.setData((p) => (p ?? []).filter((x) => x.id !== r.id));
  }

  return (
    <>
      <PageHeader eyebrow="Friends & chat" title="Community prompts" />
      <CommunityTabs active="prompts" />
      <p className="mb-5 max-w-2xl text-sm text-muted">Students send prompts they wrote. Approving one adds it to every student&apos;s Prompt Lab, credited to the author&apos;s display name. Check each one for passwords, personal details or anything you would not want shared before you publish.</p>
      <div className="mb-5 flex flex-wrap gap-2" role="tablist" aria-label="Prompt status">
        {TABS.map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={status === t.id} onClick={() => setStatus(t.id)}
            className={`rounded-full border px-4 py-1.5 text-sm ${status === t.id ? "border-signal bg-signal/15 text-bright" : "border-border text-muted hover:text-foreground"}`}>{t.label}</button>
        ))}
      </div>
      {msg ? <p role="alert" className="mb-4 text-sm text-danger">{msg}</p> : null}
      {list.loading && !list.data ? <LoadingState /> : list.error && !list.data ? <ErrorState message={list.error} onRetry={list.reload} /> : (list.data ?? []).length === 0 ? (
        <EmptyState title={status === "pending" ? "Nothing waiting" : "Nothing here yet"} hint={status === "pending" ? "Submitted prompts appear here." : undefined} />
      ) : (
        <ul className="grid gap-4 lg:grid-cols-2">
          {(list.data ?? []).map((r) => {
            const e = get(r);
            return (
              <li key={r.id} className="arcane-card static space-y-3 p-4 sm:p-5">
                <p className="text-xs text-faint">By {r.author ? `${r.author.display_name} @${r.author.handle}` : "a student without a friends profile"} · {new Date(r.created_at).toLocaleDateString("en-US")}</p>
                <pre className="max-h-64 overflow-auto whitespace-pre-wrap break-words rounded-lg border border-signal/15 bg-surface-muted p-3 font-sans text-sm text-foreground/90">{assemblePrompt({ ...r, task: e.task })}</pre>
                {r.note ? <p className="rounded-lg border border-signal/20 bg-surface-muted p-3 text-sm text-foreground">Their note: {r.note}</p> : null}
                {r.review_note && status !== "pending" ? <p className="text-sm text-muted">Your note: {r.review_note}</p> : null}
                {status === "pending" ? (
                  <>
                    <label className="block text-xs text-faint">Title
                      <input className="field mt-1 w-full" maxLength={120} value={e.title} onChange={(ev) => set(r, { title: ev.target.value })} />
                    </label>
                    <label className="block text-xs text-faint">Task
                      <textarea className="field mt-1 w-full" rows={3} maxLength={4000} value={e.task} onChange={(ev) => set(r, { task: ev.target.value })} />
                    </label>
                    <label className="block text-xs text-faint">Note to the author (required to decline)
                      <textarea className="field mt-1 w-full" rows={2} maxLength={500} value={e.note} onChange={(ev) => set(r, { note: ev.target.value })} />
                    </label>
                    <div className="flex flex-wrap gap-3">
                      <button type="button" className="btn-gold btn-sm" onClick={() => act(r, "publish")}>Publish</button>
                      <button type="button" className="btn-ghost btn-sm" onClick={() => act(r, "reject")}>Decline</button>
                    </div>
                  </>
                ) : status === "published" ? (
                  <button type="button" className="btn-ghost btn-sm" onClick={() => act(r, "unpublish")}>Unpublish</button>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
