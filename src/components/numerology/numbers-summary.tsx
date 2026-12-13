import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { Medallion } from "@/components/numerology/medallion";
import { meaning } from "@/data/numerology";
import { chartLink, type NumerologySnapshot } from "@/lib/numerology-booking";

const fmtDate = (s: string) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString(undefined, { timeZone: "UTC", day: "numeric", month: "long", year: "numeric" });
};

/** The numbers a client shared for a session, at a glance, with a link to the full chart. */
export function NumbersSummary({ s, compact = false, linkLabel = "Open the full chart" }: { s: NumerologySnapshot; compact?: boolean; linkLabel?: string }) {
  const n = s.numbers;
  const core: [string, number | null][] = [
    ["Life Path", n.life_path], ["Expression", n.expression], ["Soul Urge", n.soul_urge],
    ["Personality", n.personality], ["Birthday", n.birthday], ["Maturity", n.maturity],
  ];
  return (
    <div>
      {!compact ? (
        <p className="mb-4 text-sm text-muted">
          {s.birth_name} · born {fmtDate(s.birth_date)}
          {s.current_name ? <> · now goes by {s.current_name}{n.current_name ? ` (${n.current_name})` : ""}</> : null}
        </p>
      ) : null}
      <ul className={`grid gap-3 ${compact ? "grid-cols-3 sm:grid-cols-6" : "grid-cols-2 sm:grid-cols-3"}`}>
        {core.filter(([, v]) => v != null).map(([label, v]) => (
          <li key={label} className="flex items-center gap-3">
            <Medallion n={v!} size="sm" />
            <div className="min-w-0">
              <p className="text-[11px] uppercase tracking-wider text-faint">{label}</p>
              {!compact ? <p className="truncate text-sm text-foreground">{meaning(v!).title}</p> : null}
            </div>
          </li>
        ))}
      </ul>
      {!compact ? (
        <div className="mt-4 space-y-1 text-sm text-muted">
          {s.session_day ? (
            <p>On the day of the session: Personal Year <span className="text-foreground">{s.session_day.personal_year}</span>, Month <span className="text-foreground">{s.session_day.personal_month}</span>, Day <span className="text-foreground">{s.session_day.personal_day}</span>.</p>
          ) : null}
          {s.karmic_debts.length ? <p>Karmic debt: <span className="text-foreground">{s.karmic_debts.join(", ")}</span></p> : null}
          {s.karmic_lessons.length ? <p>Karmic lessons: <span className="text-foreground">{s.karmic_lessons.join(", ")}</span></p> : null}
        </div>
      ) : null}
      <Link href={chartLink(s)} target="_blank" rel="noopener" className="mt-4 inline-flex items-center gap-1.5 text-sm text-signal hover:text-bright">
        {linkLabel} <ExternalLink size={13} aria-hidden />
      </Link>
    </div>
  );
}
