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
    <footer className="relative z-10 mt-24 border-t border-signal/15 bg-background/50 backdrop-blur-sm">
      <div className="mx-auto max-w-6xl px-6 py-12">
        <div className="divider-ornate mb-10" aria-hidden>
          <span className="text-lg">{wing === "workshop" ? "⌬" : "✦"}</span>
        </div>
        <div className="flex flex-col items-center gap-6 text-center">
          <p className="font-display text-2xl text-gilded">{tagline}</p>
          <nav className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-muted">
            {links.map((l) => (
              <Link key={l.href} href={l.href} className="transition-colors hover:text-bright">
                {l.label}
              </Link>
            ))}
          </nav>
          <p className="text-xs text-faint">
            {WORKSHOP && (
              <>
                <Link href="/home" className="hover:text-bright">Spiritual wing</Link>
                <span className="mx-2">·</span>
                <Link href="/workshop" className="hover:text-bright">The Workshop</Link>
                <span className="mx-2">·</span>
              </>
            )}
            &copy; {new Date().getFullYear()} Shane Weickum
          </p>
        </div>
      </div>
    </footer>
  );
}
