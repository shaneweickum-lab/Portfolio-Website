"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Cpu, Menu, Moon, X } from "lucide-react";
import { motion } from "framer-motion";
import { Logo } from "@/components/logo";
import { WORKSHOP_ENABLED } from "@/lib/features";
import { WING_NAV, wingForPath, type WingKey } from "@/lib/wings";

function WingSwitch({ wing, onNavigate }: { wing: WingKey; onNavigate?: () => void }) {
  if (!WORKSHOP_ENABLED) return null;
  const base = "flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium tracking-wide transition-colors";
  return (
    <div role="group" aria-label="Switch wing" className="flex items-center rounded-full border border-signal/25 bg-background/60 p-0.5">
      <Link
        href="/home"
        onClick={onNavigate}
        aria-current={wing === "spiritual" ? "true" : undefined}
        className={`${base} ${wing === "spiritual" ? "bg-signal/20 text-bright" : "text-muted hover:text-foreground"}`}
      >
        <Moon size={14} aria-hidden /> <span className="hidden sm:inline">Spiritual</span><span className="sr-only sm:hidden">Spiritual</span>
      </Link>
      <Link
        href="/workshop"
        onClick={onNavigate}
        aria-current={wing === "workshop" ? "true" : undefined}
        className={`${base} ${wing === "workshop" ? "bg-signal/20 text-bright" : "text-muted hover:text-foreground"}`}
      >
        <Cpu size={14} aria-hidden /> <span className="hidden sm:inline">Workshop</span><span className="sr-only sm:hidden">Workshop</span>
      </Link>
    </div>
  );
}

export function SiteNav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const wing = wingForPath(pathname);
  const NAV_ITEMS = WING_NAV[wing];

  return (
    <header className="sticky top-0 z-50 border-b border-signal/15 bg-background/70 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
        <div onClick={() => setOpen(false)}>
          <Logo />
        </div>

        <nav className="hidden items-center gap-1 lg:flex">
          {NAV_ITEMS.map((item) => {
            const path = item.href.split("?")[0];
            const active = pathname === path || pathname.startsWith(`${path}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`relative rounded-full px-4 py-2 text-sm transition-colors ${
                  active ? "text-bright" : "text-muted hover:text-foreground"
                }`}
              >
                {item.label}
                {active && (
                  <motion.span
                    layoutId="nav-underline"
                    className="absolute inset-x-3 -bottom-px h-px bg-gradient-to-r from-transparent via-signal to-transparent shadow-[0_0_10px_rgb(var(--signal-rgb)/0.9)]"
                    transition={{ type: "spring", stiffness: 380, damping: 32 }}
                  />
                )}
              </Link>
            );
          })}
        </nav>

        <div className="hidden lg:block">
          <WingSwitch wing={wing} />
        </div>

        <div className="flex items-center gap-3 lg:hidden">
          <WingSwitch wing={wing} />
          <button
            type="button"
            aria-label="Toggle navigation menu"
            onClick={() => setOpen((v) => !v)}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-border text-foreground"
          >
            {open ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      {open && (
        <nav className="flex flex-col gap-1 border-t border-signal/15 bg-background/90 px-6 py-3 backdrop-blur-xl lg:hidden">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className="rounded-lg px-3 py-2 text-sm text-muted hover:bg-surface-muted hover:text-foreground"
            >
              {item.label}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}
