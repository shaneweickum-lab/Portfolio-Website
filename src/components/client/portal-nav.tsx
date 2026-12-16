"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogoutButton } from "./logout-button";
import { useWaiting } from "./use-waiting";

// Read per module (not imported) so the build can drop hidden-Workshop code from the browser bundle.
const WORKSHOP = process.env.WORKSHOP_FLAG === "true";

const ITEMS: { href: string; label: string; badge?: boolean; also?: string[] }[] = [
  { href: "/client/dashboard", label: "Dashboard" },
  { href: "/client/appointments", label: "Appointments" },
  { href: "/client/readings", label: "Readings" },
  { href: "/client/learning", label: "Learning", also: ["/client/classroom"] },
  { href: "/client/journal", label: "Journal" },
  { href: "/client/studio", label: "Studio" },
  ...(WORKSHOP ? [{ href: "/client/lab", label: "Prompt Lab" }, { href: "/client/build-log", label: "Build log" }] : []),
  { href: "/client/friends", label: "Friends", badge: true },
  { href: "/client/numerology", label: "Numerology", also: ["/client/codex"] },
  { href: "/client/settings", label: "Settings" },
];

/** The tab row for tablets and desktops (phones get the app shell's bottom tab bar instead). */
export function PortalNav() {
  const pathname = usePathname();
  const waiting = useWaiting();
  return (
    <nav aria-label="Sanctuary" className="mb-10 hidden border-b border-signal/15 md:block">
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
              {"badge" in item && item.badge && waiting > 0 ? <span className="ml-1.5 rounded-full bg-signal px-1.5 text-[10px] font-semibold text-background" aria-label={`${waiting} waiting`}>{waiting}</span> : null}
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
