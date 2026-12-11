import { usd, usdCompact, type MonthPoint } from "@/components/admin/accounting-types";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const label = (m: string, withYear: boolean) => `${MONTHS[Number(m.slice(5, 7)) - 1]}${withYear ? ` ’${m.slice(2, 4)}` : ""}`;

/** Income and expenses side by side for each month. Plain SVG so it scales to any phone width. */
export function MonthlyChart({ months }: { months: MonthPoint[] }) {
  const W = 640, H = 280, L = 60, R = 8, T = 16, B = 40;
  const max = Math.max(1, ...months.flatMap((m) => [m.income, m.expenses]));
  // Round the top of the scale to a tidy number
  const pow = 10 ** Math.floor(Math.log10(max / 100));
  const top = Math.ceil(max / 100 / pow / 2) * pow * 2 * 100 || max;
  const plotW = W - L - R, plotH = H - T - B;
  const group = plotW / months.length;
  const bar = Math.min(26, group * 0.38);
  const y = (c: number) => T + plotH - (c / top) * plotH;
  const multiYear = months.length > 0 && months[0].month.slice(0, 4) !== months[months.length - 1].month.slice(0, 4);
  const every = Math.ceil(months.length / (multiYear ? 6 : 12));

  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Income and expenses by month">
        {[0, 0.25, 0.5, 0.75, 1].map((t) => (
          <g key={t}>
            <line x1={L} x2={W - R} y1={y(top * t)} y2={y(top * t)} stroke="var(--border)" strokeWidth={1} opacity={t === 0 ? 0.9 : 0.4} />
            <text x={L - 6} y={y(top * t) + 6} textAnchor="end" fontSize={17} fill="var(--faint)">{usdCompact(top * t)}</text>
          </g>
        ))}
        {months.map((m, i) => {
          const cx = L + group * i + group / 2;
          return (
            <g key={m.month}>
              <rect x={cx - bar - 1} y={y(m.income)} width={bar} height={Math.max(0, T + plotH - y(m.income))} rx={3} fill="var(--ok)" opacity={0.9}>
                <title>{`${label(m.month, true)} income: ${usd(m.income)}`}</title>
              </rect>
              <rect x={cx + 1} y={y(m.expenses)} width={bar} height={Math.max(0, T + plotH - y(m.expenses))} rx={3} fill="var(--danger)" opacity={0.85}>
                <title>{`${label(m.month, true)} expenses: ${usd(m.expenses)}`}</title>
              </rect>
              {i % every === 0 ? (
                <text x={cx} y={H - 12} textAnchor="middle" fontSize={17} fill="var(--muted)">{label(m.month, multiYear)}</text>
              ) : null}
            </g>
          );
        })}
      </svg>
      <figcaption className="mt-2 flex items-center gap-4 text-xs text-muted">
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: "var(--ok)" }} /> Income</span>
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: "var(--danger)" }} /> Expenses</span>
      </figcaption>
      <table className="sr-only">
        <caption>Monthly income, expenses and net</caption>
        <thead><tr><th>Month</th><th>Income</th><th>Refunds</th><th>Expenses</th><th>Net</th></tr></thead>
        <tbody>
          {months.map((m) => (
            <tr key={m.month}><td>{label(m.month, true)}</td><td>{usd(m.income)}</td><td>{usd(m.refunds)}</td><td>{usd(m.expenses)}</td><td>{usd(m.net)}</td></tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
