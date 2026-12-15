"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/client/numerology", label: "Calculator", match: (p: string) => p === "/client/numerology" },
  { href: "/client/numerology/codex", label: "Traditions & figures", match: (p: string) => p.startsWith("/client/numerology/codex") },
  { href: "/client/codex", label: "My people", match: (p: string) => p.startsWith("/client/codex") },
];

/** The Sanctuary's numerology area: the calculator, every tradition in the Codex, and the people you have saved. */
export function NumerologyTabs() {
  const pathname = usePathname();
  return (
    <div role="navigation" aria-label="Numerology" className="num-no-print mb-8 flex flex-wrap gap-2">
      {TABS.map((t) => {
        const on = t.match(pathname);
        return (
          <Link key={t.href} href={t.href} aria-current={on ? "page" : undefined}
            className={`press min-h-11 rounded-full border px-4 py-2 text-sm transition-colors ${on ? "border-signal bg-signal/15 text-bright" : "border-border text-muted hover:border-signal/50 hover:text-foreground"}`}>
            {t.label}
          </Link>
        );
      })}
    </div>
  );
}
