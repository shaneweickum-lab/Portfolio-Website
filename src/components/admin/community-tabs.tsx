"use client";

import Link from "next/link";
import { FlaskConical, LayoutGrid, MessageSquareQuote, Users } from "lucide-react";
import { useAdminData } from "@/components/admin/api";

/** How many client testimonials are waiting for review. */
export function usePendingTestimonials(skip = false) {
  const { data } = useAdminData<{ pending: number }>(skip ? null : "/api/admin/testimonials?count=pending");
  return data?.pending ?? 0;
}

/** How many member-designed spreads are waiting for review. */
export function usePendingSpreads() {
  const { data } = useAdminData<{ pending: number }>("/api/admin/spreads?count=pending");
  return data?.pending ?? 0;
}

// Read per module (not imported) so the build can drop hidden-Workshop code from the browser bundle.
const WORKSHOP = process.env.WORKSHOP_FLAG === "true";

/** How many student-written prompts are waiting for review. */
export function usePendingPrompts() {
  const { data } = useAdminData<{ pending: number }>(WORKSHOP ? "/api/admin/prompts?count=pending" : null);
  return data?.pending ?? 0;
}

/** Clients | Testimonials | Spreads. Pass `pending` when the page already knows it; otherwise it is fetched. */
export function CommunityTabs({ active, pending: given }: { active: "clients" | "testimonials" | "spreads" | "prompts"; pending?: number }) {
  const fetched = usePendingTestimonials(given !== undefined);
  const pending = given ?? fetched;
  const tabs = [
    { id: "clients", label: "Clients", href: "/admin/clients", icon: Users },
    { id: "testimonials", label: "Testimonials", href: "/admin/testimonials", icon: MessageSquareQuote },
    { id: "spreads", label: "Spreads", href: "/admin/spreads", icon: LayoutGrid },
    ...(WORKSHOP ? [{ id: "prompts", label: "Prompts", href: "/admin/prompts", icon: FlaskConical } as const] : []),
  ] as const;
  const spreads = usePendingSpreads();
  const prompts = usePendingPrompts();
  return (
    <nav aria-label="Community views" className="mb-6 flex flex-wrap gap-2">
      {tabs.map((t) => (
        <Link key={t.id} href={t.href} aria-current={active === t.id ? "page" : undefined}
          className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-sm transition-colors ${
            active === t.id ? "border-signal bg-signal/15 text-bright" : "border-border text-muted hover:border-signal/50 hover:text-foreground"
          }`}>
          <t.icon size={14} aria-hidden /> {t.label}
          {(() => { const n = t.id === "testimonials" ? pending : t.id === "spreads" ? spreads : t.id === "prompts" ? prompts : 0; return n > 0 ? <span className="ml-1 rounded-full bg-signal px-1.5 text-[11px] font-semibold text-background">{n}</span> : null; })()}
        </Link>
      ))}
    </nav>
  );
}
