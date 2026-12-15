"use client";

import { useState } from "react";
import { adminRequest, useAdminData } from "@/components/admin/api";
import { CommunityTabs } from "@/components/admin/community-tabs";
import { EmptyState, ErrorState, LoadingState, PageHeader } from "@/components/admin/ui";
import { SpreadBoard } from "@/components/studio/spread-board";
import type { SpreadPosition } from "@/data/spreads";
import { layout } from "@/lib/spread-def";

type Status = "pending" | "published" | "rejected";
interface Row {
  id: string; name: string; blurb: string; positions: SpreadPosition[]; note: string; status: Status; review_note: string; created_at: string;
  author: { handle: string; display_name: string } | null;
}
const TABS: { id: Status; label: string }[] = [{ id: "pending", label: "Waiting" }, { id: "published", label: "Published" }, { id: "rejected", label: "Declined" }];

export function SpreadsAdmin() {
  const [status, setStatus] = useState<Status>("pending");
  const list = useAdminData<Row[]>(`/api/admin/spreads?status=${status}`);
  const [msg, setMsg] = useState<string | null>(null);
  const [edits, setEdits] = useState<Record<string, { name: string; blurb: string; note: string }>>({});
  const get = (r: Row) => edits[r.id] ?? { name: r.name, blurb: r.blurb, note: "" };
  const set = (r: Row, patch: Partial<{ name: string; blurb: string; note: string }>) => setEdits((p) => ({ ...p, [r.id]: { ...get(r), ...patch } }));

  async function act(r: Row, action: "publish" | "reject" | "unpublish") {
    if (action === "unpublish" && !window.confirm(`Take "${r.name}" off the community list? Readings already made with it keep their copy.`)) return;
    setMsg(null);
    const e = get(r);
    const res = await adminRequest(`/api/admin/spreads/${r.id}`, { method: "PATCH", body: JSON.stringify({ action, review_note: e.note, name: e.name, blurb: e.blurb }) });
    if (!res.ok) return setMsg(res.error ?? "That did not work");
    list.setData((p) => (p ?? []).filter((x) => x.id !== r.id));
  }

  return (
    <>
      <PageHeader eyebrow="Friends & chat" title="Community spreads" />
      <CommunityTabs active="spreads" />
      <p className="mb-5 max-w-2xl text-sm text-muted">Members send spreads they designed. Approving one adds it to every member&apos;s Divination Studio, credited to the designer&apos;s display name. You can tidy the name or description first.</p>
      <div className="mb-5 flex flex-wrap gap-2" role="tablist" aria-label="Spread status">
        {TABS.map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={status === t.id} onClick={() => setStatus(t.id)}
            className={`rounded-full border px-4 py-1.5 text-sm ${status === t.id ? "border-signal bg-signal/15 text-bright" : "border-border text-muted hover:text-foreground"}`}>{t.label}</button>
        ))}
      </div>
      {msg ? <p role="alert" className="mb-4 text-sm text-danger">{msg}</p> : null}
      {list.loading && !list.data ? <LoadingState /> : list.error && !list.data ? <ErrorState message={list.error} onRetry={list.reload} /> : (list.data ?? []).length === 0 ? (
        <EmptyState title={status === "pending" ? "Nothing waiting" : "Nothing here yet"} hint={status === "pending" ? "Submitted spreads appear here." : undefined} />
      ) : (
        <ul className="grid gap-4 lg:grid-cols-2">
          {(list.data ?? []).map((r) => {
            const e = get(r);
            return (
              <li key={r.id} className="arcane-card static space-y-3 p-4 sm:p-5">
                <p className="text-xs text-faint">By {r.author ? `${r.author.display_name} @${r.author.handle}` : "a member without a friends profile"} · {new Date(r.created_at).toLocaleDateString("en-US")} · {r.positions.length} cards</p>
                <SpreadBoard spread={layout(`review:${r.id}`, r.name, r.blurb, r.positions)} cards={[]} dealing={false} flipped={[]} compact />
                <ol className="list-decimal space-y-0.5 pl-5 text-sm text-muted">
                  {r.positions.map((p, i) => <li key={i}><span className="text-foreground">{p.label}</span>{p.hint ? `: ${p.hint}` : ""}</li>)}
                </ol>
                {r.note ? <p className="rounded-lg border border-signal/20 bg-surface-muted p-3 text-sm text-foreground">Their note: {r.note}</p> : null}
                {r.review_note && status !== "pending" ? <p className="text-sm text-muted">Your note: {r.review_note}</p> : null}
                {status === "pending" ? (
                  <>
                    <label className="block text-xs text-faint">Name
                      <input className="field mt-1 w-full" maxLength={60} value={e.name} onChange={(ev) => set(r, { name: ev.target.value })} />
                    </label>
                    <label className="block text-xs text-faint">Description
                      <textarea className="field mt-1 w-full" rows={2} maxLength={300} value={e.blurb} onChange={(ev) => set(r, { blurb: ev.target.value })} />
                    </label>
                    <label className="block text-xs text-faint">Note to the designer (required to decline)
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
