"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { adminRequest } from "@/components/admin/api";
import { Prose } from "@/components/prose";
import { Switch, slugify } from "@/components/admin/editor-bits";

export interface AdminLesson {
  id: string;
  course_id: string;
  title: string;
  slug: string;
  description: string | null;
  content: string | null;
  duration_minutes: number | null;
  order_index: number | null;
  published: boolean;
}

export function LessonEditor({ courseId, courseTitle, lesson, nextNumber, onClose, onSaved, onDeleted }: {
  courseId: string;
  courseTitle: string;
  lesson: AdminLesson | null;
  nextNumber: number;
  onClose: () => void;
  onSaved: (l: AdminLesson) => void;
  onDeleted: (id: string) => void;
}) {
  const router = useRouter();
  const init = () => ({
    title: lesson?.title ?? "",
    slug: lesson?.slug ?? "",
    description: lesson?.description ?? "",
    minutes: lesson?.duration_minutes == null ? "" : String(lesson.duration_minutes),
    content: lesson?.content ?? "",
    published: lesson?.published ?? false,
  });
  const [form, setForm] = useState(init);
  const [slugTouched, setSlugTouched] = useState(!!lesson);
  const [mode, setMode] = useState<"write" | "preview">("write");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const dirty = JSON.stringify(form) !== JSON.stringify(init());

  // Warn before closing the tab with unsaved lesson text.
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  function update<K extends keyof typeof form>(k: K, v: (typeof form)[K]) {
    setSaved(false);
    setForm((f) => ({ ...f, [k]: v }));
  }

  async function save() {
    setBusy(true);
    setError(null);
    const body = {
      title: form.title, slug: form.slug, description: form.description, content: form.content,
      duration_minutes: form.minutes === "" ? null : form.minutes, published: form.published,
    };
    const r = lesson
      ? await adminRequest<AdminLesson>(`/api/admin/lessons/${lesson.id}`, { method: "PATCH", body: JSON.stringify(body) })
      : await adminRequest<AdminLesson>(`/api/admin/courses/${courseId}/lessons`, { method: "POST", body: JSON.stringify(body) });
    setBusy(false);
    if (r.status === 401) return router.replace("/admin");
    if (!r.ok || !r.data) return setError(r.error ?? "Could not save the lesson");
    onSaved(r.data);
    setSaved(true);
    // `onSaved` re-opens the saved lesson; reset the baseline so the form is no longer "dirty".
    setForm({
      title: r.data.title, slug: r.data.slug, description: r.data.description ?? "",
      minutes: r.data.duration_minutes == null ? "" : String(r.data.duration_minutes),
      content: r.data.content ?? "", published: r.data.published,
    });
  }

  async function remove() {
    if (!lesson) return;
    if (!window.confirm(`Delete “${lesson.title}”? Students' completion records for this lesson are removed too. This cannot be undone.`)) return;
    setBusy(true);
    const r = await adminRequest(`/api/admin/lessons/${lesson.id}`, { method: "DELETE" });
    setBusy(false);
    if (r.status === 401) return router.replace("/admin");
    if (!r.ok) return setError(r.error ?? "Could not delete the lesson");
    onDeleted(lesson.id);
  }

  function close() {
    if (dirty && !window.confirm("Discard your unsaved changes to this lesson?")) return;
    onClose();
  }

  const words = form.content.trim().split(/\s+/).filter(Boolean).length;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <button type="button" className="eyebrow" onClick={close}>← {courseTitle}</button>
      <h2 className="text-3xl text-foreground">{lesson ? "Edit lesson" : `New lesson ${nextNumber}`}</h2>

      <div className="arcane-card static space-y-5 p-5 sm:p-6">
        <div>
          <label className="label" htmlFor="l-title">Title</label>
          <input id="l-title" className="field" value={form.title} maxLength={255}
            onChange={(e) => { update("title", e.target.value); if (!slugTouched) update("slug", slugify(e.target.value)); }} />
        </div>
        <div className="grid gap-3 sm:grid-cols-[1fr_8rem]">
          <div>
            <label className="label" htmlFor="l-slug">Web address (slug)</label>
            <input id="l-slug" className="field" value={form.slug} onChange={(e) => { setSlugTouched(true); update("slug", e.target.value); }} />
          </div>
          <div>
            <label className="label" htmlFor="l-min">Minutes</label>
            <input id="l-min" inputMode="numeric" placeholder="optional" className="field" value={form.minutes} onChange={(e) => update("minutes", e.target.value)} />
          </div>
        </div>
        <div>
          <label className="label" htmlFor="l-desc">Short summary (shown in the lesson list)</label>
          <textarea id="l-desc" rows={2} className="field resize-y" maxLength={1000} value={form.description} onChange={(e) => update("description", e.target.value)} />
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between gap-3">
            <label className="label !mb-0" htmlFor="l-content">Lesson text</label>
            <div role="tablist" aria-label="Lesson text view" className="flex gap-1 text-sm">
              {(["write", "preview"] as const).map((m) => (
                <button key={m} type="button" role="tab" aria-selected={mode === m} onClick={() => setMode(m)}
                  className={`rounded-full border px-3 py-1 capitalize ${mode === m ? "border-signal bg-signal/15 text-bright" : "border-border text-muted"}`}>
                  {m}
                </button>
              ))}
            </div>
          </div>
          {mode === "write" ? (
            <>
              <textarea id="l-content" rows={22} spellCheck className="field min-h-[20rem] resize-y font-mono text-sm leading-relaxed"
                value={form.content} onChange={(e) => update("content", e.target.value)} />
              <p className="mt-2 text-xs text-faint">
                {words.toLocaleString("en-US")} words · Formatting: <code>## Heading</code>, <code>### Subheading</code>, <code>- bullet</code>, <code>1. numbered</code>, <code>&gt; quote</code>, <code>---</code> divider, <code>**bold**</code>, <code>*italic*</code>, <code>[text](https://link)</code>. Leave a blank line between paragraphs.
              </p>
            </>
          ) : (
            <div className="rounded-xl border border-border bg-surface-muted/40 p-4 sm:p-6">
              {form.content.trim() ? <Prose content={form.content} className="text-[1.05rem]" /> : <p className="text-sm text-muted">Nothing to preview yet.</p>}
            </div>
          )}
        </div>

        <Switch on={form.published} label={form.published ? "Live for students" : "Draft (hidden)"} onChange={(v) => update("published", v)} />

        {error ? <p role="alert" className="text-sm text-danger">{error}</p> : null}
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" className="btn-gold btn-sm" onClick={save} disabled={busy || !form.title.trim() || !form.slug || (!dirty && !!lesson)}>
            {busy ? <Loader2 size={14} className="animate-spin" aria-hidden /> : null} {lesson ? "Save lesson" : "Add lesson"}
          </button>
          <button type="button" className="btn-ghost btn-sm" onClick={close} disabled={busy}>{lesson ? "Back to course" : "Cancel"}</button>
          {saved && !dirty ? <span role="status" className="text-sm text-signal">Saved</span> : null}
          {lesson ? <button type="button" className="btn-ghost btn-sm ml-auto text-danger" onClick={remove} disabled={busy}>Delete lesson</button> : null}
        </div>
      </div>
    </div>
  );
}
