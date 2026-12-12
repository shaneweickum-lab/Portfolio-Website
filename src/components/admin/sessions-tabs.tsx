"use client";

import Link from "next/link";
import { CalendarDays, Clock4, List } from "lucide-react";

/** Switches between the three views of the Sessions area. */
export function SessionsTabs({ active }: { active: "calendar" | "list" | "availability" }) {
  const tabs = [
    { id: "calendar", label: "Calendar", href: "/admin/appointments", icon: CalendarDays },
    { id: "list", label: "List", href: "/admin/appointments?view=list", icon: List },
    { id: "availability", label: "Availability", href: "/admin/availability", icon: Clock4 },
  ] as const;
  return (
    <nav aria-label="Sessions views" className="mb-6 flex flex-wrap gap-2">
      {tabs.map((t) => (
        <Link key={t.id} href={t.href} aria-current={active === t.id ? "page" : undefined}
          className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-sm transition-colors ${
            active === t.id ? "border-signal bg-signal/15 text-bright" : "border-border text-muted hover:border-signal/50 hover:text-foreground"
          }`}>
          <t.icon size={14} aria-hidden /> {t.label}
        </Link>
      ))}
    </nav>
  );
}
