"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookMarked, Blocks, CalendarDays, Compass, Cpu, Eye, GraduationCap, Hash, Home, Moon, ScrollText, Scale, Sparkles, Wind,
  type LucideIcon,
} from "lucide-react";
import { isPortalPath } from "@/components/site-chrome";
import { HOME_PATH } from "@/lib/features";
import { wingForPath } from "@/lib/wings";

// Read per module (not imported) so the build can drop hidden-Workshop code from the browser bundle.
const WORKSHOP = process.env.WORKSHOP_FLAG === "true";

interface Item { href: string; label: string; Icon: LucideIcon; also?: string[]; accent?: boolean }
interface Group { title: string | null; items: Item[] }

const MAGICK: Group[] = [
  { title: null, items: [{ href: HOME_PATH, label: "Home", Icon: Home}] },
  {
    title: "Explore",
    items: [
      { href: "/divination", label: "Divination", Icon: Eye },
      { href: "/cleansing", label: "Cleansing", Icon: Wind },
      { href: "/grimoire", label: "Grimoire", Icon: BookMarked },
      { href: "/grimoire/numerology/calculator", label: "Numerology", Icon: Hash },
    ],
  },
  { title: "Learn", items: [{ href: "/dreamwell", label: "Courses", Icon: GraduationCap, also: ["/academy"] }] },
  { title: "Reserve", items: [{ href: "/appointments", label: "Book a session", Icon: CalendarDays, accent: true }] },
  { title: "About", items: [{ href: "/journey", label: "The Journey", Icon: Compass }, { href: "/ethics", label: "Ethics", Icon: Scale }] },
];

const TECH: Group[] = [
  { title: null, items: [{ href: "/workshop", label: "Home", Icon: Home }] },
  {
    title: "Learn",
    items: [
      { href: "/workshop/tutoring", label: "Tutoring", Icon: Sparkles },
      { href: "/workshop/courses", label: "Courses", Icon: GraduationCap },
      { href: "/workshop/articles", label: "Field notes", Icon: ScrollText },
    ],
  },
  {
    title: "Reference",
    items: [
      { href: "/workshop/glossary", label: "AI glossary", Icon: BookMarked },
      { href: "/workshop/patterns", label: "Pattern Library", Icon: Blocks },
    ],
  },
  { title: "Play", items: [{ href: "/workshop/play", label: "Play & Learn", Icon: Blocks }] },
  { title: "Reserve", items: [{ href: "/appointments?wing=tech", label: "Book a session", Icon: CalendarDays, also: ["/appointments"], accent: true }] },
];

const NEUTRAL: Group[] = [
  {
    title: "The schools",
    items: [
      { href: "/home", label: "School of Magick", Icon: Moon },
      { href: "/workshop", label: "School of Technology", Icon: Cpu },
    ],
  },
  { title: "Reserve", items: [{ href: "/appointments", label: "Book a session", Icon: CalendarDays, accent: true }] },
];

const isActive = (pathname: string, item: Item) =>
  [item.href.split("?")[0], ...(item.also ?? [])].some((h) => (h === "/" ? pathname === "/" : pathname === h || pathname.startsWith(`${h}/`)));

function SiteSidebar() {
  const pathname = usePathname();
  const wing = wingForPath(pathname);
  const groups = wing === "workshop" ? TECH : wing === "neutral" && WORKSHOP ? NEUTRAL : MAGICK;
  const eyebrow = wing === "workshop" ? "✦ School of Technology" : wing === "neutral" && WORKSHOP ? "✦ DreamWell" : "✦ School of Magick";
  return (
    <aside className="hidden lg:block">
      <nav aria-label="Site sections" className="sticky top-24 space-y-6 pb-6">
        <p className="eyebrow px-3">{eyebrow}</p>
        {groups.map((g, gi) => (
          <div key={gi}>
            {g.title && <p className="mb-1.5 px-3 text-[11px] uppercase tracking-[0.22em] text-faint">{g.title}</p>}
            <ul className="space-y-0.5">
              {g.items.map((item) => {
                const active = isActive(pathname, item);
                return (
                  <li key={item.href}>
                    <Link href={item.href} aria-current={active ? "page" : undefined}
                      className={`group relative flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition-colors ${
                        active ? "bg-signal/10 text-bright" : item.accent ? "text-foreground hover:bg-white/[0.03]" : "text-muted hover:bg-white/[0.03] hover:text-foreground"
                      }`}>
                      {active && <span className="absolute inset-y-2 left-0 w-px bg-signal shadow-[0_0_10px_rgb(var(--signal-rgb)/0.9)]" aria-hidden />}
                      <item.Icon size={16} className={active || item.accent ? "text-signal" : "text-faint group-hover:text-signal"} aria-hidden />
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
        {WORKSHOP && wing !== "neutral" ? (
          <div>
            <p className="mb-1.5 px-3 text-[11px] uppercase tracking-[0.22em] text-faint">Other school</p>
            <Link href={wing === "workshop" ? "/home" : "/workshop"} className="group flex items-center gap-3 rounded-xl px-3 py-2 text-sm text-muted transition-colors hover:bg-white/[0.03] hover:text-foreground">
              {wing === "workshop" ? <Moon size={16} className="text-faint group-hover:text-signal" aria-hidden /> : <Cpu size={16} className="text-faint group-hover:text-signal" aria-hidden />}
              {wing === "workshop" ? "School of Magick" : "School of Technology"}
            </Link>
          </div>
        ) : null}
        <div className="border-t border-signal/10 pt-3">
          <Link href="/client/dashboard" className="group flex items-center gap-3 rounded-xl px-3 py-2 text-sm text-muted transition-colors hover:bg-white/[0.03] hover:text-foreground">
            <Moon size={16} className="text-faint group-hover:text-signal" aria-hidden /> Your sanctuary
          </Link>
        </div>
      </nav>
    </aside>
  );
}

/**
 * Gives every public page the Sanctuary's desktop layout: a sticky grouped sidebar beside the page. Below lg the
 * page is untouched (phones get the app shell's bottom tabs instead). The admin app, the Sanctuary (which has its
 * own sidebar) and the login screens are left alone.
 */
export function SiteFrame({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const bare =
    pathname === "/admin" || pathname.startsWith("/admin/") || isPortalPath(pathname) || /^\/client\/(login|signup)(\/|$)/.test(pathname);
  if (bare) return <>{children}</>;
  return (
    <div className="mx-auto w-full max-w-[88rem] lg:grid lg:grid-cols-[13.5rem_minmax(0,1fr)] lg:gap-6 lg:pl-10">
      <SiteSidebar />
      <div className="min-w-0">{children}</div>
    </div>
  );
}
