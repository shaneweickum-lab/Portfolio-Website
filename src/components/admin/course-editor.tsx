"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, Loader2, Pencil, Plus } from "lucide-react";
import { adminRequest, useAdminData } from "@/components/admin/api";
import { EmptyState, ErrorState, LoadingState, money } from "@/components/admin/ui";
import { LessonEditor, type AdminLesson } from "@/components/admin/lesson-editor";
import { Switch, slugify } from "@/components/admin/editor-bits";

// Read per module (not imported) so the build can drop hidden-Workshop code from the browser bundle.
const WORKSHOP = process.env.WORKSHOP_FLAG === "true";

export interface AdminCourse {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  level: string | null;
  duration_weeks: number | null;
  price_usd: number | string | null;
  video_edition_price_usd: number | string | null;
  published: boolean;
  featured: boolean | null;
  wing: "spiritual" | "tech";
}
interface CourseSummary extends AdminCourse {
  lesson_count: number;
  published_lesson_count: number;
  student_count: number;
}
interface CourseDetail { course: AdminCourse; lessons: AdminLesson[]; enrollment_count: number }

/* ───────────────────────── List ───────────────────────── */

export function CourseEditor() {
  const { data, setData, error, loading, reload } = useAdminData<CourseSummary[]>("/api/admin/courses");
  const [openId, setOpenId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  if (openId) {
    return (
      <CourseDetailView
        id={openId}
        onBack={() => {
          setOpenId(null);
          reload();
        }}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-xl text-sm text-muted">
          Edit course details and lesson text. Changes go live for students as soon as you save. Drafts stay hidden until you publish them.
        </p>
        <button type="button" className="btn-gold btn-sm" onClick={() => setCreating((v) => !v)}>
          <Plus size={14} aria-hidden /> New course
        </button>
      </div>

      {creating ? (
        <NewCourseForm
          onCancel={() => setCreating(false)}
          onCreated={(c) => {
            setData((prev) => [...(prev ?? []), c]);
            setCreating(false);
            setOpenId(c.id);
          }}
        />
      ) : null}

      {loading && !data ? <LoadingState /> : error && !data ? <ErrorState message={error} onRetry={reload} /> : (data ?? []).length === 0 ? (
        <EmptyState title="No courses yet" hint="Tap New course to start one." />
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {(data ?? []).map((c) => (
            <li key={c.id} className="arcane-card static flex flex-col p-5">
              <div className="flex items-start justify-between gap-3">
                <h2 className="min-w-0 break-words text-xl text-foreground">{c.title}</h2>
                <span className={`badge shrink-0 ${c.published ? "badge-confirmed" : "badge-pending"}`}>{c.published ? "Published" : "Draft"}</span>
              </div>
              <p className="mt-1 break-all text-xs text-faint">/{c.slug}</p>
              <p className="mt-3 text-sm text-muted">
                {Number(c.price_usd) > 0 ? money(c.price_usd ?? 0) : "Free"} · {c.published_lesson_count} of {c.lesson_count} lessons live · {c.student_count} {c.student_count === 1 ? "student" : "students"}
              </p>
              <div className="mt-4">
                <button type="button" className="btn-ghost btn-sm" onClick={() => setOpenId(c.id)} aria-label={`Edit ${c.title}`}>
                  <Pencil size={13} aria-hidden /> Edit
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function NewCourseForm({ onCancel, onCreated }: { onCancel: () => void; onCreated: (c: CourseSummary) => void }) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [touched, setTouched] = useState(false);
  const [price, setPrice] = useState("0");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function create() {
    setBusy(true);
    setError(null);
    const r = await adminRequest<CourseSummary>("/api/admin/courses", {
      method: "POST",
      body: JSON.stringify({ title, slug, price_usd: price }),
    });
    setBusy(false);
    if (r.status === 401) return router.replace("/admin");
    if (!r.ok || !r.data) return setError(r.error ?? "Could not create the course");
    onCreated(r.data);
  }

  return (
    <div className="arcane-card static space-y-4 p-5">
      <h2 className="text-xl text-foreground">New course</h2>
      <div>
        <label className="label" htmlFor="nc-title">Title</label>
        <input id="nc-title" className="field" value={title} maxLength={255} onChange={(e) => { setTitle(e.target.value); if (!touched) setSlug(slugify(e.target.value)); }} />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="nc-slug">Web address (slug)</label>
          <input id="nc-slug" className="field" value={slug} onChange={(e) => { setTouched(true); setSlug(e.target.value); }} />
        </div>
        <div>
          <label className="label" htmlFor="nc-price">Price (USD, 0 = free)</label>
          <input id="nc-price" inputMode="decimal" className="field" value={price} onChange={(e) => setPrice(e.target.value)} />
        </div>
      </div>
      {error ? <p role="alert" className="text-sm text-danger">{error}</p> : null}
      <div className="flex gap-2">
        <button type="button" className="btn-gold btn-sm" onClick={create} disabled={busy || !title.trim() || !slug}>
          {busy ? <Loader2 size={14} className="animate-spin" aria-hidden /> : null} Create draft
        </button>
        <button type="button" className="btn-ghost btn-sm" onClick={onCancel} disabled={busy}>Cancel</button>
      </div>
    </div>
  );
}

/* ───────────────────────── Detail ───────────────────────── */

function CourseDetailView({ id, onBack }: { id: string; onBack: () => void }) {
  const router = useRouter();
  const { data, setData, error, loading, reload } = useAdminData<CourseDetail>(`/api/admin/courses/${id}`);
  const [editingLesson, setEditingLesson] = useState<AdminLesson | null>(null);
  const [adding, setAdding] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  if (loading && !data) return <LoadingState />;
  if (!data) return <ErrorState message={error ?? "Could not load the course"} onRetry={reload} />;
  const { course, lessons } = data;

  if (editingLesson || adding) {
    return (
      <LessonEditor
        courseId={course.id}
        courseTitle={course.title}
        lesson={editingLesson}
        nextNumber={lessons.length + 1}
        onClose={() => { setEditingLesson(null); setAdding(false); }}
        onSaved={(l) => {
          setData((prev) => prev && {
            ...prev,
            lessons: prev.lessons.some((x) => x.id === l.id) ? prev.lessons.map((x) => (x.id === l.id ? l : x)) : [...prev.lessons, l],
          });
          setEditingLesson(l);
          setAdding(false);
        }}
        onDeleted={(lessonId) => {
          setData((prev) => prev && { ...prev, lessons: prev.lessons.filter((x) => x.id !== lessonId) });
          setEditingLesson(null);
          setAdding(false);
        }}
      />
    );
  }

  async function move(index: number, dir: -1 | 1) {
    const to = index + dir;
    if (to < 0 || to >= lessons.length) return;
    const next = [...lessons];
    [next[index], next[to]] = [next[to], next[index]];
    setBusy("order");
    setNotice(null);
    const r = await adminRequest(`/api/admin/courses/${course.id}/lessons`, { method: "PATCH", body: JSON.stringify({ order: next.map((l) => l.id) }) });
    setBusy(null);
    if (r.status === 401) return router.replace("/admin");
    if (!r.ok) return setNotice(r.error ?? "Could not save the new order");
    setData((prev) => prev && { ...prev, lessons: next.map((l, i) => ({ ...l, order_index: i + 1 })) });
  }

  async function toggleLesson(l: AdminLesson) {
    setBusy(l.id);
    setNotice(null);
    const r = await adminRequest<AdminLesson>(`/api/admin/lessons/${l.id}`, { method: "PATCH", body: JSON.stringify({ published: !l.published }) });
    setBusy(null);
    if (r.status === 401) return router.replace("/admin");
    if (!r.ok || !r.data) return setNotice(r.error ?? "Could not update the lesson");
    setData((prev) => prev && { ...prev, lessons: prev.lessons.map((x) => (x.id === l.id ? r.data! : x)) });
  }

  return (
    <div className="space-y-8">
      <button type="button" className="eyebrow" onClick={onBack}>← All courses</button>
      <CourseForm key={course.id} course={course} enrollmentCount={data.enrollment_count} publishedLessons={lessons.filter((l) => l.published).length}
        onSaved={(c) => setData((prev) => prev && { ...prev, course: c })} onDeleted={onBack} />

      <section>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="eyebrow">✦ Lessons ({lessons.length})</h2>
          <button type="button" className="btn-gold btn-sm" onClick={() => setAdding(true)}><Plus size={14} aria-hidden /> Add lesson</button>
        </div>
        {notice ? <p role="alert" className="mb-3 rounded-lg border border-danger/40 bg-danger/10 px-3 py-2 text-sm text-danger">{notice}</p> : null}
        {lessons.length === 0 ? (
          <EmptyState title="No lessons yet" hint="Add the first lesson. It stays a draft until you publish it." />
        ) : (
          <ol className="space-y-3">
            {lessons.map((l, i) => (
              <li key={l.id} className={`arcane-card static flex items-center gap-3 p-3 sm:p-4 ${l.published ? "" : "opacity-80"}`}>
                <span className="w-6 shrink-0 text-center font-display text-lg text-faint">{i + 1}</span>
                <div className="min-w-0 flex-1">
                  <p className="break-words font-medium text-foreground">{l.title}</p>
                  <p className="mt-0.5 text-xs text-faint">{l.published ? "Live" : "Draft"}{l.duration_minutes ? ` · ${l.duration_minutes} min` : ""} · {l.content ? `${l.content.trim().split(/\s+/).filter(Boolean).length.toLocaleString("en-US")} words` : "no text yet"}</p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button type="button" className="btn-ghost btn-sm !px-2" disabled={busy !== null || i === 0} onClick={() => move(i, -1)} aria-label={`Move ${l.title} up`}><ArrowUp size={14} aria-hidden /></button>
                  <button type="button" className="btn-ghost btn-sm !px-2" disabled={busy !== null || i === lessons.length - 1} onClick={() => move(i, 1)} aria-label={`Move ${l.title} down`}><ArrowDown size={14} aria-hidden /></button>
                  <button type="button" className="btn-ghost btn-sm" disabled={busy !== null} onClick={() => toggleLesson(l)}>{l.published ? "Hide" : "Publish"}</button>
                  <button type="button" className="btn-ghost btn-sm" onClick={() => setEditingLesson(l)} aria-label={`Edit ${l.title}`}><Pencil size={13} aria-hidden /> Edit</button>
                </div>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}

function CourseForm({ course, enrollmentCount, publishedLessons, onSaved, onDeleted }: {
  course: AdminCourse; enrollmentCount: number; publishedLessons: number; onSaved: (c: AdminCourse) => void; onDeleted: () => void;
}) {
  const router = useRouter();
  const init = () => ({
    title: course.title,
    slug: course.slug,
    description: course.description ?? "",
    level: course.level ?? "",
    weeks: course.duration_weeks == null ? "" : String(course.duration_weeks),
    price: String(Number(course.price_usd ?? 0)),
    video: course.video_edition_price_usd == null ? "" : String(Number(course.video_edition_price_usd)),
    featured: !!course.featured,
    wing: course.wing,
  });
  const [form, setForm] = useState(init);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const dirty = JSON.stringify(form) !== JSON.stringify(init());

  async function patch(body: Record<string, unknown>) {
    setBusy(true);
    setError(null);
    setSaved(false);
    const r = await adminRequest<AdminCourse>(`/api/admin/courses/${course.id}`, { method: "PATCH", body: JSON.stringify(body) });
    setBusy(false);
    if (r.status === 401) { router.replace("/admin"); return null; }
    if (!r.ok || !r.data) { setError(r.error ?? "Could not save"); return null; }
    onSaved(r.data);
    return r.data;
  }

  async function save() {
    const c = await patch({
      title: form.title, slug: form.slug, description: form.description, level: form.level || null,
      duration_weeks: form.weeks === "" ? null : form.weeks, price_usd: form.price,
      video_edition_price_usd: form.video === "" ? null : form.video, featured: form.featured,
      ...(WORKSHOP ? { wing: form.wing } : {}),
    });
    if (c) setSaved(true);
  }

  async function remove() {
    if (!window.confirm(`Delete “${course.title}” and all of its lessons? This cannot be undone.`)) return;
    setBusy(true);
    const r = await adminRequest(`/api/admin/courses/${course.id}`, { method: "DELETE" });
    setBusy(false);
    if (r.status === 401) return router.replace("/admin");
    if (!r.ok) return setError(r.error ?? "Could not delete the course");
    onDeleted();
  }

  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => { setSaved(false); setForm({ ...form, [k]: e.target.value }); };
  const paid = Number(form.price) > 0;

  return (
    <section className="arcane-card static space-y-5 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl text-foreground">Course details</h2>
        <Switch
          on={course.published}
          disabled={busy || dirty}
          label={course.published ? "Published" : "Draft (hidden)"}
          onChange={async (v) => {
            if (v && !window.confirm(`Publish “${course.title}”? It will appear on the Academy page${paid ? " and people can ask to buy it" : ""}.`)) return;
            await patch({ published: v });
          }}
        />
      </div>
      {dirty ? <p className="-mt-2 text-xs text-faint">Save your changes before publishing or hiding the course.</p> : null}
      {!course.published && publishedLessons === 0 ? <p className="-mt-2 text-xs text-faint">Publish at least one lesson to be able to publish the course.</p> : null}

      <div>
        <label className="label" htmlFor="c-title">Title</label>
        <input id="c-title" className="field" value={form.title} maxLength={255} onChange={set("title")} />
      </div>
      <div>
        <label className="label" htmlFor="c-desc">Description (shown on the Academy page)</label>
        <textarea id="c-desc" rows={5} className="field resize-y" value={form.description} maxLength={4000} onChange={set("description")} />
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label className="label" htmlFor="c-price">Price (USD)</label>
          <input id="c-price" inputMode="decimal" className="field" value={form.price} onChange={set("price")} />
        </div>
        <div>
          <label className="label" htmlFor="c-video">Video edition price</label>
          <input id="c-video" inputMode="decimal" placeholder="none" className="field" value={form.video} onChange={set("video")} />
        </div>
        <div>
          <label className="label" htmlFor="c-level">Level</label>
          <select id="c-level" className="field" value={form.level} onChange={set("level")}>
            <option value="">Not set</option>
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
          </select>
        </div>
        <div>
          <label className="label" htmlFor="c-weeks">Weeks</label>
          <input id="c-weeks" inputMode="numeric" placeholder="optional" className="field" value={form.weeks} onChange={set("weeks")} />
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="c-slug">Web address (slug)</label>
          <input id="c-slug" className="field" value={form.slug} onChange={set("slug")} />
          {form.slug !== course.slug ? <p className="mt-1 text-xs text-faint">Changing this breaks links people already have to the course.</p> : null}
        </div>
        {WORKSHOP ? (
          <div>
            <label className="label" htmlFor="c-wing">Wing</label>
            <select id="c-wing" className="field" value={form.wing} onChange={set("wing")}>
              <option value="spiritual">Spiritual</option>
              <option value="tech">Technology</option>
            </select>
          </div>
        ) : null}
      </div>
      <Switch on={form.featured} label="Featured (listed first)" onChange={(v) => { setSaved(false); setForm({ ...form, featured: v }); }} />
      {paid && enrollmentCount > 0 ? <p className="text-xs text-faint">Price changes only apply to future purchases. Existing students keep the price they paid.</p> : null}

      {error ? <p role="alert" className="text-sm text-danger">{error}</p> : null}
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" className="btn-gold btn-sm" onClick={save} disabled={busy || !dirty}>
          {busy ? <Loader2 size={14} className="animate-spin" aria-hidden /> : null} Save details
        </button>
        {dirty ? <button type="button" className="btn-ghost btn-sm" onClick={() => { setForm(init()); setError(null); }} disabled={busy}>Discard</button> : null}
        {saved && !dirty ? <span role="status" className="text-sm text-signal">Saved</span> : null}
        <button type="button" className="btn-ghost btn-sm ml-auto text-danger" onClick={remove} disabled={busy || enrollmentCount > 0}
          title={enrollmentCount > 0 ? "Courses with students can only be unpublished" : undefined}>
          Delete course
        </button>
      </div>
    </section>
  );
}
