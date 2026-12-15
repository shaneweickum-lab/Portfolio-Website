"use client";

import { useEffect, useState } from "react";
import { Reveal } from "@/components/magic/reveal";
import { PageSkeleton } from "@/components/client/skeleton";
import { ErrorNote, PageHeader } from "@/components/client/page-header";
import { api, type ClientInfo } from "@/components/client/api";
import { PasskeyManager } from "@/components/passkeys";
import { NotificationsCard } from "@/components/client/notifications-card";
import { ChangePasswordSection, DeleteAccountSection, ExportSection } from "@/components/client/account-sections";

const OPTIONS: { value: string; label: string }[] = [
  { value: "30", label: "30 days" },
  { value: "90", label: "90 days" },
  { value: "180", label: "6 months" },
  { value: "365", label: "1 year (default)" },
  { value: "forever", label: "Keep forever" },
];

export default function SettingsPage() {
  const [client, setClient] = useState<ClientInfo | null>(null);
  const [retention, setRetention] = useState("365");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      api<{ client: ClientInfo }>("/api/auth/me"),
      api<{ retention_days: number | null }>("/api/client/journal/settings"),
    ])
      .then(([me, s]) => {
        if (cancelled) return;
        setClient(me.client);
        setRetention(s.retention_days === null ? "forever" : String(s.retention_days));
      })
      .catch((e) => !cancelled && setLoadError(e instanceof Error ? e.message : "Failed to load settings"));
    return () => {
      cancelled = true;
    };
  }, []);

  async function save() {
    setSaving(true);
    setSaved(false);
    setSaveError(null);
    try {
      await api("/api/client/journal/settings", {
        method: "PUT",
        body: JSON.stringify({ retention_days: retention === "forever" ? null : Number(retention) }),
      });
      setSaved(true);
    } catch (e) {
      setSaveError(e instanceof Error ? e.message : "Could not save settings");
    } finally {
      setSaving(false);
    }
  }

  if (loadError) return <ErrorNote message={loadError} />;
  if (!client) return <PageSkeleton rows={2} />;

  const rows = [
    { label: "Name", value: client.name },
    { label: "Email", value: client.email },
    { label: "Timezone", value: client.timezone || "Not set" },
  ];

  return (
    <div>
      <PageHeader eyebrow="Preferences" title="Settings" subtitle="Your account, journal preferences and data." />

      <div className="space-y-8">
        <Reveal>
          <section className="arcane-card static p-6 sm:p-8">
            <h2 className="font-display text-2xl font-semibold text-foreground">Account</h2>
            <dl className="mt-5 space-y-4">
              {rows.map((r) => (
                <div key={r.label}>
                  <dt className="label mb-1">{r.label}</dt>
                  <dd className="break-words text-foreground">{r.value}</dd>
                </div>
              ))}
            </dl>
          </section>
        </Reveal>

        <Reveal delay={0.06}>
          <NotificationsCard />
        </Reveal>

        <Reveal delay={0.08}>
          <section className="arcane-card static p-6 sm:p-8">
            <h2 className="font-display text-2xl font-semibold text-foreground">Journal retention</h2>
            <p className="mt-2 text-sm text-muted">
              Choose how long you&apos;d like entries kept. Entries older than this are removed automatically each night. Choose &ldquo;Keep forever&rdquo; to keep them until you delete them yourself.
            </p>
            <label htmlFor="retention" className="label mt-6">Keep entries for</label>
            <select
              id="retention"
              className="field max-w-xs"
              value={retention}
              onChange={(e) => {
                setRetention(e.target.value);
                setSaved(false);
              }}
            >
              {OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
            <div className="mt-6 flex flex-wrap items-center gap-4">
              <button type="button" onClick={save} disabled={saving} className="btn-gold">
                {saving ? "Saving…" : "Save preference"}
              </button>
              {saved && <p role="status" className="text-sm text-ok">✓ Preference saved</p>}
            </div>
            {saveError && <div className="mt-4"><ErrorNote message={saveError} /></div>}
          </section>
        </Reveal>

        <Reveal delay={0.12}>
          <PasskeyManager scope="client" />
        </Reveal>

        <Reveal delay={0.14}>
          <ChangePasswordSection />
        </Reveal>

        <Reveal delay={0.16}>
          <ExportSection />
        </Reveal>

        <Reveal delay={0.2}>
          <DeleteAccountSection />
        </Reveal>
      </div>
    </div>
  );
}
