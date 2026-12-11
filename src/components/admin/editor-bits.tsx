"use client";

export const slugify = (s: string) =>
  s.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 100);

export function Switch({ on, label, onChange, disabled }: { on: boolean; label: string; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={on} disabled={disabled} onClick={() => onChange(!on)} className="flex items-center gap-2 text-sm text-muted">
      <span className={`relative h-6 w-11 shrink-0 rounded-full border transition-colors ${on ? "border-signal bg-signal/30" : "border-border bg-surface-muted"}`}>
        <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-bright shadow transition-all ${on ? "left-[1.35rem]" : "left-0.5 bg-faint"}`} />
      </span>
      {label}
    </button>
  );
}

