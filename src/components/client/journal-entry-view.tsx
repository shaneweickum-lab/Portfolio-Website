"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { Reveal } from "@/components/magic/reveal";
import { PageSkeleton } from "./skeleton";
import { ErrorNote, PageHeader } from "./page-header";
import { JournalForm } from "./journal-form";
import { api, formatDay, MOODS, moodEmoji, type JournalEntry } from "./api";
import { sparkleBurst } from "@/lib/magic-events";

export function JournalEntryView({ id }: { id: string }) {
  const router = useRouter();
  const [entry, setEntry] = useState<JournalEntry | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    api<JournalEntry>(`/api/client/journal/${id}`)
      .then((d) => !cancelled && setEntry(d))
      .catch((e) => !cancelled && setError(e instanceof Error ? e.message : "Entry not found"));
    return () => {
      cancelled = true;
    };
  }, [id]);

  async function remove() {
    setDeleting(true);
    try {
      await api(`/api/client/journal/${id}`, { method: "DELETE" });
      router.replace("/client/journal");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not delete entry");
      setDeleting(false);
      setConfirming(false);
    }
  }

  if (error && !entry) {
    return (
      <div className="space-y-4">
        <ErrorNote message={error} />
        <Link href="/client/journal" className="btn-ghost btn-sm">&larr; Back to journal</Link>
      </div>
    );
  }
  if (!entry) return <PageSkeleton rows={2} />;

  if (editing) {
    return (
      <div>
        <PageHeader eyebrow="Edit" title="Edit entry" />
        <JournalForm
          initial={{ title: entry.title ?? "", content: entry.content, mood: entry.mood ?? "", tags: (entry.tags ?? []).join(", ") }}
          submitLabel="Save changes"
          busyLabel="Saving…"
          onCancel={() => setEditing(false)}
          onSubmit={async (v) => {
            const updated = await api<JournalEntry>(`/api/client/journal/${id}`, { method: "PUT", body: JSON.stringify(v) });
            setEntry(updated);
            setEditing(false);
            sparkleBurst(window.innerWidth / 2, window.innerHeight / 3, 30);
          }}
        />
      </div>
    );
  }

  const emoji = moodEmoji(entry.mood);
  const moodLabel = MOODS.find((m) => m.value === entry.mood)?.label;

  return (
    <div>
      <Link href="/client/journal" className="mb-6 inline-block text-sm text-ember hover:text-bright max-md:!hidden">
        &larr; Back to journal
      </Link>
      <Reveal>
        <article className="arcane-card static p-6 sm:p-10">
          <p className="eyebrow mb-3">{formatDay(entry.created_at)}</p>
          <h1 className="font-display text-4xl font-semibold text-gilded sm:text-5xl">{entry.title || "Untitled entry"}</h1>
          {emoji && (
            <p className="mt-3 text-sm text-muted">
              <span className="text-xl" aria-hidden>{emoji}</span> {moodLabel}
            </p>
          )}
          <div className="divider-ornate my-6" aria-hidden><span>✦</span></div>
          <p className="whitespace-pre-wrap leading-relaxed text-foreground/90">{entry.content}</p>
          {entry.tags && entry.tags.length > 0 && (
            <div className="mt-6 flex flex-wrap gap-2">
              {entry.tags.map((t) => (
                <span key={t} className="rounded-full border border-signal/25 px-2.5 py-0.5 text-xs text-ember">{t}</span>
              ))}
            </div>
          )}
        </article>
      </Reveal>

      {error && <div className="mt-4"><ErrorNote message={error} /></div>}

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <button type="button" onClick={() => setEditing(true)} className="btn-ghost btn-sm">
          <Pencil size={14} aria-hidden /> Edit
        </button>
        {confirming ? (
          <span className="flex flex-wrap items-center gap-3 text-sm text-muted">
            Delete this entry forever?
            <button type="button" onClick={remove} disabled={deleting} className="btn-ghost btn-danger btn-sm">
              {deleting ? "Deleting…" : "Yes, delete"}
            </button>
            <button type="button" onClick={() => setConfirming(false)} disabled={deleting} className="btn-ghost btn-sm">
              Keep it
            </button>
          </span>
        ) : (
          <button type="button" onClick={() => setConfirming(true)} className="btn-ghost btn-danger btn-sm">
            <Trash2 size={14} aria-hidden /> Delete
          </button>
        )}
      </div>
    </div>
  );
}
