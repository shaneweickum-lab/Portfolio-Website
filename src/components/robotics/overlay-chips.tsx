"use client";

import type { OverlayFlags } from "@/game/geometry/overlays";

const CHIPS: { key: keyof OverlayFlags; label: string; title: string }[] = [
  { key: "com", label: "Centre of mass", title: "Estimated from part masses at each part's position. A diagnostic, not a simulated value." },
  { key: "sensors", label: "Sensor fields", title: "Where each fitted sensor looks (workshop shows them shortened). Uses only your robot, never the map." },
  { key: "footprint", label: "Footprint", title: "The chassis outline on the floor." },
];

/** Optional engineering overlays. They draw only what comes from the robot's own parts, so they are safe in Blind Mode. */
export function OverlayChips({ value, onChange, className = "" }: { value: OverlayFlags; onChange: (v: OverlayFlags) => void; className?: string }) {
  return (
    <div className={`flex flex-wrap gap-1.5 ${className}`} role="group" aria-label="Engineering overlays">
      {CHIPS.map((c) => (
        <button key={c.key} type="button" title={c.title} aria-pressed={value[c.key]} onClick={() => onChange({ ...value, [c.key]: !value[c.key] })}
          className={`rounded-full border px-2.5 py-0.5 text-[0.7rem] backdrop-blur-sm ${value[c.key] ? "border-signal bg-signal/25 text-foreground" : "border-signal/25 bg-black/40 text-muted"}`}>{c.label}</button>
      ))}
    </div>
  );
}
