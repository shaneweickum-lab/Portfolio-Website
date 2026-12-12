"use client";

import Link from "next/link";
import { MessageSquareQuote, Users } from "lucide-react";

/** Clients | Testimonials. */
export function CommunityTabs({ active, pending = 0 }: { active: "clients" | "testimonials"; pending?: number }) {
  const tabs = [
    { id: "clients", label: "Clients", href: "/admin/clients", icon: Users },
    { id: "testimonials", label: "Testimonials", href: "/admin/testimonials", icon: MessageSquareQuote },
  ] as const;
  return (
    <nav aria-label="Community views" className="mb-6 flex flex-wrap gap-2">
      {tabs.map((t) => (
        <Link key={t.id} href={t.href} aria-current={active === t.id ? "page" : undefined}
          className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-sm transition-colors ${
            active === t.id ? "border-signal bg-signal/15 text-bright" : "border-border text-muted hover:border-signal/50 hover:text-foreground"
          }`}>
          <t.icon size={14} aria-hidden /> {t.label}
          {t.id === "testimonials" && pending > 0 ? <span className="ml-1 rounded-full bg-signal px-1.5 text-[11px] font-semibold text-background">{pending}</span> : null}
        </Link>
      ))}
    </nav>
  );
}
