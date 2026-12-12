"use client";

import { useState } from "react";
import { Download } from "lucide-react";
import { useAdminData } from "@/components/admin/api";
import { ErrorState, LoadingState, PageHeader } from "@/components/admin/ui";
import { AccountingOverview } from "@/components/admin/accounting-overview";
import { AccountingLedger } from "@/components/admin/accounting-ledger";
import { AccountingReports } from "@/components/admin/accounting-reports";
import { AccountingTaxes } from "@/components/admin/accounting-taxes";
import { AccountingRecurring } from "@/components/admin/accounting-recurring";
import { AccountingActivity, AccountingSettings } from "@/components/admin/accounting-admin";
import type { AccountingData } from "@/components/admin/accounting-types";

const PRESETS = [
  ["ytd", "Year to date"], ["this_month", "This month"], ["last_month", "Last month"], ["this_quarter", "This quarter"],
  ["last_quarter", "Last quarter"], ["last_12", "Last 12 months"], ["last_year", "Last year"], ["all", "All time"], ["custom", "Custom range…"],
] as const;
const TABS = [
  ["overview", "Dashboard"], ["ledger", "Ledger"], ["reports", "Reports"], ["taxes", "Taxes"],
  ["recurring", "Recurring"], ["activity", "Activity"], ["settings", "Settings"],
] as const;
export type AcctTab = (typeof TABS)[number][0];
/** Tabs that read the selected period. */
const PERIOD_TABS: AcctTab[] = ["overview", "ledger", "reports", "settings"];

export function AccountingView() {
  const [tab, setTab] = useState<AcctTab>("overview");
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
        {data?.closed_through ? <span className="text-xs text-faint">Closed through {data.closed_through}</span> : null}
        <a href={`/api/admin/accounting/export?${query}`} className="btn-ghost btn-sm print:hidden" download>
          <Download size={14} aria-hidden /> Export CSV
        </a>
      </PageHeader>

      <div role="tablist" aria-label="Accounting sections" className="-mx-4 mb-6 flex gap-2 overflow-x-auto px-4 pb-1 print:hidden sm:mx-0 sm:flex-wrap sm:px-0">
        {TABS.map(([id, label]) => {
          const n = id === "recurring" ? data?.attention.recurring_due : id === "ledger" ? data?.attention.flagged : id === "taxes" && data?.attention.next_tax?.status === "overdue" ? 1 : 0;
          return (
            <button key={id} type="button" role="tab" id={`acct-tab-${id}`} aria-selected={tab === id} aria-controls={`acct-panel-${id}`} onClick={() => setTab(id)}
              className={`relative shrink-0 rounded-full border px-4 py-2 text-sm transition-colors ${tab === id ? "border-signal bg-signal/15 text-bright" : "border-border text-muted hover:text-foreground"}`}>
              {label}
              {n ? <span className="ml-1.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-signal px-1 text-[10px] font-semibold text-[var(--onaccent)]">{n}</span> : null}
            </button>
          );
        })}
      </div>

      <div className={`mb-8 flex flex-wrap items-end gap-3 print:hidden ${PERIOD_TABS.includes(tab) ? "" : "hidden"}`}>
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

      {loading && !data ? <LoadingState /> : error && !data ? <ErrorState message={error} onRetry={reload} /> : data ? (
        <div role="tabpanel" id={`acct-panel-${tab}`} aria-labelledby={`acct-tab-${tab}`} className={stale ? "opacity-60 transition-opacity" : "transition-opacity"} aria-busy={stale}>
          {error ? <p role="alert" className="mb-4 rounded-lg border border-danger/40 bg-danger/10 px-3 py-2 text-sm text-danger">{error}</p> : null}
          {tab === "overview" ? <AccountingOverview data={data} onGo={setTab} />
            : tab === "ledger" ? <AccountingLedger data={data} onChanged={reload} />
            : tab === "reports" ? <AccountingReports data={data} />
            : tab === "taxes" ? <AccountingTaxes closedThrough={data.closed_through} onChanged={reload} />
            : tab === "recurring" ? <AccountingRecurring onChanged={reload} />
            : tab === "activity" ? <AccountingActivity />
            : <AccountingSettings key={`${data.set_aside_percent}-${data.closed_through}`} data={data} onChanged={reload} />}
        </div>
      ) : null}
    </>
  );
}
