"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Trash2 } from "lucide-react";
import { PageSkeleton } from "./skeleton";
import { ErrorNote, PageHeader } from "./page-header";
import { api } from "./api";
import { sparkleBurst } from "@/lib/magic-events";

export interface BuildEntry { id: string; title: string | null; content: string; status: string | null; tags: string[]; created_at: string; updated_at: string }
export const BUILD_STATUS: { value: string; label: string; emoji: string }[] = [
  { value: "exploring", label: "Exploring", emoji: "🔭" },
  { value: "building", label: "Building", emoji: "🛠️" },
  { value: "shipped", label: "Shipped", emoji: "🚀" },
  { value: "stuck", label: "Stuck", emoji: "🧱" },
  { value: "learned", label: "Learned", emoji: "💡" },
];
export const statusEmoji = (s: string | null) => BUILD_STATUS.find((x) => x.value === s)?.emoji ?? null;

/** Write or edit one build-log entry. */
export function BuildLogEditor({ id }: { id?: string }) {
  const router = useRouter();
  const [d, setD] = useState({ title: "", content: "", status: "", tags: "" });
  const [loaded, setLoaded] = useState(!id);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    if (!id) return;
    let off = false;
    api<BuildEntry>(`/api/client/build-log/${id}`).then((e) => {
      if (off) return;
      setD({ title: e.title ?? "", content: e.content, status: e.status ?? "", tags: (e.tags ?? []).join(", ") });
      setLoaded(true);
    }).catch((e) => !off && setError(e instanceof Error ? e.message : "Entry not found"));
    return () => { off = true; };
  }, [id]);

  async function save(e: React.FormEvent) {
    e.preventDefault(); setError(null); setBusy(true);
    try {
      const body = JSON.stringify({ ...d, tags: d.tags.split(",").map((t) => t.trim()).filter(Boolean) });
      if (id) await api(`/api/client/build-log/${id}`, { method: "PUT", body });
      else await api("/api/client/build-log", { method: "POST", body });
      sparkleBurst(window.innerWidth / 2, window.innerHeight / 2, 36);
      router.push("/client/build-log"); router.refresh();
    } catch (err) { setError(err instanceof Error ? err.message : "Could not save"); setBusy(false); }
  }
  async function remove() {
    try { await api(`/api/client/build-log/${id}`, { method: "DELETE" }); router.replace("/client/build-log"); router.refresh(); }
    catch (err) { setError(err instanceof Error ? err.message : "Could not delete"); setConfirming(false); }
  }

  if (!loaded) return error ? <ErrorNote message={error} /> : <PageSkeleton rows={2} />;
  return (
    <div>
      <Link href="/client/build-log" className="mb-6 inline-block text-sm text-ember hover:text-bright max-md:!hidden">&larr; Back to the build log</Link>
      <PageHeader eyebrow="Build log" title={id ? "Edit entry" : "New entry"} subtitle="What you tried, what happened and what you learned. Only you can see this." />
      <form onSubmit={save} className="arcane-card static space-y-6 p-5 sm:p-8">
        {error && <ErrorNote message={error} />}
        <div><label htmlFor="b-title" className="label">Title <span className="normal-case tracking-normal text-faint">(optional)</span></label>
          <input id="b-title" className="field" maxLength={255} value={d.title} onChange={(e) => setD({ ...d, title: e.target.value })} placeholder="What were you working on?" /></div>
        <fieldset>
          <legend className="label">Where is it at?</legend>
          <div className="flex flex-wrap gap-2">
            {BUILD_STATUS.map((s) => {
              const on = d.status === s.value;
              return <button key={s.value} type="button" aria-pressed={on} onClick={() => setD({ ...d, status: on ? "" : s.value })}
                className={`press min-h-11 rounded-full border px-4 py-2 text-sm transition-all ${on ? "border-signal bg-signal/15 text-bright shadow-[0_0_18px_-4px_rgb(var(--signal-rgb)/0.7)]" : "border-border text-muted hover:border-signal/50 hover:text-foreground"}`}>
                <span aria-hidden>{s.emoji}</span> {s.label}</button>;
            })}
          </div>
        </fieldset>
        <div><label htmlFor="b-content" className="label">The log</label>
          <textarea id="b-content" required rows={12} maxLength={50000} className="field resize-y leading-relaxed" value={d.content} onChange={(e) => setD({ ...d, content: e.target.value })} placeholder="What you tried, what happened, what you will try next. Leave out passwords and private keys." /></div>
        <div><label htmlFor="b-tags" className="label">Tags <span className="normal-case tracking-normal text-faint">(comma separated)</span></label>
          <input id="b-tags" className="field" value={d.tags} onChange={(e) => setD({ ...d, tags: e.target.value })} placeholder="automation, spreadsheet" /></div>
        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" disabled={busy || !d.content.trim()} className="btn-gold">{busy ? "Saving…" : "Save entry"}</button>
          <button type="button" onClick={() => router.push("/client/build-log")} className="btn-ghost">Cancel</button>
          {id && (confirming ? <span className="flex flex-wrap items-center gap-3 text-sm text-muted">Delete forever? <button type="button" onClick={remove} className="btn-ghost btn-danger btn-sm">Yes, delete</button><button type="button" onClick={() => setConfirming(false)} className="btn-ghost btn-sm">Keep it</button></span>
            : <button type="button" onClick={() => setConfirming(true)} className="btn-ghost btn-danger btn-sm ml-auto"><Trash2 size={14} aria-hidden /> Delete</button>)}
        </div>
      </form>
    </div>
  );
}
