"use client";

import { useState } from "react";
import { Activity, Trash2 } from "lucide-react";
import { adminRequest, useAdminData } from "@/components/admin/api";

interface Entry { id: string; source: "server" | "browser"; message: string; digest: string | null; path: string | null; detail: string | null; created_at: string }

export function SystemCard() {
  const { data, error, loading, reload } = useAdminData<{ last24h: number; errors: Entry[] }>("/api/admin/errors");
  const [msg, setMsg] = useState<string | null>(null);
  async function clear() {
    if (!window.confirm("Clear the error log?")) return;
    const r = await adminRequest("/api/admin/errors", { method: "DELETE" });
    setMsg(r.ok ? "Cleared." : r.error ?? "Could not clear the log.");
    reload();
  }
  return (
    <section className="arcane-card static p-6 sm:p-8 lg:col-span-2">
      <h2 className="flex items-center gap-2 font-display text-2xl font-semibold text-foreground"><Activity size={20} aria-hidden /> System health</h2>
      <p className="mt-2 text-sm text-muted">
        Errors the site hit, kept for 30 days. Point an uptime monitor at <code className="text-foreground">/api/health</code>: it answers 200 when the site and its database are up.
      </p>
      {loading && !data ? <p className="mt-4 text-sm text-faint">Loading…</p> : error ? <p role="alert" className="mt-4 text-sm text-danger">{error}</p> : (
        <>
          <p className="mt-4 text-sm text-foreground">{data!.last24h === 0 ? "No errors in the last 24 hours." : `${data!.last24h} error${data!.last24h === 1 ? "" : "s"} in the last 24 hours.`}</p>
          {data!.errors.length ? (
            <ul className="mt-3 max-h-80 space-y-2 overflow-y-auto text-sm">
              {data!.errors.map((e) => (
                <li key={e.id} className="rounded-lg border border-signal/15 bg-surface-muted p-3">
                  <p className="break-words text-foreground">{e.message}</p>
                  <p className="mt-1 break-all text-xs text-faint">
                    {e.source} · {new Date(e.created_at).toLocaleString("en-US")}{e.path ? ` · ${e.path}` : ""}{e.detail ? ` · ${e.detail}` : ""}{e.digest ? ` · ${e.digest}` : ""}
                  </p>
                </li>
              ))}
            </ul>
          ) : null}
          {data!.errors.length ? <button type="button" className="btn-ghost btn-sm mt-3" onClick={clear}><Trash2 size={14} aria-hidden /> Clear log</button> : null}
        </>
      )}
      {msg ? <p className="mt-2 text-sm text-muted" role="status">{msg}</p> : null}
    </section>
  );
}
