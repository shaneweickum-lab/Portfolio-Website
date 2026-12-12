"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, EyeOff, Loader2, Pencil, Plus, Star, Trash2, X } from "lucide-react";
import { adminRequest, useAdminData } from "@/components/admin/api";
import { EmptyState, ErrorState, LoadingState, PageHeader, formatWhen, one } from "@/components/admin/ui";
import { CommunityTabs } from "@/components/admin/community-tabs";
import { Switch } from "@/components/admin/editor-bits";

type TStatus = "pending" | "approved" | "hidden";
interface Testimonial {
  id: string;
  name: string;
  detail: string | null;
  quote: string;
  rating: number | null;
  status: TStatus;
  featured: boolean;
  source: "client" | "admin";
  created_at: string;
  approved_at: string | null;
  client: { id: string; name: string; email: string } | { id: string; name: string; email: string }[] | null;
}
interface Draft { name: string; detail: string; quote: string; rating: string; featured: boolean }

const FILTERS: { id: "pending" | "approved" | "hidden" | "all"; label: string }[] = [
  { id: "pending", label: "Awaiting review" },
  { id: "approved", label: "Live on site" },
  { id: "hidden", label: "Hidden" },
  { id: "all", label: "All" },
];
const STATUS_BADGE: Record<TStatus, [string, string]> = {
  pending: ["badge-pending", "Awaiting review"],
  approved: ["badge-confirmed", "Live"],
  hidden: ["badge-cancelled", "Hidden"],
};

function Form({ initial, onSave, onCancel, busy, error }: {
  initial: Draft; onSave: (d: Draft) => void; onCancel: () => void; busy: boolean; error: string | null;
}) {
  const [d, setD] = useState(initial);
  return (
    <form className="grid gap-3 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); onSave(d); }}>
      <div><label className="label" htmlFor="tf-name">Name shown</label><input id="tf-name" className="field" maxLength={80} value={d.name} onChange={(e) => setD({ ...d, name: e.target.value })} placeholder="e.g. Jordan S." /></div>
      <div><label className="label" htmlFor="tf-detail">Detail (optional)</label><input id="tf-detail" className="field" maxLength={80} value={d.detail} onChange={(e) => setD({ ...d, detail: e.target.value })} placeholder="e.g. Tarot reading" /></div>
      <div className="sm:col-span-2">
        <label className="label" htmlFor="tf-quote">Their words</label>
        <textarea id="tf-quote" rows={4} maxLength={1200} className="field resize-y" value={d.quote} onChange={(e) => setD({ ...d, quote: e.target.value })} />
        <p className="mt-1 text-right text-xs text-faint">{d.quote.length} / 1,200</p>
      </div>
      <div>
        <label className="label" htmlFor="tf-rating">Rating</label>
        <select id="tf-rating" className="field" value={d.rating} onChange={(e) => setD({ ...d, rating: e.target.value })}>
          <option value="">No rating</option>
          {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{"★".repeat(n)} ({n})</option>)}
        </select>
      </div>
      <div className="flex items-end pb-2"><Switch on={d.featured} label="Feature first on the site" onChange={(v) => setD({ ...d, featured: v })} /></div>
      {error ? <p role="alert" className="text-sm text-danger sm:col-span-2">{error}</p> : null}
      <div className="flex gap-2 sm:col-span-2">
        <button type="submit" className="btn-gold btn-sm" disabled={busy}>{busy ? <Loader2 size={14} className="animate-spin" aria-hidden /> : null} Save</button>
        <button type="button" className="btn-ghost btn-sm" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}

const toBody = (d: Draft) => ({ name: d.name, detail: d.detail.trim() || null, quote: d.quote, rating: d.rating ? Number(d.rating) : null, featured: d.featured });

export function TestimonialsView() {
  const router = useRouter();
  const { data, setData, error, loading, reload } = useAdminData<Testimonial[]>("/api/admin/testimonials");
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["id"] | null>(null);
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  const counts = useMemo(() => {
    const c = { pending: 0, approved: 0, hidden: 0, all: data?.length ?? 0 };
    for (const t of data ?? []) c[t.status] += 1;
    return c;
  }, [data]);
  // Start on the review queue when something is waiting, otherwise on what's live.
  const active = filter ?? (counts.pending ? "pending" : "approved");
  const rows = (data ?? []).filter((t) => active === "all" || t.status === active);

  function replace(t: Testimonial) {
    setData((list) => (list ?? []).map((x) => (x.id === t.id ? t : x)));
  }
  async function patch(id: string, body: object, key: string) {
    setBusy(key);
    setFormError(null);
    const r = await adminRequest<Testimonial>(`/api/admin/testimonials/${id}`, { method: "PATCH", body: JSON.stringify(body) });
    setBusy(null);
    if (r.status === 401) { router.replace("/admin"); return false; }
    if (!r.ok || !r.data) { setFormError(r.error ?? "Could not save"); return false; }
    replace(r.data);
    return true;
  }
  async function create(d: Draft) {
    setBusy("add");
    setFormError(null);
    const r = await adminRequest<Testimonial>("/api/admin/testimonials", { method: "POST", body: JSON.stringify(toBody(d)) });
    setBusy(null);
    if (r.status === 401) return router.replace("/admin");
    if (!r.ok || !r.data) return setFormError(r.error ?? "Could not save");
    setData((list) => [r.data!, ...(list ?? [])]);
    setAdding(false);
    setFilter("approved");
  }
  async function remove(id: string) {
    setBusy(`del-${id}`);
    const r = await adminRequest(`/api/admin/testimonials/${id}`, { method: "DELETE" });
    setBusy(null);
    setConfirmDelete(null);
    if (r.ok) setData((list) => (list ?? []).filter((x) => x.id !== id));
  }

  return (
    <>
      <PageHeader eyebrow="Community" title="Testimonials">
        <button type="button" className="btn-gold btn-sm" onClick={() => { setAdding(true); setEditing(null); setFormError(null); }}>
          <Plus size={15} aria-hidden /> Add testimonial
        </button>
      </PageHeader>
      <CommunityTabs active="testimonials" pending={counts.pending} />

      <p className="mb-6 max-w-3xl text-sm text-muted">
        Clients can share their experience from their Sanctuary once a session is marked completed. Nothing appears publicly until you
        approve it. Approved words show on the home, Divination and Cleansing pages, featured ones first.
      </p>

      {adding ? (
        <section className="arcane-card static mb-6 p-5 sm:p-6">
          <h2 className="mb-4 font-display text-2xl text-foreground">Add a testimonial</h2>
          <p className="mb-4 text-sm text-muted">For kind words you received elsewhere, with the person&apos;s permission to share them. It goes live straight away.</p>
          <Form initial={{ name: "", detail: "", quote: "", rating: "5", featured: false }} onSave={create} onCancel={() => setAdding(false)} busy={busy === "add"} error={formError} />
        </section>
      ) : null}

      <div className="mb-5 flex flex-wrap gap-2" role="tablist" aria-label="Filter testimonials">
        {FILTERS.map((f) => (
          <button key={f.id} type="button" role="tab" aria-selected={active === f.id} onClick={() => setFilter(f.id)}
            className={`rounded-full border px-4 py-1.5 text-sm transition-colors ${active === f.id ? "border-signal bg-signal/15 text-bright" : "border-border text-muted hover:border-signal/50 hover:text-foreground"}`}>
            {f.label}<span className="ml-1.5 text-xs opacity-70">{counts[f.id]}</span>
          </button>
        ))}
      </div>

      {loading && !data ? <LoadingState /> : error && !data ? <ErrorState message={error} onRetry={reload} /> : rows.length === 0 ? (
        <EmptyState
          title={active === "pending" ? "Nothing waiting for review" : active === "approved" ? "No testimonials live yet" : "Nothing here"}
          hint={active === "approved" ? "Approve one from your clients, or add kind words you've received elsewhere." : undefined}
        />
      ) : (
        <ul className="grid gap-4 lg:grid-cols-2">
          {rows.map((t) => {
            const c = one(t.client);
            const [badge, label] = STATUS_BADGE[t.status];
            return (
              <li key={t.id} className="arcane-card static flex flex-col p-5">
                {editing === t.id ? (
                  <Form
                    initial={{ name: t.name, detail: t.detail ?? "", quote: t.quote, rating: t.rating ? String(t.rating) : "", featured: t.featured }}
                    onSave={async (d) => { if (await patch(t.id, toBody(d), "edit")) setEditing(null); }}
                    onCancel={() => setEditing(null)} busy={busy === "edit"} error={formError}
                  />
                ) : (
                  <>
                    <div className="mb-3 flex flex-wrap items-center gap-2">
                      <span className={`badge ${badge}`}>{label}</span>
                      {t.featured ? <span className="badge badge-pending"><Star size={11} className="mr-1 inline" aria-hidden />Featured</span> : null}
                      {t.rating ? <span className="text-sm text-signal" aria-label={`${t.rating} stars`}>{"★".repeat(t.rating)}<span className="opacity-25">{"★".repeat(5 - t.rating)}</span></span> : null}
                      <span className="ml-auto text-xs text-faint">{formatWhen(t.created_at)}</span>
                    </div>
                    <blockquote className="flex-1 whitespace-pre-wrap font-display text-lg italic leading-relaxed text-foreground/90">&ldquo;{t.quote}&rdquo;</blockquote>
                    <p className="mt-3 text-sm text-foreground">— {t.name}{t.detail ? <span className="text-muted"> · {t.detail}</span> : null}</p>
                    <p className="mt-0.5 text-xs text-faint">{t.source === "admin" ? "Added by you" : c ? `From ${c.name} (${c.email}) via their Sanctuary` : "From a client"}</p>

                    <div className="mt-4 flex flex-wrap gap-2 border-t border-border/60 pt-4">
                      {t.status !== "approved" ? (
                        <button type="button" className="btn-gold btn-sm" disabled={!!busy} onClick={() => patch(t.id, { status: "approved" }, `ap-${t.id}`)}>
                          {busy === `ap-${t.id}` ? <Loader2 size={14} className="animate-spin" aria-hidden /> : <Check size={14} aria-hidden />} Approve
                        </button>
                      ) : null}
                      {t.status !== "hidden" ? (
                        <button type="button" className="btn-ghost btn-sm" disabled={!!busy} onClick={() => patch(t.id, { status: "hidden" }, `hd-${t.id}`)}>
                          <EyeOff size={14} aria-hidden /> Hide
                        </button>
                      ) : null}
                      <button type="button" className="btn-ghost btn-sm" disabled={!!busy} aria-pressed={t.featured} onClick={() => patch(t.id, { featured: !t.featured }, `ft-${t.id}`)}>
                        <Star size={14} aria-hidden className={t.featured ? "fill-current text-signal" : ""} /> {t.featured ? "Unfeature" : "Feature"}
                      </button>
                      <button type="button" className="btn-ghost btn-sm" onClick={() => { setEditing(t.id); setAdding(false); setFormError(null); }}>
                        <Pencil size={14} aria-hidden /> Edit
                      </button>
                      {confirmDelete === t.id ? (
                        <span className="flex items-center gap-1.5">
                          <button type="button" className="btn-ghost btn-danger btn-sm" disabled={!!busy} onClick={() => remove(t.id)}>
                            {busy === `del-${t.id}` ? <Loader2 size={14} className="animate-spin" aria-hidden /> : <Trash2 size={14} aria-hidden />} Delete for good
                          </button>
                          <button type="button" className="btn-ghost btn-sm !px-2" aria-label="Keep" onClick={() => setConfirmDelete(null)}><X size={14} aria-hidden /></button>
                        </span>
                      ) : (
                        <button type="button" className="btn-ghost btn-sm ml-auto text-danger" onClick={() => setConfirmDelete(t.id)} aria-label="Delete testimonial">
                          <Trash2 size={14} aria-hidden />
                        </button>
                      )}
                    </div>
                  </>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {formError && !adding && !editing ? <p role="alert" className="mt-4 text-sm text-danger">{formError}</p> : null}
    </>
  );
}
