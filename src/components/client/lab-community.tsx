"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Check, Copy, Plus } from "lucide-react";
import { api, formatDay } from "./api";
import { assemblePrompt } from "@/data/patterns";

interface Shared { id: string; title: string; pattern: string | null; role: string | null; task: string; context: string | null; format: string | null; constraints: string | null; author: string }
interface Mine { id: string; title: string; status: "pending" | "published" | "rejected"; review_note: string; created_at: string }
const STATUS = { pending: "Waiting for review", published: "Live in the community", rejected: "Not published" } as const;

/** The community side of the Prompt Lab: prompts students shared and Shane approved, and the student's own submissions. */
export function LabCommunity() {
  const router = useRouter();
  const [shared, setShared] = useState<Shared[] | null>(null);
  const [mine, setMine] = useState<Mine[]>([]);
  const [open, setOpen] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    let off = false;
    api<Shared[]>("/api/client/lab/community").then((d) => !off && setShared(d)).catch(() => !off && setShared([]));
    api<Mine[]>("/api/client/lab/submit").then((d) => !off && setMine(d)).catch(() => {});
    return () => { off = true; };
  }, []);

  async function copy(s: Shared) {
    try { await navigator.clipboard.writeText(assemblePrompt(s)); setCopied(s.id); setTimeout(() => setCopied(null), 1800); } catch { setMsg("Copy is not available here."); }
  }
  async function save(s: Shared) {
    setMsg(null);
    try {
      const made = await api<{ id: string }>("/api/client/lab", { method: "POST", body: JSON.stringify({ title: s.title, pattern: s.pattern ?? "", role: s.role ?? "", task: s.task, context: s.context ?? "", format: s.format ?? "", constraints: s.constraints ?? "", notes: `From the community, by ${s.author}.`, tags: ["community"] }) });
      router.push(`/client/lab/${made.id}`);
    } catch (e) { setMsg(e instanceof Error ? e.message : "Could not save it to your lab"); }
  }

  return (
    <div className="mt-12 space-y-10">
      {mine.length > 0 && (
        <section aria-labelledby="sent">
          <h2 id="sent" className="eyebrow mb-4">Sent for review</h2>
          <ul className="space-y-3">
            {mine.map((m) => (
              <li key={m.id} className="arcane-card static p-4 text-sm">
                <p className="text-foreground">{m.title} <span className="ml-2 text-xs text-faint">{STATUS[m.status]} · {formatDay(m.created_at)}</span></p>
                {m.review_note && m.status !== "pending" ? <p className="mt-1 text-muted">Shane&apos;s note: {m.review_note}</p> : null}
              </li>
            ))}
          </ul>
        </section>
      )}
      <section aria-labelledby="comm">
        <h2 id="comm" className="eyebrow mb-4">Community prompts</h2>
        {msg ? <p role="alert" className="mb-3 text-sm text-danger">{msg}</p> : null}
        {shared === null ? <p className="text-sm text-muted">Loading…</p> : shared.length === 0 ? (
          <p className="text-sm text-muted">Nothing shared yet. Open one of your prompts and choose &ldquo;Share with the community&rdquo; to send it for review.</p>
        ) : (
          <ul className="space-y-3">
            {shared.map((s) => (
              <li key={s.id} className="arcane-card static p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="font-display text-xl text-foreground">{s.title}</h3>
                    <p className="text-xs text-faint">By {s.author}</p>
                  </div>
                  <div className="flex gap-2">
                    <button type="button" onClick={() => copy(s)} className="btn-ghost btn-sm">{copied === s.id ? <><Check size={14} aria-hidden /> Copied</> : <><Copy size={14} aria-hidden /> Copy</>}</button>
                    <button type="button" onClick={() => save(s)} className="btn-ghost btn-sm"><Plus size={14} aria-hidden /> Save to my lab</button>
                  </div>
                </div>
                <button type="button" aria-expanded={open === s.id} onClick={() => setOpen(open === s.id ? null : s.id)} className="mt-2 text-sm text-ember hover:text-bright">{open === s.id ? "Hide prompt" : "Show prompt"}</button>
                {open === s.id && <pre className="mt-3 whitespace-pre-wrap break-words font-sans text-sm leading-relaxed text-foreground/90">{assemblePrompt(s)}</pre>}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
