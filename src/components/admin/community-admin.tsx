"use client";

import { useState } from "react";
import { adminRequest, useAdminData } from "@/components/admin/api";
import { EmptyState, ErrorState, LoadingState, PageHeader, one } from "@/components/admin/ui";

interface Report {
  id: string; reason: string; created_at: string; reporter: string;
  message: { body: string; hidden: boolean; created_at: string } | null;
  sender: { client_id: string; handle: string; display_name: string; suspended: boolean } | null;
}
interface Member { client_id: string; handle: string; display_name: string; suspended: boolean; created_at: string; client: { email: string } | { email: string }[] | null }

export function CommunityAdmin() {
  const reports = useAdminData<Report[]>("/api/admin/community/reports");
  const members = useAdminData<Member[]>("/api/admin/community/members");
  const [msg, setMsg] = useState<string | null>(null);

  async function resolve(r: Report, action: "dismiss" | "hide" | "suspend") {
    if (action === "suspend" && !window.confirm(`Pause @${r.sender?.handle}'s community access and hide this message?`)) return;
    setMsg(null);
    const res = await adminRequest(`/api/admin/community/reports/${r.id}`, { method: "PATCH", body: JSON.stringify({ action }) });
    if (!res.ok) return setMsg(res.error ?? "That did not work");
    reports.setData((p) => (p ?? []).filter((x) => x.id !== r.id));
    if (action === "suspend") members.reload();
  }
  async function toggle(m: Member) {
    setMsg(null);
    const res = await adminRequest(`/api/admin/community/members/${m.client_id}`, { method: "PATCH", body: JSON.stringify({ suspended: !m.suspended }) });
    if (!res.ok) return setMsg(res.error ?? "That did not work");
    members.setData((p) => (p ?? []).map((x) => (x.client_id === m.client_id ? { ...x, suspended: !m.suspended } : x)));
  }

  return (
    <>
      <PageHeader eyebrow="Friends & chat" title="Community" />
      {msg ? <p role="alert" className="mb-4 text-sm text-danger">{msg}</p> : null}

      <h2 className="eyebrow mb-4">✦ Reports to review ({reports.data?.length ?? 0})</h2>
      {reports.loading && !reports.data ? <LoadingState /> : reports.error && !reports.data ? <ErrorState message={reports.error} onRetry={reports.reload} /> : (reports.data ?? []).length === 0 ? (
        <EmptyState title="No open reports" hint="When a member reports a message, it appears here." />
      ) : (
        <ul className="space-y-4">
          {(reports.data ?? []).map((r) => (
            <li key={r.id} className="arcane-card static p-4 sm:p-5">
              <p className="text-xs text-faint">Reported by @{r.reporter} · {new Date(r.created_at).toLocaleString("en-US")}</p>
              <blockquote className="mt-2 whitespace-pre-wrap break-words rounded-lg border border-signal/20 bg-surface-muted p-3 text-sm text-foreground">{r.message?.body ?? "(message removed)"}</blockquote>
              <p className="mt-2 text-sm text-muted">From <span className="text-foreground">{r.sender?.display_name}</span> @{r.sender?.handle}{r.sender?.suspended ? " (paused)" : ""}</p>
              {r.reason ? <p className="mt-1 text-sm text-muted">Reason given: {r.reason}</p> : null}
              <div className="mt-4 flex flex-wrap gap-3">
                <button type="button" className="btn-ghost btn-sm" onClick={() => resolve(r, "dismiss")}>No problem</button>
                <button type="button" className="btn-ghost btn-sm" onClick={() => resolve(r, "hide")}>Hide message</button>
                <button type="button" className="btn-gold btn-sm" onClick={() => resolve(r, "suspend")}>Hide and pause member</button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <h2 className="eyebrow mb-4 mt-12">✦ Members ({members.data?.length ?? 0})</h2>
      {members.loading && !members.data ? <LoadingState /> : (members.data ?? []).length === 0 ? <EmptyState title="No members yet" /> : (
        <ul className="space-y-2">
          {(members.data ?? []).map((m) => (
            <li key={m.client_id} className="arcane-card static flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <div className="min-w-0 text-sm"><span className="text-foreground">{m.display_name}</span> <span className="text-faint">@{m.handle}</span> <span className="break-all text-xs text-faint">{one(m.client)?.email}</span></div>
              <button type="button" className="btn-ghost btn-sm" onClick={() => toggle(m)}>{m.suspended ? "Restore access" : "Pause access"}</button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
