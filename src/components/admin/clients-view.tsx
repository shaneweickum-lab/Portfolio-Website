"use client";

import { useMemo, useState } from "react";
import { Mail, Search } from "lucide-react";
import { useAdminData } from "@/components/admin/api";
import { EmptyState, ErrorState, LoadingState, PageHeader } from "@/components/admin/ui";
import { CommunityTabs } from "@/components/admin/community-tabs";

interface ClientRow {
  id: string;
  name: string;
  email: string;
  timezone: string | null;
  created_at: string;
  appointments: { count: number }[] | null;
}

export function ClientsView() {
  const { data, error, loading, reload } = useAdminData<ClientRow[]>("/api/admin/clients");
  const [query, setQuery] = useState("");

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (data ?? []).filter((c) => !q || c.name.toLowerCase().includes(q) || c.email.toLowerCase().includes(q));
  }, [data, query]);

  const sessions = (c: ClientRow) => c.appointments?.[0]?.count ?? 0;
  const joined = (c: ClientRow) => new Date(c.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

  return (
    <>
      <PageHeader eyebrow="Community" title="Clients">
        {data ? <span className="text-sm text-muted">{data.length} total</span> : null}
      </PageHeader>
      <CommunityTabs active="clients" />

      <div className="relative mb-6 max-w-md">
        <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-faint" aria-hidden />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by name or email"
          aria-label="Search clients"
          className="field pl-10"
        />
      </div>

      {loading && !data ? <LoadingState /> : error && !data ? <ErrorState message={error} onRetry={reload} /> : rows.length === 0 ? (
        <EmptyState title={query ? "No clients match" : "No clients yet"} hint={query ? "Try a different search." : "Clients appear here after their first booking."} />
      ) : (
        <>
          <div className="arcane-card static hidden overflow-hidden md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-signal/15 text-xs uppercase tracking-[0.14em] text-ember">
                <tr>
                  <th className="px-5 py-3 font-medium">Name</th>
                  <th className="px-5 py-3 font-medium">Email</th>
                  <th className="px-5 py-3 font-medium">Timezone</th>
                  <th className="px-5 py-3 font-medium">Sessions</th>
                  <th className="px-5 py-3 font-medium">Joined</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {rows.map((c) => (
                  <tr key={c.id} className="transition-colors hover:bg-signal/5">
                    <td className="px-5 py-3.5 text-foreground">{c.name}</td>
                    <td className="max-w-[18rem] truncate px-5 py-3.5">
                      <a href={`mailto:${c.email}`} className="text-bright hover:underline">{c.email}</a>
                    </td>
                    <td className="px-5 py-3.5 text-muted">{c.timezone ?? "—"}</td>
                    <td className="px-5 py-3.5 text-foreground">{sessions(c)}</td>
                    <td className="px-5 py-3.5 text-muted">{joined(c)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="space-y-3 md:hidden">
            {rows.map((c) => (
              <li key={c.id} className="arcane-card static p-4">
                <div className="flex items-start justify-between gap-3">
                  <p className="min-w-0 truncate font-medium text-foreground">{c.name}</p>
                  <span className="shrink-0 text-xs text-muted">{sessions(c)} session{sessions(c) === 1 ? "" : "s"}</span>
                </div>
                <a href={`mailto:${c.email}`} className="mt-1 flex items-center gap-1.5 break-all text-sm text-bright">
                  <Mail size={13} className="shrink-0" aria-hidden /> {c.email}
                </a>
                <p className="mt-1 text-xs text-muted">{c.timezone ?? "No timezone"} · Joined {joined(c)}</p>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}
