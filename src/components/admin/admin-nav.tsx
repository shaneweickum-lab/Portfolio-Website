"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { CalendarDays, LayoutDashboard, LogOut, Sparkles, Users } from "lucide-react";
import { motion } from "framer-motion";
import { adminRequest } from "@/components/admin/api";

const ITEMS = [
  { href: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/appointments", label: "Appointments", icon: CalendarDays },
  { href: "/admin/clients", label: "Clients", icon: Users },
  { href: "/admin/services", label: "Services", icon: Sparkles },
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

  return (
    <div className="mb-8 flex flex-col gap-3 border-b border-signal/15 pb-4 md:flex-row md:items-center md:justify-between">
      <nav className="flex flex-wrap gap-1" aria-label="Admin">
        {ITEMS.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={`relative flex items-center gap-2 rounded-full px-4 py-2 text-sm transition-colors ${
                active ? "text-bright" : "text-muted hover:text-foreground"
              }`}
            >
              <Icon size={15} aria-hidden />
              {label}
              {active ? (
                <motion.span
                  layoutId="admin-nav-underline"
                  className="absolute inset-x-3 -bottom-[17px] hidden h-px bg-gradient-to-r from-transparent via-signal to-transparent shadow-[0_0_10px_rgba(197,163,99,0.9)] md:block"
                  transition={{ type: "spring", stiffness: 380, damping: 32 }}
                />
              ) : null}
            </Link>
          );
        })}
      </nav>
      <div className="flex items-center gap-3 text-sm text-muted">
        <span className="max-w-[14rem] truncate" title={email}>{email}</span>
        <button type="button" onClick={logout} disabled={busy} className="btn-ghost btn-sm">
          <LogOut size={14} aria-hidden /> {busy ? "Leaving…" : "Log out"}
        </button>
      </div>
    </div>
  );
}
