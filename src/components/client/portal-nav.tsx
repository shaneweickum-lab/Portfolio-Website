"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { LogoutButton } from "./logout-button";

const ITEMS = [
  { href: "/client/dashboard", label: "Dashboard" },
  { href: "/client/appointments", label: "Appointments" },
  { href: "/client/readings", label: "Readings" },
  { href: "/client/learning", label: "Learning" },
  { href: "/client/journal", label: "Journal" },
  { href: "/client/studio", label: "Studio" },
  { href: "/client/friends", label: "Friends", badge: true },
  { href: "/client/numerology", label: "Numerology", also: ["/client/codex"] },
  { href: "/client/settings", label: "Settings" },
];

/** How many things are waiting in the friends area: requests, invitations and unread messages. */
function useWaiting() {
  const [n, setN] = useState(0);
  useEffect(() => {
    let off = false;
    const load = () => { if (!document.hidden) fetch("/api/client/community/summary").then((r) => (r.ok ? r.json() : null)).then((d) => !off && setN(d?.total ?? 0)).catch(() => {}); };
    load();
    const t = setInterval(load, 30000);
    return () => { off = true; clearInterval(t); };
  }, []);
  return n;
}

export function PortalNav() {
  const pathname = usePathname();
  const waiting = useWaiting();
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
