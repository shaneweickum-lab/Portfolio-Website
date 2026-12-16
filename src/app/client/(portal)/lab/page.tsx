"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { Reveal } from "@/components/magic/reveal";
import { PageSkeleton } from "@/components/client/skeleton";
import { ErrorNote, PageHeader } from "@/components/client/page-header";
import { api, formatDay } from "@/components/client/api";
import type { LabPrompt } from "@/components/client/lab-editor";
import { LabCommunity } from "@/components/client/lab-community";

export default function LabPage() {
  const [items, setItems] = useState<LabPrompt[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let off = false;
    api<LabPrompt[]>("/api/client/lab").then((d) => !off && setItems(d)).catch((e) => !off && setError(e instanceof Error ? e.message : "Failed to load your prompts"));
    return () => { off = true; };
  }, []);
  if (error) return <ErrorNote message={error} />;
  if (!items) return <PageSkeleton />;
  return (
    <div>
      <PageHeader eyebrow="Prompt Lab" title="Your prompts" subtitle="Prompts you are building and keeping, private to you."
        action={<Link href="/client/lab/new" className="btn-gold"><Plus size={16} aria-hidden /> New prompt</Link>} />
      <p className="mb-6 text-sm text-muted">Not sure where to start? Browse the <Link href="/workshop/patterns" className="text-ember hover:text-bright">Pattern Library</Link>, or begin a new prompt from any pattern.</p>
      {items.length === 0 ? (
        <div className="arcane-card static p-10 text-center">
          <p className="font-display text-2xl text-foreground">Your lab is empty</p>
          <p className="mx-auto mt-2 max-w-sm text-sm text-muted">Build your first prompt from a pattern and keep it here to refine.</p>
          <Link href="/client/lab/new" className="btn-gold mt-6">Build a prompt</Link>
        </div>
      ) : (
        <ul className="space-y-4">
          {items.map((p, i) => (
            <Reveal as="li" key={p.id} delay={Math.min(i, 5) * 0.05}>
              <Link href={`/client/lab/${p.id}`} className="arcane-card block p-5 sm:p-6">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <h2 className="font-display text-2xl font-semibold text-foreground">{p.title}</h2>
                    <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted">{p.task}</p>
                    {p.tags?.length > 0 && <div className="mt-3 flex flex-wrap gap-2">{p.tags.map((t) => <span key={t} className="rounded-full border border-signal/25 px-2.5 py-0.5 text-xs text-ember">{t}</span>)}</div>}
                  </div>
                  <p className="shrink-0 text-xs text-faint">{formatDay(p.updated_at)}</p>
                </div>
              </Link>
            </Reveal>
          ))}
        </ul>
      )}
      <LabCommunity />
    </div>
  );
}
