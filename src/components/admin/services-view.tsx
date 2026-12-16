"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Pencil } from "lucide-react";
import { adminRequest, useAdminData } from "@/components/admin/api";
import { ErrorState, LoadingState, PageHeader, money } from "@/components/admin/ui";

// Read per module (not imported) so the build can drop hidden-Workshop code from the browser bundle.
const WORKSHOP = process.env.WORKSHOP_FLAG === "true";

interface Service {
  id: string;
  name: string;
  description: string | null;
  duration_minutes: number;
  price_usd: number | string;
  active: boolean;
  coming_soon: boolean;
  category: "spiritual" | "tech";
}

type Visibility = "open" | "coming_soon" | "hidden";
const visibility = (s: { active: boolean; coming_soon: boolean }): Visibility =>
  s.coming_soon ? "coming_soon" : s.active ? "open" : "hidden";

function ServiceCard({ service, onSaved }: { service: Service; onSaved: (s: Service) => void }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: service.name,
    description: service.description ?? "",
    price: String(Number(service.price_usd)),
    duration: String(service.duration_minutes),
    category: service.category,
  });

  async function send(body: Record<string, unknown>) {
    setBusy(true);
    setError(null);
    const r = await adminRequest<Service>(`/api/admin/services/${service.id}`, { method: "PATCH", body: JSON.stringify(body) });
    setBusy(false);
    if (r.status === 401) {
      router.replace("/admin");
      return false;
    }
    if (!r.ok || !r.data) {
      setError(r.error ?? "Could not save");
      return false;
    }
    onSaved(r.data);
    return true;
  }

  async function save() {
    const price = Number(form.price);
    const duration = Number(form.duration);
    if (!form.name.trim()) return setError("Name is required");
    if (!Number.isFinite(price) || price < 0 || price > 10000) return setError("Price must be between $0 and $10,000");
    if (!Number.isInteger(duration) || duration < 15 || duration > 480) return setError("Duration must be 15–480 whole minutes");
    const ok = await send({ name: form.name.trim(), description: form.description, price_usd: price, duration_minutes: duration, category: form.category });
    if (ok) setEditing(false);
  }

  function cancel() {
    setEditing(false);
    setError(null);
    setForm({ name: service.name, description: service.description ?? "", price: String(Number(service.price_usd)), duration: String(service.duration_minutes), category: service.category });
  }

  return (
    <article className={`arcane-card static p-5 ${visibility(service) === "hidden" ? "opacity-70" : ""}`}>
      {editing ? (
        <div className="space-y-4">
          <div>
            <label className="label" htmlFor={`n-${service.id}`}>Name</label>
            <input id={`n-${service.id}`} className="field" value={form.name} maxLength={255} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div>
            <label className="label" htmlFor={`d-${service.id}`}>Description</label>
            <textarea id={`d-${service.id}`} rows={3} className="field resize-y" value={form.description} maxLength={2000} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label" htmlFor={`p-${service.id}`}>Price (USD)</label>
              <input id={`p-${service.id}`} inputMode="decimal" className="field" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
            </div>
            <div>
              <label className="label" htmlFor={`m-${service.id}`}>Minutes</label>
              <input id={`m-${service.id}`} inputMode="numeric" className="field" value={form.duration} onChange={(e) => setForm({ ...form, duration: e.target.value })} />
            </div>
          </div>
          <div>
            <label className="label" htmlFor={`c-${service.id}`}>Wing</label>
            <select id={`c-${service.id}`} className="field" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as Service["category"] })}>
              <option value="spiritual">Spiritual</option>
              {WORKSHOP ? <option value="tech">Technology (tutoring)</option> : null}
            </select>
          </div>
          {error ? <p role="alert" className="text-sm text-danger">{error}</p> : null}
          <div className="flex gap-2">
            <button type="button" className="btn-gold btn-sm" onClick={save} disabled={busy}>
              {busy ? <Loader2 size={14} className="animate-spin" /> : null} Save
            </button>
            <button type="button" className="btn-ghost btn-sm" onClick={cancel} disabled={busy}>Cancel</button>
          </div>
        </div>
      ) : (
        <>
          <div className="flex items-start justify-between gap-3">
            <h2 className="min-w-0 break-words text-2xl text-foreground">{service.name}</h2>
            <button type="button" className="btn-ghost btn-sm shrink-0" onClick={() => setEditing(true)} aria-label={`Edit ${service.name}`}>
              <Pencil size={13} aria-hidden /> Edit
            </button>
          </div>
          <p className="mt-2">
            <span className={`badge ${service.category === "tech" ? "badge-completed" : "badge-confirmed"}`}>
              {WORKSHOP && service.category === "tech" ? "Technology" : "Spiritual"}
            </span>
            {service.coming_soon ? <span className="badge badge-pending ml-2">Coming soon</span> : null}
          </p>
          {service.description ? <p className="mt-2 text-sm text-muted">{service.description}</p> : null}
          <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="font-display text-3xl font-semibold text-gilded">{money(service.price_usd)}</p>
              <p className="text-xs text-muted">{service.duration_minutes} minutes</p>
            </div>
            <div>
              <label className="label" htmlFor={`v-${service.id}`}>On the website</label>
              <select
                id={`v-${service.id}`}
                className="field"
                disabled={busy}
                value={visibility(service)}
                onChange={(e) => {
                  const v = e.target.value as Visibility;
                  void send({ active: v !== "hidden", coming_soon: v === "coming_soon" });
                }}
              >
                <option value="open">Open for booking</option>
                <option value="coming_soon">Coming soon (shown, can&apos;t be booked)</option>
                <option value="hidden">Hidden</option>
              </select>
            </div>
          </div>
          {error ? <p role="alert" className="mt-3 text-sm text-danger">{error}</p> : null}
        </>
      )}
    </article>
  );
}

export function ServicesView() {
  const { data, setData, error, loading, reload } = useAdminData<Service[]>("/api/admin/services");

  return (
    <>
      <PageHeader eyebrow="Offerings" title="Services">
        {data ? <span className="text-sm text-muted">{data.filter((s) => s.active && !s.coming_soon).length} of {data.length} bookable</span> : null}
      </PageHeader>
      {loading && !data ? <LoadingState /> : error && !data ? <ErrorState message={error} onRetry={reload} /> : (
        <div className="grid gap-4 md:grid-cols-2">
          {(data ?? []).map((s) => (
            <ServiceCard key={s.id} service={s} onSaved={(u) => setData((prev) => (prev ?? []).map((x) => (x.id === u.id ? u : x)))} />
          ))}
        </div>
      )}
    </>
  );
}
