"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Cpu, Menu, Moon, X } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { Logo } from "@/components/logo";
import { WING_NAV, wingForPath, type WingKey } from "@/lib/wings";

// Read per module (not imported) so the build can drop hidden-Workshop code from the browser bundle.
const WORKSHOP = process.env.WORKSHOP_FLAG === "true";

function WingSwitch({ wing, onNavigate }: { wing: WingKey; onNavigate?: () => void }) {
  if (!WORKSHOP) return null;
  const base = "flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium tracking-wide transition-colors";
  return (
    <div role="group" aria-label="Switch wing" className="flex items-center rounded-full border border-signal/25 bg-background/60 p-0.5">
      <Link
        href="/home"
        onClick={onNavigate}
        aria-current={wing === "spiritual" ? "true" : undefined}
        className={`${base} ${wing === "spiritual" ? "bg-signal/20 text-bright" : "text-muted hover:text-foreground"}`}
      >
        <Moon size={14} aria-hidden /> <span className="hidden 2xl:inline">Magick</span><span className="sr-only 2xl:hidden">Magick</span>
      </Link>
      <Link
        href="/workshop"
        onClick={onNavigate}
        aria-current={wing === "workshop" ? "true" : undefined}
        className={`${base} ${wing === "workshop" ? "bg-signal/20 text-bright" : "text-muted hover:text-foreground"}`}
      >
        <Cpu size={14} aria-hidden /> <span className="hidden 2xl:inline">Technology</span><span className="sr-only 2xl:hidden">Technology</span>
      </Link>
    </div>
  );
}

export function SiteNav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const wing = wingForPath(pathname);
  const ALL = WING_NAV[wing];
  // "Book" becomes the header's call-to-action button instead of a plain link.
  const book = ALL.find((i) => i.href.startsWith("/appointments"));
  const account = ALL.find((i) => i.href.startsWith("/client"));
  const NAV_ITEMS = ALL.filter((i) => i !== book);
  // Every other page has the sidebar for navigation, so the header keeps only the essentials there.
  const bare = /^\/client\/(login|signup)(\/|$)/.test(pathname);
  const isActive = (href: string) => {
    const path = href.split("?")[0];
    return path === "/" ? pathname === "/" : pathname === path || pathname.startsWith(`${path}/`);
  };

  return (
    <header className="sticky top-0 z-50 border-b border-signal/10 bg-background/80 pt-[env(safe-area-inset-top)] backdrop-blur-xl">
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-6 md:px-10">
        <div onClick={() => setOpen(false)}>
          <Logo />
        </div>

        <nav aria-label="Main" className={`${bare ? "lg:flex" : ""} hidden items-center gap-0 xl:gap-2`}>
          {NAV_ITEMS.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`relative whitespace-nowrap px-2.5 py-2 text-[0.68rem] uppercase tracking-[0.18em] xl:px-4 xl:text-[0.7rem] xl:tracking-[0.24em] transition-colors duration-500 ${
                  active ? "text-bright" : "text-muted hover:text-foreground"
                }`}
              >
                {item.label}
                {active && (
                  <motion.span
                    layoutId="nav-underline"
                    className="absolute inset-x-2.5 xl:inset-x-4 -bottom-0.5 h-px bg-signal"
                    transition={{ type: "spring", stiffness: 380, damping: 32 }}
                  />
                )}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-3 lg:flex">
          {account && !bare ? (
            <Link href={isActive("/client") ? "/client/dashboard" : account.href} className="px-3 py-2 text-[0.68rem] uppercase tracking-[0.2em] text-muted transition-colors hover:text-foreground">
              {account.label}
            </Link>
          ) : null}
          <WingSwitch wing={wing} />
          {book ? (
            <Link href={book.href} aria-current={isActive(book.href) ? "page" : undefined} className="btn-gold btn-sm">
              Reserve
            </Link>
          ) : null}
        </div>

        <div className="flex items-center gap-3 lg:hidden">
          <WingSwitch wing={wing} />
          <button
            type="button"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => setOpen((v) => !v)}
            className="flex h-11 w-11 items-center justify-center border border-border text-foreground"
          >
            {open ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.nav
            id="mobile-menu"
            aria-label="Mobile"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            className="border-t border-signal/10 bg-background/95 px-6 pb-8 pt-4 backdrop-blur-xl lg:hidden"
          >
            <ul className="flex flex-col">
              {NAV_ITEMS.map((item, i) => (
                <motion.li key={item.href} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.03 * i + 0.05 }}>
                  <Link
                    href={item.href}
                    onClick={() => setOpen(false)}
                    aria-current={isActive(item.href) ? "page" : undefined}
                    className={`flex items-center justify-between border-b border-border/40 py-3.5 font-display text-2xl transition-colors ${
                      isActive(item.href) ? "text-bright" : "text-foreground/85 hover:text-bright"
                    }`}
                  >
                    {item.label}
                    <span className={`h-px w-6 ${isActive(item.href) ? "bg-signal" : "bg-transparent"}`} aria-hidden />
                  </Link>
                </motion.li>
              ))}
            </ul>
            {book ? (
              <Link href={book.href} onClick={() => setOpen(false)} className="btn-gold mt-5 w-full">
                Reserve a session
              </Link>
            ) : null}
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
