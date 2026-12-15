"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/components/client/api";

/**
 * A code box for something reserved but not yet paid for (a course or a session). `endpoint` is the apply-code route.
 * On success it calls `onApplied` with a message, or by default refreshes the page so the new total shows.
 */
export function PendingCode({ endpoint, id, onApplied }: { endpoint: string; id: string; onApplied?: (message: string) => void }) {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function apply() {
    setBusy(true);
    setMsg(null);
    try {
      const r = await api<{ label: string; final: number; unlocked?: boolean; confirmed?: boolean }>(endpoint, { method: "POST", body: JSON.stringify({ code }) });
      const text = r.unlocked ? `${r.label}: the course is yours, free.` : r.confirmed ? `${r.label}: your session is confirmed, nothing to pay.` : `${r.label} applied. Your new total is $${r.final.toFixed(2)}.`;
      setMsg({ ok: true, text });
      if (onApplied) onApplied(text); else router.refresh();
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : "That code could not be applied" });
    }
    setBusy(false);
  }

  return (
    <div className="mt-4 border-t border-signal/20 pt-4">
      <label htmlFor={`pc-${id}`} className="label">Have a code?</label>
      <div className="flex gap-2">
        <input id={`pc-${id}`} className="field min-w-0 flex-1 !py-2 text-sm uppercase" value={code} maxLength={32} autoComplete="off" placeholder="Enter your code"
          onChange={(e) => { setCode(e.target.value.toUpperCase()); setMsg(null); }} />
        <button type="button" className="btn-ghost btn-sm shrink-0" disabled={busy || !code.trim()} onClick={apply}>{busy ? "Checking…" : "Apply"}</button>
      </div>
      {msg ? <p className={`mt-2 text-sm ${msg.ok ? "text-bright" : "text-danger"}`} role={msg.ok ? "status" : "alert"}>{msg.text}</p> : null}
    </div>
  );
}
