"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogoutButton } from "./logout-button";

const ITEMS = [
  { href: "/client/dashboard", label: "Dashboard" },
  { href: "/client/appointments", label: "Appointments" },
  { href: "/client/readings", label: "Readings" },
  { href: "/client/learning", label: "Learning" },
  { href: "/client/journal", label: "Journal" },
  { href: "/client/studio", label: "Studio" },
  { href: "/client/numerology", label: "Numerology", also: ["/client/codex"] },
  { href: "/client/settings", label: "Settings" },
];

export function PortalNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Sanctuary" className="mb-10 border-b border-signal/15">
      <div className="-mx-1 flex items-center gap-1 overflow-x-auto px-1 pb-px [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {ITEMS.map((item) => {
          const active = [item.href, ...(item.also ?? [])].some((h) => pathname === h || pathname.startsWith(`${h}/`));
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`relative shrink-0 whitespace-nowrap px-3 py-3 text-sm transition-colors ${
                active ? "text-bright" : "text-muted hover:text-foreground"
              }`}
            >
              {item.label}
              {active && (
                <span className="absolute inset-x-2 -bottom-px h-px bg-gradient-to-r from-transparent via-signal to-transparent shadow-[0_0_10px_rgb(var(--signal-rgb)/0.9)]" />
              )}
            </Link>
          );
        })}
        <span className="ml-auto" />
        <LogoutButton />
      </div>
    </nav>
  );
}
