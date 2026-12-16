"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { BookMarked, BookOpenCheck, CalendarDays, GraduationCap, LayoutDashboard, LogOut, MessagesSquare, Moon, School, Settings, Sparkles, Ticket, Users } from "lucide-react";
import { motion } from "framer-motion";
import { adminRequest } from "@/components/admin/api";

// Read per module (not imported) so the build can drop hidden-Workshop code from the browser bundle.
const WORKSHOP = process.env.WORKSHOP_FLAG === "true";

const ITEMS = [
  { href: "/admin/dashboard", label: "Dashboard", short: "Home", icon: LayoutDashboard },
  { href: "/admin/appointments", label: "Appointments", short: "Sessions", icon: CalendarDays },
  { href: "/admin/courses", label: "Courses", short: "Courses", icon: GraduationCap },
  ...(WORKSHOP ? [{ href: "/admin/classrooms", label: "Classrooms", short: "Classes", icon: School }] : []),
  { href: "/admin/codes", label: "Codes", short: "Codes", icon: Ticket },
  { href: "/admin/accounting", label: "Accounting", short: "Books", icon: BookOpenCheck },
  { href: "/admin/clients", label: "Clients", short: "Clients", icon: Users },
  { href: "/admin/community", label: "Community", short: "Chat", icon: MessagesSquare },
  { href: "/admin/codex", label: "Codex", short: "Codex", icon: BookMarked },
  { href: "/admin/services", label: "Services", short: "Services", icon: Sparkles },
  { href: "/admin/account", label: "Account", short: "Account", icon: Settings },
];

export function AdminNav({ email }: { email: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function logout() {
    setBusy(true);
    await adminRequest("/api/admin/logout", { method: "POST" });
    router.replace("/admin");
    router.refresh();
  }

  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`) || (href === "/admin/appointments" && pathname.startsWith("/admin/availability")) ||
    (href === "/admin/clients" && (pathname.startsWith("/admin/testimonials") || pathname.startsWith("/admin/spreads")));

  return (
    <>
      {/* Top bar: brand + sign out on phones; full navigation from md up */}
      <div className="mb-6 flex items-center justify-between gap-3 border-b border-signal/15 pb-3 print:hidden md:mb-8 md:pb-4">
        <Link href="/admin/dashboard" className="flex items-center gap-2 font-display text-xl font-semibold text-gilded md:hidden">
          <Moon size={18} className="text-signal" aria-hidden /> Observatory
        </Link>

        <nav className="hidden flex-wrap gap-1 md:flex" aria-label="Admin">
          {ITEMS.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              aria-current={isActive(href) ? "page" : undefined}
              className={`relative flex items-center gap-2 rounded-full px-4 py-2 text-sm transition-colors ${
                isActive(href) ? "text-bright" : "text-muted hover:text-foreground"
              }`}
            >
              <Icon size={15} aria-hidden />
              {label}
              {isActive(href) ? (
                <motion.span
                  layoutId="admin-nav-underline"
                  className="absolute inset-x-3 -bottom-[17px] h-px bg-gradient-to-r from-transparent via-signal to-transparent shadow-[0_0_10px_rgb(var(--signal-rgb)/0.9)]"
                  transition={{ type: "spring", stiffness: 380, damping: 32 }}
                />
              ) : null}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-3 text-sm text-muted">
          <span className="hidden max-w-[14rem] truncate lg:inline" title={email}>{email}</span>
          <button type="button" onClick={logout} disabled={busy} className="btn-ghost btn-sm">
            <LogOut size={14} aria-hidden /> {busy ? "Leaving…" : "Log out"}
          </button>
        </div>
      </div>

      {/* Bottom tab bar (phones) */}
      <nav
        aria-label="Admin"
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-7 border-t border-signal/20 bg-background/92 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
      >
        {ITEMS.map(({ href, short, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            aria-current={isActive(href) ? "page" : undefined}
            className={`flex min-h-14 flex-col items-center justify-center gap-0.5 text-[10px] transition-colors ${
              isActive(href) ? "text-bright" : "text-muted"
            }`}
          >
            <Icon size={20} aria-hidden className={isActive(href) ? "drop-shadow-[0_0_8px_rgb(var(--signal-rgb)/0.9)]" : ""} />
            {short}
          </Link>
        ))}
      </nav>
    </>
  );
}
