"use client";

import { useState } from "react";
import { Download } from "lucide-react";
import { useAdminData } from "@/components/admin/api";
import { ErrorState, LoadingState, PageHeader } from "@/components/admin/ui";
import { AccountingOverview } from "@/components/admin/accounting-overview";
import { AccountingLedger } from "@/components/admin/accounting-ledger";
import type { AccountingData } from "@/components/admin/accounting-types";

const PRESETS = [
  ["ytd", "Year to date"], ["this_month", "This month"], ["last_month", "Last month"], ["this_quarter", "This quarter"],
  ["last_quarter", "Last quarter"], ["last_12", "Last 12 months"], ["last_year", "Last year"], ["all", "All time"], ["custom", "Custom range…"],
] as const;
const TABS = [["overview", "Overview"], ["ledger", "Ledger"]] as const;

export function AccountingView() {
  const [tab, setTab] = useState<(typeof TABS)[number][0]>("overview");
  const [preset, setPreset] = useState<string>("ytd");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [applied, setApplied] = useState<{ from: string; to: string } | null>(null);

  const query = preset === "custom" ? (applied ? `preset=custom&from=${applied.from}&to=${applied.to}` : "preset=ytd") : `preset=${preset}`;
  const url = `/api/admin/accounting?${query}`;
  const { data, error, loading, reload } = useAdminData<AccountingData>(url);
  const stale = !!data && data.range.key !== (preset === "custom" && applied ? `custom:${applied.from}:${applied.to}` : preset === "custom" ? "ytd" : preset);

  return (
    <>
      <PageHeader eyebrow="The books" title="Accounting">
        <a href={`/api/admin/accounting/export?${query}`} className="btn-ghost btn-sm" download>
          <Download size={14} aria-hidden /> Export CSV
        </a>
      </PageHeader>

      <div className="mb-6 flex flex-wrap items-end gap-3">
        <div>
          <label className="label" htmlFor="acct-range">Period</label>
          <select id="acct-range" className="field" value={preset} onChange={(e) => setPreset(e.target.value)}>
            {PRESETS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
        </div>
        {preset === "custom" ? (
          <>
            <div>
              <label className="label" htmlFor="acct-from">From</label>
              <input id="acct-from" type="date" className="field" value={from} onChange={(e) => setFrom(e.target.value)} />
            </div>
            <div>
              <label className="label" htmlFor="acct-to">To</label>
              <input id="acct-to" type="date" className="field" value={to} onChange={(e) => setTo(e.target.value)} />
            </div>
            <button type="button" className="btn-gold btn-sm mb-0.5" disabled={!from || !to} onClick={() => setApplied({ from, to })}>Apply</button>
          </>
        ) : null}
        {data ? <p className="pb-2.5 text-sm text-muted">{data.range.from} to {data.range.to}</p> : null}
      </div>

      <div role="tablist" aria-label="Accounting sections" className="mb-8 flex gap-2">
        {TABS.map(([id, label]) => (
          <button key={id} type="button" role="tab" id={`acct-tab-${id}`} aria-selected={tab === id} aria-controls={`acct-panel-${id}`} onClick={() => setTab(id)}
            className={`rounded-full border px-4 py-2 text-sm transition-colors ${tab === id ? "border-signal bg-signal/15 text-bright" : "border-border text-muted hover:text-foreground"}`}>
            {label}
          </button>
        ))}
      </div>

      {loading && !data ? <LoadingState /> : error && !data ? <ErrorState message={error} onRetry={reload} /> : data ? (
        <div role="tabpanel" id={`acct-panel-${tab}`} aria-labelledby={`acct-tab-${tab}`} className={stale ? "opacity-60 transition-opacity" : "transition-opacity"} aria-busy={stale}>
          {error ? <p role="alert" className="mb-4 rounded-lg border border-danger/40 bg-danger/10 px-3 py-2 text-sm text-danger">{error}</p> : null}
          {tab === "overview" ? <AccountingOverview data={data} onChanged={reload} /> : <AccountingLedger data={data} onChanged={reload} />}
        </div>
      ) : null}
    </>
  );
}
