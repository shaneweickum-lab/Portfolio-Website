"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/components/client/api";

/** A code box for a reserved, unpaid course. On success the page refreshes with the new price (or the unlocked course). */
export function PendingCode({ slug }: { slug: string }) {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function apply() {
    setBusy(true);
    setMsg(null);
    try {
      const r = await api<{ label: string; final: number; unlocked: boolean }>(`/api/client/courses/${slug}/apply-code`, { method: "POST", body: JSON.stringify({ code }) });
      setMsg({ ok: true, text: r.unlocked ? `${r.label}: the course is yours, free.` : `${r.label} applied. Your new total is $${r.final.toFixed(2)}.` });
      router.refresh();
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : "That code could not be applied" });
    }
    setBusy(false);
  }

  return (
    <div className="mt-5 border-t border-signal/20 pt-4">
      <label htmlFor={`pc-${slug}`} className="label">Have a code?</label>
      <div className="flex gap-2">
        <input id={`pc-${slug}`} className="field min-w-0 flex-1 !py-2 text-sm uppercase" value={code} maxLength={32} autoComplete="off" placeholder="Enter your code"
          onChange={(e) => { setCode(e.target.value.toUpperCase()); setMsg(null); }} />
        <button type="button" className="btn-ghost btn-sm shrink-0" disabled={busy || !code.trim()} onClick={apply}>{busy ? "Checking…" : "Apply"}</button>
      </div>
      {msg ? <p className={`mt-2 text-sm ${msg.ok ? "text-bright" : "text-danger"}`} role={msg.ok ? "status" : "alert"}>{msg.text}</p> : null}
    </div>
  );
}
