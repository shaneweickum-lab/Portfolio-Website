"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Check, Copy, Trash2 } from "lucide-react";
import { PageSkeleton } from "./skeleton";
import { ErrorNote, PageHeader } from "./page-header";
import { api } from "./api";
import { PATTERNS, assemblePrompt, getPattern } from "@/data/patterns";
import { sparkleBurst } from "@/lib/magic-events";

export interface LabPrompt {
  id: string; title: string; pattern: string | null; role: string | null; task: string; context: string | null;
  format: string | null; constraints: string | null; notes: string | null; tags: string[]; updated_at: string;
}
const empty = { title: "", pattern: "", role: "", task: "", context: "", format: "", constraints: "", notes: "", tags: "" };

/** The Prompt Lab's builder: assemble a prompt from clear parts, watch it come together, save it, copy it. */
export function LabEditor({ id }: { id?: string }) {
  const router = useRouter();
  const [d, setD] = useState(empty);
  const [loaded, setLoaded] = useState(!id);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [shareNote, setShareNote] = useState("");
  const [shared, setShared] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    let off = false;
    api<LabPrompt>(`/api/client/lab/${id}`).then((p) => {
      if (off) return;
      setD({ title: p.title, pattern: p.pattern ?? "", role: p.role ?? "", task: p.task, context: p.context ?? "", format: p.format ?? "", constraints: p.constraints ?? "", notes: p.notes ?? "", tags: (p.tags ?? []).join(", ") });
      setLoaded(true);
    }).catch((e) => !off && setError(e instanceof Error ? e.message : "Prompt not found"));
    return () => { off = true; };
  }, [id]);

  const text = useMemo(() => assemblePrompt(d), [d]);
  const set = (k: keyof typeof empty) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setD((v) => ({ ...v, [k]: e.target.value }));

  function applyPattern(slug: string) {
    const p = getPattern(slug);
    setD((v) => (p ? { ...v, pattern: slug, title: v.title || p.name, ...p.starter } : { ...v, pattern: "" }));
  }
  async function save(e: React.FormEvent) {
    e.preventDefault(); setError(null); setBusy(true);
    try {
      const body = JSON.stringify({ ...d, tags: d.tags.split(",").map((t) => t.trim()).filter(Boolean) });
      if (id) await api(`/api/client/lab/${id}`, { method: "PUT", body });
      else await api("/api/client/lab", { method: "POST", body });
      sparkleBurst(window.innerWidth / 2, window.innerHeight / 2, 36);
      router.push("/client/lab"); router.refresh();
    } catch (err) { setError(err instanceof Error ? err.message : "Could not save"); setBusy(false); }
  }
  async function copy() {
    try { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch { setError("Copy is not available here. Select the text and copy it."); }
  }
  async function share() {
    setError(null); setShared(null);
    try {
      await api("/api/client/lab/submit", { method: "POST", body: JSON.stringify({ prompt_id: id, note: shareNote }) });
      setShared("Sent. Shane will review it, and you will get a note either way."); setSharing(false); setShareNote("");
    } catch (err) { setError(err instanceof Error ? err.message : "Could not send it"); }
  }
  async function remove() {
    try { await api(`/api/client/lab/${id}`, { method: "DELETE" }); router.replace("/client/lab"); router.refresh(); }
    catch (err) { setError(err instanceof Error ? err.message : "Could not delete"); setConfirming(false); }
  }

  if (!loaded) return error ? <ErrorNote message={error} /> : <PageSkeleton rows={2} />;
  const pat = getPattern(d.pattern);

  return (
    <div>
      <Link href="/client/lab" className="mb-6 inline-block text-sm text-ember hover:text-bright max-md:!hidden">&larr; Back to the lab</Link>
      <PageHeader eyebrow="Prompt Lab" title={id ? "Edit prompt" : "New prompt"} subtitle="Build a prompt from clear parts. Nothing here is sent to an AI; you copy it where you like." />
      <div className="grid gap-6 lg:grid-cols-2">
        <form onSubmit={save} className="arcane-card static space-y-5 p-5 sm:p-8">
          {error && <ErrorNote message={error} />}
          <div>
            <label htmlFor="l-pat" className="label">Start from a pattern <span className="normal-case tracking-normal text-faint">(optional)</span></label>
            <select id="l-pat" className="field" value={d.pattern} onChange={(e) => applyPattern(e.target.value)}>
              <option value="">No pattern</option>
              {PATTERNS.map((p) => <option key={p.slug} value={p.slug}>{p.name}</option>)}
            </select>
            {pat && <p className="mt-2 text-xs text-faint">{pat.summary} <span className="text-ember">Watch for: {pat.watchFor}</span></p>}
          </div>
          <div><label htmlFor="l-title" className="label">Name</label><input id="l-title" required maxLength={255} className="field" value={d.title} onChange={set("title")} placeholder="What is this prompt for?" /></div>
          <div><label htmlFor="l-role" className="label">Role</label><textarea id="l-role" rows={2} maxLength={2000} className="field" value={d.role} onChange={set("role")} placeholder="Who should the AI act as?" /></div>
          <div><label htmlFor="l-task" className="label">Task</label><textarea id="l-task" required rows={4} maxLength={8000} className="field" value={d.task} onChange={set("task")} placeholder="What exactly do you want done?" /></div>
          <div><label htmlFor="l-ctx" className="label">Context</label><textarea id="l-ctx" rows={4} maxLength={8000} className="field" value={d.context} onChange={set("context")} placeholder="Background, audience, material to work from. Leave out passwords and private details." /></div>
          <div><label htmlFor="l-fmt" className="label">Format</label><textarea id="l-fmt" rows={2} maxLength={2000} className="field" value={d.format} onChange={set("format")} placeholder="How should the answer look?" /></div>
          <div><label htmlFor="l-rules" className="label">Rules</label><textarea id="l-rules" rows={2} maxLength={4000} className="field" value={d.constraints} onChange={set("constraints")} placeholder="Limits, things to avoid." /></div>
          <div><label htmlFor="l-notes" className="label">What I learned <span className="normal-case tracking-normal text-faint">(private)</span></label><textarea id="l-notes" rows={3} maxLength={8000} className="field" value={d.notes} onChange={set("notes")} placeholder="What worked, what to change next time." /></div>
          <div><label htmlFor="l-tags" className="label">Tags <span className="normal-case tracking-normal text-faint">(comma separated)</span></label><input id="l-tags" className="field" value={d.tags} onChange={set("tags")} placeholder="writing, email" /></div>
          <div className="flex flex-wrap gap-3">
            <button type="submit" disabled={busy || !d.title.trim() || !d.task.trim()} className="btn-gold">{busy ? "Saving…" : "Save prompt"}</button>
            <button type="button" onClick={() => router.push("/client/lab")} className="btn-ghost">Cancel</button>
          </div>
        </form>

        <div className="lg:sticky lg:top-24 lg:self-start">
          <div className="arcane-card static p-5 sm:p-8">
            <div className="mb-3 flex items-center justify-between gap-3">
              <p className="eyebrow">Your prompt</p>
              <button type="button" onClick={copy} disabled={!text} className="btn-ghost btn-sm">{copied ? <><Check size={14} aria-hidden /> Copied</> : <><Copy size={14} aria-hidden /> Copy</>}</button>
            </div>
            {text ? <pre className="whitespace-pre-wrap break-words font-sans text-sm leading-relaxed text-foreground/90" aria-live="polite">{text}</pre> : <p className="text-sm text-muted">Fill in the parts and your prompt appears here.</p>}
            <p className="mt-4 text-xs text-faint">{text.length.toLocaleString()} characters</p>
          </div>
          {id && (
            <div className="arcane-card static mt-4 p-5 text-sm">
              <p className="eyebrow mb-2">Share with the community</p>
              <p className="text-muted">Send a copy to Shane for review. If approved, other students can use it, credited to your display name. Your private notes are never shared. Save your latest changes first, and keep passwords and personal details out.</p>
              {shared ? <p className="mt-3 text-ember" role="status">{shared}</p> : sharing ? (
                <div className="mt-3 space-y-3">
                  <textarea className="field w-full" rows={2} maxLength={500} value={shareNote} onChange={(e) => setShareNote(e.target.value)} placeholder="A note for Shane (optional)" aria-label="Note for Shane" />
                  <div className="flex gap-3"><button type="button" onClick={share} className="btn-gold btn-sm">Send for review</button><button type="button" onClick={() => setSharing(false)} className="btn-ghost btn-sm">Cancel</button></div>
                </div>
              ) : <button type="button" onClick={() => setSharing(true)} className="btn-ghost btn-sm mt-3">Share with the community</button>}
            </div>
          )}
          {id && (
            <div className="mt-4 flex flex-wrap items-center gap-3 text-sm text-muted">
              {confirming ? <>Delete this prompt forever? <button type="button" onClick={remove} className="btn-ghost btn-danger btn-sm">Yes, delete</button><button type="button" onClick={() => setConfirming(false)} className="btn-ghost btn-sm">Keep it</button></>
                : <button type="button" onClick={() => setConfirming(true)} className="btn-ghost btn-danger btn-sm"><Trash2 size={14} aria-hidden /> Delete</button>}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
