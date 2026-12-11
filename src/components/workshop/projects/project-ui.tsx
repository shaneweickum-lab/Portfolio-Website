import { statusLabel } from "./data";

const STATUS_CLASS: Record<string, string> = {
  active: "badge-pending",
  shipped: "text-ember",
  experimental: "text-ember",
  archived: "text-faint",
};

export function StatusBadge({ status }: { status: string }) {
  return <span className={`badge ${STATUS_CLASS[status] ?? "text-faint"}`}>{statusLabel(status)}</span>;
}

export function TechChips({ tech, max }: { tech: string[]; max?: number }) {
  if (!tech.length) return null;
  const shown = typeof max === "number" ? tech.slice(0, max) : tech;
  return (
    <ul className="flex flex-wrap gap-2">
      {shown.map((t) => (
        <li key={t} className="rounded-md border border-signal/25 bg-signal/5 px-2 py-0.5 font-mono text-[0.7rem] text-ember">
          {t}
        </li>
      ))}
      {typeof max === "number" && tech.length > max && (
        <li className="px-1 py-0.5 font-mono text-[0.7rem] text-faint">+{tech.length - max}</li>
      )}
    </ul>
  );
}
