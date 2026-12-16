"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { WING_FOOTER, wingForPath } from "@/lib/wings";

// Read per module (not imported) so the build can drop hidden-Workshop code from the browser bundle.
const WORKSHOP = process.env.WORKSHOP_FLAG === "true";

export function SiteFooter() {
  const wing = wingForPath(usePathname());
  const { tagline, links } = WING_FOOTER[wing];
  return (
    <footer className="relative z-10 mt-32 border-t border-signal/10">
      <div className="mx-auto max-w-6xl px-6 py-20">
        <div className="mx-auto mb-12 h-px w-16 bg-signal/40" aria-hidden />
        <div className="flex flex-col items-center gap-6 text-center">
          <p className="font-display text-2xl italic text-foreground/80">{tagline}</p>
          <nav aria-label="Footer" className="flex flex-wrap justify-center gap-x-8 gap-y-1 text-[0.68rem] uppercase tracking-[0.24em] text-muted">
            {links.map((l) => (
              <Link key={l.href} href={l.href} className="inline-flex min-h-11 items-center transition-colors hover:text-bright">
                {l.label}
              </Link>
            ))}
          </nav>
          <p className="flex flex-wrap items-center justify-center gap-x-2 text-[0.68rem] uppercase tracking-[0.2em] text-faint">
            {WORKSHOP && (
              <>
                <Link href="/home" className="hover:text-bright">DreamWell School of Magick</Link>
                <span className="mx-2">·</span>
                <Link href="/workshop" className="hover:text-bright">DreamWell School of Artificial Intelligence</Link>
                <span className="mx-2">·</span>
              </>
            )}
            <Link href="/privacy" className="inline-flex min-h-11 items-center hover:text-bright">Privacy</Link>
            <span aria-hidden>·</span>
            <Link href="/terms" className="inline-flex min-h-11 items-center hover:text-bright">Terms</Link>
            <span aria-hidden>·</span>
            <span>&copy; {new Date().getFullYear()} Shane Weickum</span>
          </p>
        </div>
      </div>
    </footer>
  );
}
