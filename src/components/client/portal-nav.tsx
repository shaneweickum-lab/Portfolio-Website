"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen, CalendarDays, FlaskConical, GraduationCap, Hash, LayoutDashboard, Moon, Settings, Users, WandSparkles, Hammer,
  type LucideIcon,
} from "lucide-react";
import { LogoutButton } from "./logout-button";
import { useWaiting } from "./use-waiting";

// Read per module (not imported) so the build can drop hidden-Workshop code from the browser bundle.
const WORKSHOP = process.env.WORKSHOP_FLAG === "true";

interface Item { href: string; label: string; Icon: LucideIcon; badge?: boolean; also?: string[] }
interface Group { title: string | null; items: Item[] }

const GROUPS: Group[] = [
  { title: null, items: [{ href: "/client/dashboard", label: "Dashboard", Icon: LayoutDashboard }] },
  {
    title: "Practice",
    items: [
      { href: "/client/appointments", label: "Appointments", Icon: CalendarDays },
      { href: "/client/readings", label: "Readings", Icon: Moon },
      { href: "/client/journal", label: "Journal", Icon: BookOpen },
      { href: "/client/studio", label: "Studio", Icon: WandSparkles },
      { href: "/client/numerology", label: "Numerology", Icon: Hash, also: ["/client/codex"] },
    ],
  },
  {
    title: "Learn",
    items: [
      { href: "/client/learning", label: "Learning", Icon: GraduationCap, also: ["/client/classroom"] },
      ...(WORKSHOP
        ? [
            { href: "/client/lab", label: "Prompt Lab", Icon: FlaskConical },
            { href: "/client/build-log", label: "Build log", Icon: Hammer },
          ]
        : []),
    ],
  },
  { title: "Community", items: [{ href: "/client/friends", label: "Friends", Icon: Users, badge: true }] },
  { title: "Account", items: [{ href: "/client/settings", label: "Settings", Icon: Settings }] },
];

const FLAT = GROUPS.flatMap((g) => g.items);
const isActive = (pathname: string, item: Item) =>
  [item.href, ...(item.also ?? [])].some((h) => pathname === h || pathname.startsWith(`${h}/`));

/**
 * Desktop navigation for the Sanctuary. From lg up it is a sticky, grouped sidebar; on tablets it is a wrapping
 * tab row. Phones get the app shell's bottom tab bar instead.
 */
export function PortalNav() {
  const pathname = usePathname();
  const waiting = useWaiting();
  const badge = (item: Item) =>
    item.badge && waiting > 0 ? (
      <span className="ml-auto rounded-full bg-signal px-1.5 text-[10px] font-semibold text-background" aria-label={`${waiting} waiting`}>{waiting}</span>
    ) : null;

  return (
    <>
      {/* Tablet: tabs that wrap instead of clipping. */}
      <nav aria-label="Sanctuary" className="mb-8 hidden border-b border-signal/15 pb-3 md:block lg:hidden">
        <div className="flex flex-wrap items-center gap-x-1 gap-y-1">
          {FLAT.map((item) => {
            const active = isActive(pathname, item);
            return (
              <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined}
                className={`rounded-full px-3 py-1.5 text-sm transition-colors ${active ? "bg-signal/12 text-bright" : "text-muted hover:text-foreground"}`}>
                {item.label}{item.badge && waiting > 0 ? ` (${waiting})` : ""}
              </Link>
            );
          })}
          <span className="ml-auto" />
          <LogoutButton />
        </div>
      </nav>

      {/* Desktop: grouped sidebar. */}
      <aside className="hidden lg:block">
        <nav aria-label="Sanctuary" className="sticky top-24 space-y-6 pb-6">
          <p className="eyebrow px-3">✦ Your sanctuary</p>
          {GROUPS.map((g, gi) => (
            <div key={gi}>
              {g.title && <p className="mb-1.5 px-3 text-[11px] uppercase tracking-[0.22em] text-faint">{g.title}</p>}
              <ul className="space-y-0.5">
                {g.items.map((item) => {
                  const active = isActive(pathname, item);
                  return (
                    <li key={item.href}>
                      <Link href={item.href} aria-current={active ? "page" : undefined}
                        className={`group relative flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition-colors ${
                          active ? "bg-signal/10 text-bright" : "text-muted hover:bg-white/[0.03] hover:text-foreground"
                        }`}>
                        {active && <span className="absolute inset-y-2 left-0 w-px bg-signal shadow-[0_0_10px_rgb(var(--signal-rgb)/0.9)]" aria-hidden />}
                        <item.Icon size={16} className={active ? "text-signal" : "text-faint group-hover:text-signal"} aria-hidden />
                        {item.label}
                        {badge(item)}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
          <div className="border-t border-signal/10 pt-3"><LogoutButton /></div>
        </nav>
      </aside>
    </>
  );
}
