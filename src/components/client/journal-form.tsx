"use client";

import { useState } from "react";
import { MOODS } from "./api";
import { ErrorNote } from "./page-header";

export interface JournalDraft {
  title: string;
  content: string;
  mood: string;
  tags: string;
}

export function JournalForm({
  initial,
  submitLabel,
  busyLabel,
  onSubmit,
  onCancel,
}: {
  initial: JournalDraft;
  submitLabel: string;
  busyLabel: string;
  onSubmit: (values: { title: string; content: string; mood: string; tags: string[] }) => Promise<void>;
  onCancel: () => void;
}) {
  const [draft, setDraft] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await onSubmit({
        title: draft.title.trim(),
        content: draft.content.trim(),
        mood: draft.mood,
        tags: draft.tags.split(",").map((t) => t.trim()).filter(Boolean),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save your entry");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="arcane-card static space-y-6 p-5 sm:p-8">
      {error && <ErrorNote message={error} />}

      <div>
        <label htmlFor="j-title" className="label">Title <span className="normal-case tracking-normal text-faint">(optional)</span></label>
        <input id="j-title" className="field" maxLength={255} value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} placeholder="Name this moment…" />
      </div>

      <fieldset>
        <legend className="label">How are you feeling?</legend>
        <div className="flex flex-wrap gap-2">
          {MOODS.map((m) => {
            const on = draft.mood === m.value;
            return (
              <button
                key={m.value}
                type="button"
                aria-pressed={on}
                onClick={() => setDraft({ ...draft, mood: on ? "" : m.value })}
                className={`press min-h-11 rounded-full border px-4 py-2 text-sm transition-all ${
                  on
                    ? "border-signal bg-signal/15 text-bright shadow-[0_0_18px_-4px_rgb(var(--signal-rgb)/0.7)]"
                    : "border-border text-muted hover:border-signal/50 hover:text-foreground"
                }`}
              >
                <span aria-hidden>{m.emoji}</span> {m.label}
              </button>
            );
          })}
        </div>
      </fieldset>

      <div>
        <label htmlFor="j-content" className="label">Your reflections</label>
        <textarea
          id="j-content"
          required
          rows={12}
          maxLength={50000}
          className="field resize-y leading-relaxed"
          value={draft.content}
          onChange={(e) => setDraft({ ...draft, content: e.target.value })}
          placeholder="Write freely. This space is only yours."
        />
      </div>

      <div>
        <label htmlFor="j-tags" className="label">Tags <span className="normal-case tracking-normal text-faint">(comma separated)</span></label>
        <input id="j-tags" className="field" value={draft.tags} onChange={(e) => setDraft({ ...draft, tags: e.target.value })} placeholder="gratitude, dreams, new moon" />
      </div>

      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={busy || !draft.content.trim()} className="btn-gold">
          {busy ? busyLabel : submitLabel}
        </button>
        <button type="button" onClick={onCancel} className="btn-ghost">Cancel</button>
      </div>
    </form>
  );
}
